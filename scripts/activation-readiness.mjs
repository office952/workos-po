import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const HOST = "127.0.0.1";
const PORT = 8975;
const RESTORE_PORT = 8976;
const ORIGIN = "https://activation.example";
const PROTECTED_PORTS = new Set([5173, 5181, 8787, 8895, 8912, 8945, 8955, 8965, 8975, 8976]);
const useWindowsShell = process.platform === "win32";
const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15);
const localHome = process.platform === "win32" ? process.env.LOCALAPPDATA?.trim() || join(homedir(), "AppData", "Local") : join(homedir(), ".local", "share");
const ROOT = resolve(join(localHome, "WorkOS", "R05-activation-readiness-" + stamp));
const BACKUP_ROOT = resolve(ROOT + "-backups");
const RESTORE_ROOT = resolve(ROOT + "-restore");
const MARKER = "--workos-activation-readiness";
const results = [];

function pass(name) { results.push(name); console.log("PASS " + name); }
function fail(code, detail) {
  if (code !== "foreign_listener") {
    try { stopOwned(PORT); } catch { /* leave a foreign process alone */ }
    try { stopOwned(RESTORE_PORT); } catch { /* leave a foreign process alone */ }
  }
  console.error(detail ? code + ": " + detail : code);
  console.error("ACTIVATION_READINESS=FAIL");
  process.exit(1);
}
function listenerPids(port) {
  try {
    if (process.platform === "win32") {
      const out = execFileSync("netstat", ["-ano", "-p", "TCP"], { encoding: "utf8" });
      return [...new Set(out.split(/\r?\n/).filter((line) => line.includes("LISTENING")).map((line) => line.trim().split(/\s+/)).filter((parts) => (parts[1] ?? "").endsWith(":" + port)).map((parts) => Number(parts.at(-1))))];
    }
    return execFileSync("lsof", ["-nP", "-iTCP:" + port, "-sTCP:LISTEN", "-t"], { encoding: "utf8" }).split(/\s+/).filter(Boolean).map(Number);
  } catch { return []; }
}
function commandLineFor(pid) {
  try {
    if (process.platform === "win32") return execFileSync("powershell", ["-NoProfile", "-Command", "(Get-CimInstance Win32_Process -Filter \"ProcessId=" + pid + "\").CommandLine"], { encoding: "utf8" }).trim();
    return execFileSync("ps", ["-p", String(pid), "-o", "args="], { encoding: "utf8" }).trim();
  } catch { return ""; }
}
function stopOwned(port) {
  for (const pid of listenerPids(port)) {
    if (!commandLineFor(pid).includes(MARKER)) fail("foreign_listener", String(port));
    if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    else { try { process.kill(pid, "SIGTERM"); } catch { /* already gone */ } }
  }
}
const shellArg = (value) => (useWindowsShell && /[\s&|<>^"]/.test(value) ? '"' + value.replace(/"/g, '\\"') + '"' : value);
function runPnpm(args, { env, stdin = null, timeoutMs = 120000 } = {}) {
  return new Promise((resolveRun, reject) => {
    const child = spawn("pnpm", args.map(shellArg), { cwd: repoRoot, env, windowsHide: true, shell: useWindowsShell, stdio: ["pipe", "pipe", "pipe"] });
    let text = "";
    const timer = setTimeout(() => { child.kill(); reject(new Error("timeout " + args.slice(0, 3).join(" "))); }, timeoutMs);
    child.stdout.on("data", (chunk) => { text += chunk; });
    child.stderr.on("data", (chunk) => { text += chunk; });
    if (stdin !== null) { child.stdin.write(stdin); child.stdin.end(); } else child.stdin.end();
    child.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.on("exit", (code) => { clearTimeout(timer); resolveRun({ code: code ?? 1, text }); });
  });
}
function secret() { return randomBytes(12).toString("base64url") + "7a"; }
function baseEnv(root, port, extra = {}) {
  const env = { ...process.env };
  for (const key of ["WORKOS_DEV_OPERATOR_BYPASS", "WORKOS_SQLITE_PATH", "WORKOS_LOCAL_ROOT", "WORKOS_OBJECT_STORAGE", "WORKOS_ORG_ROLES_V1"]) delete env[key];
  env.HOST = HOST;
  env.PORT = String(port);
  env.WORKOS_CLOUD_ROOT = root;
  env.WORKOS_BACKUP_ROOT = BACKUP_ROOT;
  env.WORKOS_STATIC_ROOT = join(repoRoot, "dist");
  env.WORKOS_PUBLIC_ORIGIN = ORIGIN;
  env.WORKOS_TRUSTED_PROXIES = "loopback";
  env.WORKOS_MFA_DATA_KEY = mfaKey;
  return { ...env, ...extra };
}
async function expectFault(env, code) {
  const result = await runPnpm(["--filter", "@workos-final/api", "start", "--", MARKER], { env, timeoutMs: 30000 });
  if (result.code === 0 || !result.text.includes(code)) fail(code, "exit " + result.code);
  if (listenerPids(PORT).length) fail(code, "listener remained");
  pass(code);
}
async function startApi(root, port) {
  if (listenerPids(port).length) fail("port_occupied", String(port));
  const log = openSync(join(root, "api.log"), "a");
  const child = spawn("pnpm", ["--filter", "@workos-final/api", "start", "--", MARKER].map(shellArg), {
    cwd: repoRoot, env: baseEnv(root, port, { NODE_ENV: "production", WORKOS_ORG_ROLES_V1: "on" }),
    windowsHide: true, shell: useWindowsShell, detached: true, stdio: ["ignore", log, log],
  });
  child.unref();
  closeSync(log);
  const base = "http://" + HOST + ":" + port;
  for (let i = 0; i < 60; i += 1) {
    try {
      const response = await fetch(base + "/api/health");
      if (response.ok) return base;
    } catch { /* still starting */ }
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
  }
  fail("api_unhealthy", String(port));
}
let mfaKey = "";
async function main() {
  if (PROTECTED_PORTS.has(PORT) && listenerPids(PORT).length) fail("protected_port_in_use", String(PORT));
  for (const port of [8945, 8955, 8965, 8787]) {
    if (port === PORT) fail("port_choice");
  }
  const lowered = ROOT.toLowerCase();
  if (lowered.includes("r05-first-company-pilot") || lowered.includes("r05-experience-qa") || lowered.includes("r05-functional-baseline") || lowered.includes("reference-runtime")) fail("protected_root");
  if (existsSync(ROOT)) fail("root_exists");
  mkdirSync(ROOT, { recursive: true });
  writeFileSync(join(ROOT, "ACTIVATION_READINESS"), "synthetic\nrealData=false\n");
  mfaKey = randomBytes(32).toString("base64");
  const accounts = {
    operator: { email: "operator@activation-proof.test", password: secret() },
    ownerA: { email: "owner-a@activation-proof.test", password: secret() },
    ownerB: { email: "owner-b@activation-proof.test", password: secret() },
    member: { email: "comercial@activation-proof.test", password: secret() },
    production: { email: "productie@activation-proof.test", password: secret() },
    workshop: { email: "atelier@activation-proof.test", password: secret() },
  };
  writeFileSync(join(ROOT, "activation-secrets.json"), JSON.stringify({ classification: "SYNTHETIC_LOCAL_ONLY", accounts }, null, 2));
  if (process.env.WORKOS_ORG_ROLES_V1 === "on") fail("repository_default_roles_on");
  pass("roles_default_off");
  if (!existsSync(join(repoRoot, "dist", "index.html"))) {
    const built = await runPnpm(["build"], { env: process.env, timeoutMs: 300000 });
    if (built.code !== 0) fail("frontend_build");
  }
  pass("frontend_build_present");
  await expectFault(baseEnv(ROOT, PORT, { NODE_ENV: "production", WORKOS_PUBLIC_ORIGIN: "" }), "production_origin_missing");
  await expectFault(baseEnv(ROOT, PORT, { NODE_ENV: "production", WORKOS_PUBLIC_ORIGIN: "http://activation.example" }), "production_origin_not_https");
  await expectFault(baseEnv(ROOT, PORT, { NODE_ENV: "production", WORKOS_PUBLIC_ORIGIN: "https://127.0.0.1" }), "production_origin_loopback");
  await expectFault(baseEnv(ROOT, PORT, { NODE_ENV: "production", WORKOS_OBJECT_STORAGE: "hosted" }), "hosted_storage_not_configured");
  await expectFault(baseEnv(ROOT, PORT, { NODE_ENV: "production", WORKOS_STATIC_ROOT: join(ROOT, "missing-static") }), "production_static_root_missing");
  const boot = await runPnpm(["--filter", "@workos-final/api", "cloud:bootstrap-platform-operator", "--", "--root", ROOT, "--email", accounts.operator.email, "--confirm-platform-bootstrap", "--password-stdin"], { env: baseEnv(ROOT, PORT, { NODE_ENV: "development" }), stdin: accounts.operator.password + "\n" });
  if (boot.code !== 0 || !boot.text.includes("granted")) fail("platform_bootstrap", "exit " + boot.code);
  pass("platform_bootstrap");
  const refused = await runPnpm(["--filter", "@workos-final/api", "cloud:bootstrap-platform-operator", "--", "--root", ROOT, "--email", accounts.operator.email, "--confirm-platform-bootstrap", "--password-stdin"], { env: baseEnv(ROOT, PORT, { NODE_ENV: "production" }), stdin: accounts.operator.password + "\n" });
  if (refused.code === 0 || !refused.text.includes("production_refused")) fail("platform_bootstrap_production_refused");
  pass("platform_bootstrap_production_refused");
  async function provision(account, displayName) {
    const result = await runPnpm(["--filter", "@workos-final/api", "cloud:provision-organization", "--", "--root", ROOT, "--org", displayName, "--email", account.email, "--intent", "NEW_ORGANIZATION", "--confirm-controlled-provision", "--password-stdin"], { env: baseEnv(ROOT, PORT, { NODE_ENV: "production" }), stdin: account.password + "\n" });
    const organizationId = result.text.match(/organizationId: (\S+)/)?.[1];
    if (result.code !== 0 || !organizationId) fail("provision", displayName);
    account.organizationId = organizationId;
  }
  await provision(accounts.ownerA, "Activation Proof A");
  await provision(accounts.ownerB, "Activation Proof B");
  pass("production_provision");
  for (const [account, role] of [[accounts.member, "member"], [accounts.production, "production"], [accounts.workshop, "workshop"]]) {
    const added = await runPnpm(["--filter", "@workos-final/api", "cloud:add-organization-user", "--", "--root", ROOT, "--organization-id", accounts.ownerA.organizationId, "--email", account.email, "--role", role, "--confirm-controlled-access-change", "--password-stdin"], { env: baseEnv(ROOT, PORT, { NODE_ENV: "production", ...(role === "member" ? {} : { WORKOS_ORG_ROLES_V1: "on" }) }), stdin: account.password + "\n" });
    if (added.code !== 0) fail("add_user", role);
  }
  pass("scoped_users");
  const bypass = await runPnpm(["--filter", "@workos-final/api", "start", "--", MARKER], { env: baseEnv(ROOT, PORT, { NODE_ENV: "production", WORKOS_DEV_OPERATOR_BYPASS: "1" }), timeoutMs: 30000 });
  if (bypass.code === 0 || !bypass.text.includes("production_dev_operator_bypass")) fail("production_dev_operator_bypass");
  pass("production_dev_operator_bypass");
  const base = await startApi(ROOT, PORT);
  const health = await fetch(base + "/api/health");
  const healthBody = await health.json();
  if (!health.ok || healthBody.status !== "ok" || !health.headers.get("strict-transport-security")) fail("health");
  const ready = await fetch(base + "/api/ready");
  const readyBody = await ready.json();
  if (!ready.ok || readyBody.status !== "ready") fail("ready");
  pass("health_ready_hsts");
  async function login(account, organizationId) {
    return fetch(base + "/api/cloud/login", {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ email: account.email, password: account.password, organizationId }),
    });
  }
  const ownerLogin = await login(accounts.ownerA);
  const ownerCookie = ownerLogin.headers.get("set-cookie") ?? "";
  const ownerBody = await ownerLogin.json();
  if (!ownerLogin.ok || !/httponly/i.test(ownerCookie) || !/secure/i.test(ownerCookie)) fail("secure_cookie");
  if (ownerBody.organization?.organizationId !== accounts.ownerA.organizationId) fail("owner_session");
  pass("secure_cookie");
  const crossed = await login(accounts.ownerA, accounts.ownerB.organizationId);
  if (crossed.status !== 403) fail("organization_isolation", String(crossed.status));
  pass("organization_isolation");
  async function economics(response) {
    const cookie = (response.headers.get("set-cookie") ?? "").split(";")[0];
    return fetch(base + "/api/jobs/missing-job/economics", { headers: { cookie, origin: ORIGIN } });
  }
  const ownerEconomics = await economics(ownerLogin);
  if (ownerEconomics.status === 403) fail("owner_economics_forbidden");
  for (const account of [accounts.member, accounts.production, accounts.workshop]) {
    const session = await login(account);
    if (!session.ok) fail("role_login", String(session.status));
    const denied = await economics(session);
    if (denied.status !== 403) fail("economic_access", String(denied.status));
  }
  pass("economic_access_denied");
  const controlPath = join(ROOT, "control", "control-plane.sqlite");
  const before = createHash("sha256").update(readFileSync(controlPath)).digest("hex");
  stopOwned(PORT);
  const restarted = await startApi(ROOT, PORT);
  const again = await login(accounts.ownerA);
  const againBody = await again.json();
  if (!again.ok || againBody.organization?.organizationId !== accounts.ownerA.organizationId) fail("restart_persistence");
  pass("restart_persistence");
  void restarted;
  stopOwned(PORT);
  for (let i = 0; i < 20 && listenerPids(PORT).length; i += 1) await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  mkdirSync(BACKUP_ROOT, { recursive: true });
  const backup = await runPnpm(["--filter", "@workos-final/api", "cloud:backup"], { env: baseEnv(ROOT, PORT, { NODE_ENV: "production" }) });
  const backupDir = backup.text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.includes("bkp-") || existsSync(line)).at(-1);
  if (backup.code !== 0 || !backupDir || !existsSync(join(backupDir, "manifest.json"))) fail("backup");
  const manifest = JSON.parse(readFileSync(join(backupDir, "manifest.json"), "utf8"));
  if (manifest.version !== "workos-cloud-backup-v1" || manifest.organizationCount !== 2) fail("backup_manifest");
  for (const artifact of manifest.artifacts) {
    const bytes = readFileSync(join(backupDir, artifact.path));
    if (createHash("sha256").update(bytes).digest("hex") !== artifact.sha256) fail("backup_hash");
  }
  pass("backup_validated");
  const restored = await runPnpm(["--filter", "@workos-final/api", "cloud:restore", "--", "--backup", backupDir, "--target", RESTORE_ROOT], { env: baseEnv(ROOT, PORT, { NODE_ENV: "production" }) });
  if (restored.code !== 0) fail("restore");
  const after = createHash("sha256").update(readFileSync(controlPath)).digest("hex");
  if (after !== before) fail("source_root_changed");
  if (!existsSync(join(RESTORE_ROOT, "control", "control-plane.sqlite"))) fail("restore_missing");
  pass("restore_isolated");
  const restoredBase = await startApi(RESTORE_ROOT, RESTORE_PORT);
  const restoredReady = await fetch(restoredBase + "/api/ready");
  const restoredBody = await restoredReady.json();
  if (!restoredReady.ok || restoredBody.status !== "ready") fail("restored_ready");
  pass("restored_ready");
  stopOwned(RESTORE_PORT);
  stopOwned(PORT);
  console.log("ACTIVATION_READINESS=PASS");
  console.log("CHECKS=" + results.length);
  console.log("ROOT=" + ROOT);
}
main().catch((error) => fail("activation_exception", error instanceof Error ? error.message : "failed"));
