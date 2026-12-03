import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createCloudBackup } from "../src/cloud/backup.js";
import { restoreCloudBackup } from "../src/cloud/restore.js";
import { openProvisionedControlPlane } from "../src/cloud/provision.js";
import { grantPlatformOperator } from "../src/cloud/platformOperator.js";
import { createApp } from "../src/app.js";
import { createRuntimeRegistry } from "../src/cloud/runtimeRegistry.js";
import { startWorkosApi } from "../src/startApi.js";
import { cloudRuntimeLeasePath } from "../src/ops/runtimeLease.js";
import {
  addOrganization,
  addUser,
  cleanupCloudTemps,
  createCloudFixture,
  loginCloud,
  MEMBER_PASSWORD,
  OWNER_PASSWORD,
  type CloudFixture,
} from "./cloud-harness.js";

afterEach(() => {
  cleanupCloudTemps();
});

const hosted = {
  NODE_ENV: "production",
  WORKOS_PUBLIC_ORIGIN: "https://workos.example",
};

type PlaneFile = {
  label: string;
  cookie: string;
  customerId: string;
  customerName: string;
  personId: string;
  personName: string;
  requestId: string;
  requestTitle: string;
  attachmentId: string;
  marker: string;
};

async function plantFile(
  fixture: CloudFixture,
  label: string,
  email: string,
  origin?: string,
): Promise<PlaneFile> {
  const org = await addOrganization(fixture, label);
  await addUser(fixture, {
    email,
    password: OWNER_PASSWORD,
    organizationId: org.organization.organizationId,
    role: "owner",
  });
  const login = await loginCloud(fixture.app, email, OWNER_PASSWORD, undefined, { origin });
  expect(login.response.status).toBe(200);
  const cookie = login.cookie ?? "";
  const headers = {
    cookie,
    "content-type": "application/json",
    ...(origin ? { origin } : {}),
  };
  const customerName = `Client ${label}`;
  const customer = await fixture.app.request("/api/customers", {
    method: "POST",
    headers,
    body: JSON.stringify({ displayName: customerName }),
  });
  expect(customer.status).toBe(201);
  const customerId = ((await customer.json()) as { customer: { customerId: string } }).customer.customerId;
  const personName = `Om ${label}`;
  const person = await fixture.app.request("/api/people", {
    method: "POST",
    headers,
    body: JSON.stringify({ displayName: personName, roleLabel: "Operator" }),
  });
  expect(person.status).toBe(201);
  const personId = ((await person.json()) as { person: { personId: string } }).person.personId;
  const requestTitle = `Cerere ${label}`;
  const request = await fixture.app.request("/api/requests", {
    method: "POST",
    headers,
    body: JSON.stringify({
      customerId,
      title: requestTitle,
      description: "Fișier izolat între organizații.",
    }),
  });
  expect(request.status).toBe(201);
  const requestId = ((await request.json()) as { request: { requestId: string } }).request.requestId;
  const marker = `R04-FILE-${label}-ONLY`;
  const form = new FormData();
  form.set("file", new File([marker], `${label}.txt`, { type: "text/plain" }));
  const uploadHeaders: Record<string, string> = { cookie };
  if (origin) {
    uploadHeaders.origin = origin;
  }
  const uploaded = await fixture.app.request(`/api/requests/${encodeURIComponent(requestId)}/attachments`, {
    method: "POST",
    headers: uploadHeaders,
    body: form,
  });
  expect(uploaded.status).toBe(201);
  const attachmentId = ((await uploaded.json()) as { attachment: { attachmentId: string } }).attachment.attachmentId;
  return {
    label,
    cookie,
    customerId,
    customerName,
    personId,
    personName,
    requestId,
    requestTitle,
    attachmentId,
    marker,
  };
}

function sha256File(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function downloadPath(file: PlaneFile): string {
  return `/api/requests/${encodeURIComponent(file.requestId)}/attachments/${encodeURIComponent(file.attachmentId)}/download`;
}

describe("R04 three-organization file isolation and local recovery", () => {
  it("keeps each organization's file inside its plane, then restores that snapshot elsewhere", async () => {
    const fixture = createCloudFixture();
    const planes = [
      await plantFile(fixture, "Alpha", "owner.alpha@r04.test"),
      await plantFile(fixture, "Beta", "owner.beta@r04.test"),
      await plantFile(fixture, "Gamma", "owner.gamma@r04.test"),
    ];
    for (const reader of planes) {
      for (const target of planes) {
        const response = await fixture.app.request(downloadPath(target), {
          headers: { cookie: reader.cookie },
        });
        const body = await response.text();
        if (reader.label === target.label) {
          expect(response.status).toBe(200);
          expect(body).toBe(target.marker);
        } else {
          expect(response.status).toBeGreaterThanOrEqual(400);
          expect(body).not.toContain(target.marker);
        }
      }
    }
    const traversal = await fixture.app.request(
      `/api/requests/${encodeURIComponent(planes[0].requestId)}/attachments/${encodeURIComponent("../" + planes[1].attachmentId)}/download`,
      { headers: { cookie: planes[0].cookie } },
    );
    expect(traversal.status).toBeGreaterThanOrEqual(400);
    expect(await traversal.text()).not.toContain(planes[1].marker);

    const anonymous = await fixture.app.request(downloadPath(planes[0]));
    expect(anonymous.status).toBe(401);
    expect(await anonymous.text()).not.toContain(planes[0].marker);

    for (const reader of planes) {
      for (const target of planes) {
        if (reader.label === target.label) {
          continue;
        }
        for (const path of [
          `/api/customers/${encodeURIComponent(target.customerId)}`,
          `/api/people/${encodeURIComponent(target.personId)}`,
          `/api/requests/${encodeURIComponent(target.requestId)}`,
        ]) {
          const response = await fixture.app.request(path, { headers: { cookie: reader.cookie } });
          const body = await response.text();
          expect(response.status, path).toBeGreaterThanOrEqual(400);
          expect(body).not.toContain(target.customerName);
          expect(body).not.toContain(target.personName);
          expect(body).not.toContain(target.requestTitle);
          expect(body).not.toContain(target.marker);
        }
      }
    }

    const operator = await fixture.controlPlane.createUser({
      email: "platform@r04.test",
      password: OWNER_PASSWORD,
    });
    grantPlatformOperator(fixture.controlPlane.db, operator.userId);
    const platform = await loginCloud(fixture.app, "platform@r04.test", OWNER_PASSWORD);
    expect(platform.response.status).toBe(200);
    const platformCustomer = await fixture.app.request(
      `/api/customers/${encodeURIComponent(planes[0].customerId)}`,
      { headers: { cookie: platform.cookie ?? "" } },
    );
    expect(platformCustomer.status).toBe(403);
    expect(await platformCustomer.text()).not.toContain(planes[0].customerName);
    const ownerPlatform = await fixture.app.request("/api/platform/organizations", {
      headers: { cookie: planes[0].cookie },
    });
    expect(ownerPlatform.status).toBe(403);

    const backupRoot = mkdtempSync(join(tmpdir(), "workos-r04-backup-"));
    const first = await createCloudBackup({ cloudRoot: fixture.cloudRoot, backupRoot });
    const planeArtifact = first.manifest.artifacts.find(
      (item) => item.kind === "sqlite" && item.path.startsWith("organizations/"),
    );
    expect(planeArtifact).toBeTruthy();
    const frozenCopy = join(first.backupDir, ...(planeArtifact?.path.split("/") ?? []));
    const frozenHash = sha256File(frozenCopy);
    const later = await fixture.app.request("/api/customers", {
      method: "POST",
      headers: { cookie: planes[0].cookie, "content-type": "application/json" },
      body: JSON.stringify({ displayName: "Client Alpha dupa instantaneu" }),
    });
    expect(later.status).toBe(201);
    expect(sha256File(frozenCopy)).toBe(frozenHash);
    const second = await createCloudBackup({ cloudRoot: fixture.cloudRoot, backupRoot });
    expect(first.backupDir).not.toBe(second.backupDir);
    expect(first.manifest.organizationCount).toBe(3);
    expect(sha256File(frozenCopy)).toBe(frozenHash);

    const restoredRoot = mkdtempSync(join(tmpdir(), "workos-r04-restore-"));
    restoreCloudBackup({
      backupDir: first.backupDir,
      targetRoot: restoredRoot,
      sourceCloudRoot: fixture.cloudRoot,
    });
    const restoredPlane = openProvisionedControlPlane(restoredRoot);
    const restored = createApp({
      cloud: { controlPlane: restoredPlane, registry: createRuntimeRegistry() },
    });
    const again = await loginCloud(restored, "owner.alpha@r04.test", OWNER_PASSWORD);
    const recovered = await restored.request(downloadPath(planes[0]), {
      headers: { cookie: again.cookie ?? "" },
    });
    expect(recovered.status).toBe(200);
    expect(await recovered.text()).toBe(planes[0].marker);
    const restoredCustomers = await restored.request("/api/customers", {
      headers: { cookie: again.cookie ?? "" },
    });
    const restoredBody = await restoredCustomers.text();
    expect(restoredBody).toContain(planes[0].customerName);
    expect(restoredBody).not.toContain("Client Alpha dupa instantaneu");
    const sourceCustomers = await fixture.app.request("/api/customers", {
      headers: { cookie: planes[0].cookie },
    });
    expect(await sourceCustomers.text()).toContain("Client Alpha dupa instantaneu");
    restoredPlane.close();
    fixture.close();
  }, 30_000);

  it("reports a production-shaped diagnosis without enabling scoped roles or a second factor", async () => {
    const fixture = createCloudFixture({ env: hosted });
    const diagnosis = await fixture.app.request("/api/diagnostics");
    expect(diagnosis.status).toBe(200);
    const body = (await diagnosis.json()) as {
      checks: Record<string, boolean>;
      security: {
        runtime: string;
        hostedOrigin: boolean;
        secondFactor: string;
        organizationRoles: string;
        loginRateLimit: string;
      };
    };
    expect(body.security).toEqual({
      runtime: "production",
      hostedOrigin: true,
      secondFactor: "optional",
      organizationRoles: "inactive",
      loginRateLimit: "local_persistent",
    });
    expect(JSON.stringify(body)).not.toContain(fixture.cloudRoot);
    const owner = await plantFile(fixture, "Alpha", "owner.alpha@r04.test", "https://workos.example");
    const security = await fixture.app.request("/api/account/security", {
      headers: { cookie: owner.cookie, origin: "https://workos.example" },
    });
    expect(security.status).toBe(200);
    expect((await security.json()) as { secondFactor?: { capability: string; confirmed: boolean } }).toMatchObject({
      secondFactor: { capability: "optional", confirmed: false },
    });
    fixture.close();
  });

  it("keeps scoped roles off unless that synthetic fixture turns the flag on", async () => {
    expect(process.env.WORKOS_ORG_ROLES_V1).not.toBe("on");
    const off = createCloudFixture();
    const org = await addOrganization(off, "Roluri oprite");
    await addUser(off, {
      email: "owner.roles@r04.test",
      password: OWNER_PASSWORD,
      organizationId: org.organization.organizationId,
      role: "owner",
    });
    const owner = await loginCloud(off.app, "owner.roles@r04.test", OWNER_PASSWORD);
    const invite = await off.app.request("/api/admin/access/invitations", {
      method: "POST",
      headers: { cookie: owner.cookie ?? "", "content-type": "application/json" },
      body: JSON.stringify({ email: "atelier@r04.test", role: "workshop" }),
    });
    expect(invite.status).toBe(409);
    expect((await invite.json() as { error?: string }).error).toBe("roles_not_enabled");
    const offDiagnosis = await off.app.request("/api/diagnostics");
    expect(((await offDiagnosis.json()) as { security: { organizationRoles: string } }).security.organizationRoles).toBe("inactive");
    off.close();

    const on = createCloudFixture({ env: { NODE_ENV: "test", WORKOS_ORG_ROLES_V1: "on" } });
    const enabledOrg = await addOrganization(on, "Roluri sintetice");
    await addUser(on, {
      email: "owner.on@r04.test",
      password: OWNER_PASSWORD,
      organizationId: enabledOrg.organization.organizationId,
      role: "owner",
    });
    const member = await addUser(on, {
      email: "member.on@r04.test",
      password: MEMBER_PASSWORD,
      organizationId: enabledOrg.organization.organizationId,
      role: "member",
    });
    const ownerOn = await loginCloud(on.app, "owner.on@r04.test", OWNER_PASSWORD);
    const membership = on.controlPlane.getMembershipForUserInOrganization(
      member.userId,
      enabledOrg.organization.organizationId,
    );
    const change = await on.app.request(
      `/api/admin/access/memberships/${encodeURIComponent(membership?.membershipId ?? "")}/role`,
      {
        method: "POST",
        headers: { cookie: ownerOn.cookie ?? "", "content-type": "application/json" },
        body: JSON.stringify({ role: "workshop" }),
      },
    );
    expect(change.status).toBe(200);
    const workshop = await loginCloud(on.app, "member.on@r04.test", MEMBER_PASSWORD);
    expect((await on.app.request("/api/quotes", { headers: { cookie: workshop.cookie ?? "" } })).status).toBe(403);
    expect((await on.app.request("/api/jobs", { headers: { cookie: workshop.cookie ?? "" } })).status).toBe(200);
    const onDiagnosis = await on.app.request("/api/diagnostics");
    expect(((await onDiagnosis.json()) as { security: { organizationRoles: string } }).security.organizationRoles).toBe("enabled");
    on.close();
    expect(process.env.WORKOS_ORG_ROLES_V1).not.toBe("on");
  });

  it("serves a production-shaped local process and refuses to start without the built frontend", async () => {
    const fixture = createCloudFixture();
    await addOrganization(fixture, "Forma locala");
    const cloudRoot = fixture.cloudRoot;
    fixture.close();
    const missingStatic = mkdtempSync(join(tmpdir(), "workos-r04-static-missing-"));
    await expect(
      startWorkosApi(productionProcessEnv(cloudRoot, missingStatic), { installSignals: false }),
    ).rejects.toMatchObject({ code: "production_static_root_missing" });
    expect(existsSync(cloudRuntimeLeasePath(cloudRoot))).toBe(false);

    const staticRoot = mkdtempSync(join(tmpdir(), "workos-r04-static-"));
    const secretName = `r04-secret-${Date.now()}.txt`;
    const secretPath = join(tmpdir(), secretName);
    writeFileSync(join(staticRoot, "index.html"), "<!doctype html><title>WorkOS local</title>");
    writeFileSync(secretPath, "R04-STATIC-SECRET");
    const started = await startWorkosApi(productionProcessEnv(cloudRoot, staticRoot), { installSignals: false });
    try {
      const base = `http://127.0.0.1:${started.port}`;
      const page = await fetch(`${base}/`);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain("WorkOS local");
      expect((await fetch(`${base}/api/health`)).status).toBe(200);
      expect((await fetch(`${base}/api/ready`)).status).toBe(200);
      const diagnosis = (await (await fetch(`${base}/api/diagnostics`)).json()) as {
        security: { runtime: string; organizationRoles: string; secondFactor: string };
      };
      expect(diagnosis.security).toMatchObject({
        runtime: "production",
        organizationRoles: "inactive",
        secondFactor: "optional",
      });
      const escaped = await fetch(`${base}/%2e%2e/${encodeURIComponent(basename(secretPath))}`);
      expect(await escaped.text()).not.toContain("R04-STATIC-SECRET");
    } finally {
      await started.close();
      rmSync(staticRoot, { recursive: true, force: true });
      rmSync(missingStatic, { recursive: true, force: true });
      rmSync(secretPath, { force: true });
    }
  });
});

function productionProcessEnv(cloudRoot: string, staticRoot: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    NODE_ENV: "production",
    HOST: "127.0.0.1",
    PORT: "0",
    WORKOS_CLOUD_ROOT: cloudRoot,
    WORKOS_SQLITE_PATH: "",
    WORKOS_LOCAL_ROOT: "",
    WORKOS_PUBLIC_ORIGIN: "https://workos.example",
    WORKOS_TRUSTED_ORIGINS: "",
    WORKOS_STATIC_ROOT: staticRoot,
    WORKOS_DEV_OPERATOR_BYPASS: "",
    WORKOS_ORG_ROLES_V1: "",
  };
}
