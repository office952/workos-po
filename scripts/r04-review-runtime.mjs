import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const apiRoot = join(repoRoot, "apps", "api");
const cloudRoot = join(repoRoot, ".tmp", "r04-owner-review");
const identityPath = join(cloudRoot, "review-identity.json");
const tsxCli = createRequire(pathToFileURL(join(apiRoot, "package.json"))).resolve("tsx/cli");
const viteCli = join(repoRoot, "node_modules", "vite", "bin", "vite.js");

const ORGANIZATIONS = [
  { name: "Atelier Alpha", email: "owner.alpha@r04.example", pinEnv: "WORKOS_R04_REVIEW_PIN_ALPHA", person: "Operator Alpha" },
  { name: "Atelier Beta", email: "owner.beta@r04.example", pinEnv: "WORKOS_R04_REVIEW_PIN_BETA", person: "Operator Beta" },
  { name: "Atelier Gamma", email: "owner.gamma@r04.example", pinEnv: "WORKOS_R04_REVIEW_PIN_GAMMA", person: "Operator Gamma" },
];
const PLATFORM_EMAIL = "platform@r04.example";

function reviewSecrets() {
  const ownerPassword = process.env.WORKOS_R04_REVIEW_OWNER_PASSWORD?.trim() ?? "";
  const platformPassword = process.env.WORKOS_R04_REVIEW_PLATFORM_PASSWORD?.trim() ?? "";
  const pins = ORGANIZATIONS.map((organization) => process.env[organization.pinEnv]?.trim() ?? "");
  if (!ownerPassword || !platformPassword || pins.some((pin) => !/^\d{4,8}$/.test(pin))) {
    fail("r04_review_secrets_missing");
  }
  return { ownerPassword, platformPassword, pins };
}

function fail(detail) {
  console.error(detail);
  process.exit(1);
}

function spawnNode(script, args, options) {
  return spawn(process.execPath, [script, ...args], {
    cwd: options.cwd,
    env: options.env,
    stdio: options.stdio,
    windowsHide: true,
    shell: false,
  });
}

function portFree(port) {
  return new Promise((resolveFree) => {
    const server = createServer();
    server.once("error", () => resolveFree(false));
    server.listen(port, "127.0.0.1", () => {
      server.close(() => resolveFree(true));
    });
  });
}

async function firstFree(candidates) {
  for (const port of candidates) {
    if (await portFree(port)) {
      return port;
    }
  }
  fail("r04_review_ports_busy");
  return candidates[0];
}

function runCli(scriptArgs, password) {
  return new Promise((resolveRun, reject) => {
    const child = spawnNode(tsxCli, ["src/cloud/controlledProvisionCli.ts", ...scriptArgs], {
      cwd: apiRoot,
      env: { ...process.env, NODE_ENV: "development" },
      stdio: ["pipe", "inherit", "inherit"],
    });
    child.stdin.write(password);
    child.stdin.end();
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolveRun();
        return;
      }
      reject(new Error(`provision_failed_${code ?? "signal"}`));
    });
  });
}

function runPlatformBootstrap(password) {
  return new Promise((resolveRun, reject) => {
    const child = spawnNode(
      tsxCli,
      [
        "src/cloud/platformOperatorCli.ts",
        "--root",
        cloudRoot,
        "--email",
        PLATFORM_EMAIL,
        "--confirm-platform-bootstrap",
        "--password-stdin",
      ],
      {
        cwd: apiRoot,
        env: { ...process.env, NODE_ENV: "development" },
        stdio: ["pipe", "inherit", "inherit"],
      },
    );
    child.stdin.write(password);
    child.stdin.end();
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolveRun() : reject(new Error("platform_bootstrap_failed"))));
  });
}

async function provisionAll() {
  mkdirSync(cloudRoot, { recursive: true });
  if (existsSync(join(cloudRoot, "control", "control-plane.sqlite")) && existsSync(identityPath)) {
    return JSON.parse(readFileSync(identityPath, "utf8"));
  }
  const secrets = reviewSecrets();
  for (const [index, organization] of ORGANIZATIONS.entries()) {
    await runCli(
      [
        "--root",
        cloudRoot,
        "--org",
        organization.name,
        "--email",
        organization.email,
        "--intent",
        "NEW_ORGANIZATION",
        "--confirm-controlled-provision",
        "--password-stdin",
      ],
      secrets.ownerPassword,
    );
  }
  await runPlatformBootstrap(secrets.platformPassword);
  const identity = {
    classification: "SYNTHETIC_R04_REVIEW",
    organizations: ORGANIZATIONS.map((organization, index) => ({
      name: organization.name,
      email: organization.email,
      person: organization.person,
      pin: secrets.pins[index],
      password: secrets.ownerPassword,
    })),
    platform: { email: PLATFORM_EMAIL, password: secrets.platformPassword },
    pinsReady: false,
  };
  writeFileSync(identityPath, `${JSON.stringify(identity, null, 2)}\n`);
  return identity;
}

async function waitForHealth(base) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // The listener is still starting.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  fail("r04_review_health_timeout");
}

function cookieFrom(response) {
  const line = response.headers.getSetCookie?.().find((item) => item.startsWith("workos_cloud_session="));
  return line ? line.split(";", 1)[0] : "";
}

async function ensurePins(base, identity) {
  if (identity.pinsReady) {
    return;
  }
  for (const organization of identity.organizations) {
    const login = await fetch(`${base}/api/cloud/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: organization.email, password: organization.password }),
    });
    if (!login.ok) {
      fail(`r04_review_login_failed ${organization.email} ${login.status}`);
    }
    const cookie = cookieFrom(login);
    const created = await fetch(`${base}/api/people`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ displayName: organization.person, roleLabel: "Operator" }),
    });
    if (!created.ok) {
      fail(`r04_review_person_failed ${created.status}`);
    }
    const person = (await created.json()).person;
    const pin = await fetch(`${base}/api/people/${encodeURIComponent(person.personId)}/operator-pin`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ pin: organization.pin, confirmPin: organization.pin }),
    });
    if (!pin.ok) {
      fail(`r04_review_pin_failed ${pin.status}`);
    }
  }
  identity.pinsReady = true;
  writeFileSync(identityPath, `${JSON.stringify(identity, null, 2)}\n`);
}

const identity = await provisionAll();
const apiPort = await firstFree([8787, 8796, 8797]);
const webPort = await firstFree([5173, 5184, 5185]);
const apiBase = `http://127.0.0.1:${apiPort}`;
const api = spawnNode(tsxCli, ["src/index.ts"], {
  cwd: apiRoot,
  env: {
    ...process.env,
    NODE_ENV: "development",
    HOST: "127.0.0.1",
    PORT: String(apiPort),
    WORKOS_CLOUD_ROOT: cloudRoot,
    WORKOS_LOCAL_ROOT: "",
    WORKOS_SQLITE_PATH: "",
    WORKOS_PUBLIC_ORIGIN: "",
  },
  stdio: "inherit",
});
await waitForHealth(apiBase);
await ensurePins(apiBase, identity);
const web = spawnNode(viteCli, ["--host", "127.0.0.1", "--port", String(webPort), "--strictPort"], {
  cwd: repoRoot,
  env: { ...process.env, WORKOS_API_PROXY_TARGET: apiBase },
  stdio: "inherit",
});

console.log("R04 synthetic review runtime");
console.log(`classification: SYNTHETIC_R04_REVIEW`);
console.log(`root: ${cloudRoot}`);
console.log(`frontend: http://127.0.0.1:${webPort}`);
console.log(`api: ${apiBase}`);
console.log("Second factor: optional, not confirmed for the seeded accounts");
console.log("Scoped roles: inactive");
for (const organization of identity.organizations) {
  console.log(`${organization.name} | ${organization.email} | ${organization.person}`);
}
console.log(`Platform operator | ${identity.platform.email} | scope platform`);
console.log("Synthetic passwords and PINs stay in the gitignored local root and are not printed.");

function stop() {
  api.kill();
  web.kill();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
