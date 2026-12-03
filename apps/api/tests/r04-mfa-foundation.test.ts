import { existsSync, mkdtempSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { Secret, TOTP } from "otpauth";
import { afterEach, describe, expect, it } from "vitest";
import { accessRateLimited, issuePlatformRecovery, resetAccessRateLimits } from "../src/cloud/accessLifecycle.js";
import {
  beginSecondFactorEnrollment,
  completeLoginChallenge,
  confirmSecondFactorEnrollment,
  MfaFlowError,
  revokeOwnSecondFactor,
  startLoginChallenge,
} from "../src/cloud/mfa.js";
import { createCloudBackup } from "../src/cloud/backup.js";
import { CloudRestoreError, restoreCloudBackup } from "../src/cloud/restore.js";
import { grantPlatformOperator } from "../src/cloud/platformOperator.js";
import { createObjectStore, ObjectStoreError } from "../src/documents/objectStore.js";
import { openControlPlaneDatabase, resolveControlPlaneSqlitePath } from "../src/persistence/controlPlaneSqlite.js";
import { openProvisionedControlPlane } from "../src/cloud/provision.js";
import {
  OWNER_PASSWORD,
  addOrganization,
  addUser,
  cleanupCloudTemps,
  createCloudFixture,
  loginCloud,
  openCloudFixture,
  trackTempDir,
} from "./cloud-harness.js";
import { mfaDataKeyPath } from "../src/cloud/mfaKey.js";

afterEach(() => {
  resetAccessRateLimits();
  cleanupCloudTemps();
});

function codeAt(secret: string, email: string, timestamp: number): string {
  return new TOTP({
    issuer: "WorkOS",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(secret),
  }).generate({ timestamp });
}

async function post(
  app: ReturnType<typeof createCloudFixture>["app"],
  path: string,
  body: unknown,
  cookie?: string,
) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (cookie) {
    headers.cookie = cookie;
  }
  const response = await app.request(path, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    body: (await response.json().catch(() => null)) as Record<string, unknown> | null,
    cookies: response.headers.getSetCookie(),
  };
}

describe("R04 MFA, persistent limits and object storage", () => {
  it("enrolls, challenges login, rejects reuse, and spends a recovery code once", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier MFA");
    const email = "owner.mfa@example.test";
    await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const plain = await loginCloud(fixture.app, email, OWNER_PASSWORD);
    expect(plain.cookie).toBeTruthy();

    const started = await post(fixture.app, "/api/account/second-factor/enrollment", {
      currentPassword: OWNER_PASSWORD,
    }, plain.cookie ?? undefined);
    expect(started.status).toBe(200);
    const secret = String(started.body?.secret);
    const now = Date.now();
    const confirmed = await post(fixture.app, "/api/account/second-factor/confirm", {
      code: codeAt(secret, email, now),
    }, plain.cookie ?? undefined);
    expect(confirmed.status).toBe(200);
    const recovery = (confirmed.body?.recoveryCodes as string[])[0] ?? "";
    expect(recovery).toContain("-");

    const challenged = await post(fixture.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    expect(challenged.status).toBe(200);
    expect(challenged.body?.mfaRequired).toBe(true);
    expect(challenged.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(false);

    const reused = codeAt(secret, email, now + 30_000);
    const first = await post(fixture.app, "/api/cloud/login/second-factor", {
      challengeToken: challenged.body?.challengeToken,
      code: reused,
    });
    expect(first.status).toBe(200);
    expect(first.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(true);

    const again = await post(fixture.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const second = await post(fixture.app, "/api/cloud/login/second-factor", {
      challengeToken: again.body?.challengeToken,
      code: reused,
    });
    expect(second.status).toBe(401);
    expect(second.body?.error).toBe("mfa_code_reused");

    const recoveryLogin = await post(fixture.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const recovered = await post(fixture.app, "/api/cloud/login/second-factor", {
      challengeToken: recoveryLogin.body?.challengeToken,
      code: recovery,
    });
    expect(recovered.status).toBe(200);

    const spent = await post(fixture.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const spentResult = await post(fixture.app, "/api/cloud/login/second-factor", {
      challengeToken: spent.body?.challengeToken,
      code: recovery,
    });
    expect(spentResult.status).toBe(401);
    expect(spentResult.body?.error).toBe("mfa_invalid_code");

    const backupRoot = trackTempDir();
    const backup = await createCloudBackup({ cloudRoot: fixture.cloudRoot, backupRoot });
    expect(backup.manifest.artifacts.some((item) => item.kind === "key" && item.path === "control/mfa-data.key")).toBe(true);
    fixture.close();

    const target = trackTempDir();
    restoreCloudBackup({ backupDir: backup.backupDir, targetRoot: target, sourceCloudRoot: fixture.cloudRoot });
    const restored = openProvisionedControlPlane(target);
    const used = restored.db.prepare(`SELECT COUNT(*) AS count FROM user_recovery_codes WHERE used_at IS NULL`).get() as {
      count: number;
    };
    const liveSessions = restored.db.prepare(`SELECT COUNT(*) AS count FROM platform_sessions WHERE revoked_at IS NULL`).get() as {
      count: number;
    };
    const liveChallenges = restored.db
      .prepare(`SELECT COUNT(*) AS count FROM user_auth_challenges WHERE consumed_at IS NULL`)
      .get() as { count: number };
    expect(used.count).toBe(0);
    expect(liveSessions.count).toBe(0);
    expect(liveChallenges.count).toBe(0);
    restored.close();

    const invalid = mkdtempSync(join(tmpdir(), "workos-bad-backup-"));
    expect(() => restoreCloudBackup({ backupDir: invalid, targetRoot: trackTempDir(), sourceCloudRoot: fixture.cloudRoot })).toThrow(
      CloudRestoreError,
    );
  });

  it("keeps an account without a factor on password login and blocks an organization reset of a platform factor", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier liber");
    const email = "owner.plain@example.test";
    await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const plain = await loginCloud(fixture.app, email, OWNER_PASSWORD);
    expect(plain.body.mfaRequired).toBeUndefined();
    expect(plain.cookie).toBeTruthy();

    const platform = await addUser(fixture, {
      email: "platform.mfa@example.test",
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    grantPlatformOperator(fixture.controlPlane.db, platform.userId);
    const platformLogin = await post(fixture.app, "/api/cloud/login", {
      email: "platform.mfa@example.test",
      password: OWNER_PASSWORD,
      scope: "platform",
    });
    const platformCookie = platformLogin.cookies.find((item) => item.startsWith("workos_cloud_session="))?.split(";", 1)[0];
    expect(platformCookie).toBeTruthy();
    const blocked = await post(
      fixture.app,
      "/api/platform/second-factor/revoke",
      { email: "platform.mfa@example.test" },
      platformCookie,
    );
    expect(blocked.status).toBe(403);
    expect(blocked.body?.error).toBe("platform_factor_protected");
    const orgAttempt = await post(
      fixture.app,
      "/api/platform/second-factor/revoke",
      { email: "platform.mfa@example.test" },
      plain.cookie ?? undefined,
    );
    expect(orgAttempt.status).toBe(403);
    fixture.close();
  });

  it("refuses a platform reset of an organization factor without changing that account", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier reset");
    const email = "owner.reset@example.test";
    await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const owner = await loginCloud(fixture.app, email, OWNER_PASSWORD);
    const started = await post(fixture.app, "/api/account/second-factor/enrollment", {
      currentPassword: OWNER_PASSWORD,
    }, owner.cookie ?? undefined);
    const secret = String(started.body?.secret);
    await post(fixture.app, "/api/account/second-factor/confirm", {
      code: codeAt(secret, email, Date.now()),
    }, owner.cookie ?? undefined);
    const challenged = await post(fixture.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const ownerSession = await post(fixture.app, "/api/cloud/login/second-factor", {
      challengeToken: challenged.body?.challengeToken,
      code: codeAt(secret, email, Date.now() + 30_000),
    });
    const ownerCookie = ownerSession.cookies.find((item) => item.startsWith("workos_cloud_session="))?.split(";", 1)[0];
    expect(ownerCookie).toBeTruthy();

    const platformUser = await addUser(fixture, {
      email: "platform.reset@example.test",
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "member",
    });
    grantPlatformOperator(fixture.controlPlane.db, platformUser.userId);
    const otherPlatform = await addUser(fixture, {
      email: "platform.other@example.test",
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "member",
    });
    grantPlatformOperator(fixture.controlPlane.db, otherPlatform.userId);
    const platformLogin = await post(fixture.app, "/api/cloud/login", {
      email: "platform.reset@example.test",
      password: OWNER_PASSWORD,
      scope: "platform",
    });
    const platformCookie = platformLogin.cookies.find((item) => item.startsWith("workos_cloud_session="))?.split(";", 1)[0];
    const reset = await post(fixture.app, "/api/platform/second-factor/revoke", {
      email,
      organizationId: organization.organization.organizationId,
      sessionToken: ownerCookie,
      impersonate: true,
    }, platformCookie);
    expect(reset.status).toBe(403);
    expect(reset.body).toEqual({ error: "platform_factor_reset_inactive" });
    expect(reset.cookies).toEqual([]);

    const session = await fixture.app.request("/api/cloud/session", { headers: { cookie: platformCookie ?? "" } });
    const sessionBody = (await session.json()) as { platformOperator?: boolean; organization: unknown; user?: { email?: string } };
    expect(session.status).toBe(200);
    expect(sessionBody.platformOperator).toBe(true);
    expect(sessionBody.organization).toBeNull();
    expect(sessionBody.user?.email).toBe("platform.reset@example.test");
    const company = await fixture.app.request("/api/customers", { headers: { cookie: platformCookie ?? "" } });
    expect(company.status).toBe(403);
    expect(((await company.json()) as { error?: string }).error).toBe("platform_scope");

    const ownerStill = await fixture.app.request("/api/customers", { headers: { cookie: ownerCookie ?? "" } });
    expect(ownerStill.status).toBe(200);
    const stillProtected = await post(fixture.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    expect(stillProtected.status).toBe(200);
    expect(stillProtected.body?.mfaRequired).toBe(true);
    expect(stillProtected.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(false);
    const resets = fixture.controlPlane.db
      .prepare(`SELECT COUNT(*) AS count FROM access_audit_events WHERE action = 'second_factor.platform_reset'`)
      .get() as { count: number };
    expect(resets.count).toBe(0);

    const protectedPlatform = await post(fixture.app, "/api/platform/second-factor/revoke", {
      email: "platform.other@example.test",
    }, platformCookie);
    expect(protectedPlatform.status).toBe(403);
    expect(protectedPlatform.body?.error).toBe("platform_factor_protected");
    fixture.close();
  });

  it("opens a restored factor only with the same external key", async () => {
    const key = randomBytes(32).toString("base64");
    const otherKey = randomBytes(32).toString("base64");
    const env = { ...process.env, WORKOS_MFA_DATA_KEY: key };
    const fixture = createCloudFixture({ env });
    const organization = await addOrganization(fixture, "Atelier cheie");
    const email = "owner.key@example.test";
    await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const owner = await loginCloud(fixture.app, email, OWNER_PASSWORD);
    const started = await post(fixture.app, "/api/account/second-factor/enrollment", {
      currentPassword: OWNER_PASSWORD,
    }, owner.cookie ?? undefined);
    const secret = String(started.body?.secret);
    expect(started.status).toBe(200);
    await post(fixture.app, "/api/account/second-factor/confirm", {
      code: codeAt(secret, email, Date.now()),
    }, owner.cookie ?? undefined);
    expect(existsSync(mfaDataKeyPath(fixture.cloudRoot))).toBe(false);

    const backupRoot = trackTempDir();
    const backup = await createCloudBackup({ cloudRoot: fixture.cloudRoot, backupRoot });
    expect(backup.manifest.artifacts.some((item) => item.kind === "key")).toBe(false);
    fixture.close();

    const target = trackTempDir();
    restoreCloudBackup({ backupDir: backup.backupDir, targetRoot: target, sourceCloudRoot: fixture.cloudRoot });
    const restored = openCloudFixture(target, { env });
    const challenged = await post(restored.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    expect(challenged.body?.mfaRequired).toBe(true);
    const opened = await post(restored.app, "/api/cloud/login/second-factor", {
      challengeToken: challenged.body?.challengeToken,
      code: codeAt(secret, email, Date.now() + 30_000),
    });
    expect(opened.status).toBe(200);
    expect(opened.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(true);
    restored.close();

    const mismatched = openCloudFixture(target, { env: { ...process.env, WORKOS_MFA_DATA_KEY: otherKey } });
    const again = await post(mismatched.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const refused = await post(mismatched.app, "/api/cloud/login/second-factor", {
      challengeToken: again.body?.challengeToken,
      code: codeAt(secret, email, Date.now() + 60_000),
    });
    expect(refused.status).toBe(503);
    expect(refused.body?.error).toBe("mfa_key_unavailable");
    expect(refused.cookies).toEqual([]);
    mismatched.close();
  });

  it("does not let a restored key file override an external key", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier fisier");
    const email = "owner.file@example.test";
    await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const owner = await loginCloud(fixture.app, email, OWNER_PASSWORD);
    const started = await post(fixture.app, "/api/account/second-factor/enrollment", {
      currentPassword: OWNER_PASSWORD,
    }, owner.cookie ?? undefined);
    const secret = String(started.body?.secret);
    await post(fixture.app, "/api/account/second-factor/confirm", {
      code: codeAt(secret, email, Date.now()),
    }, owner.cookie ?? undefined);
    expect(existsSync(mfaDataKeyPath(fixture.cloudRoot))).toBe(true);
    const backup = await createCloudBackup({ cloudRoot: fixture.cloudRoot, backupRoot: trackTempDir() });
    expect(backup.manifest.artifacts.some((item) => item.kind === "key" && item.path === "control/mfa-data.key")).toBe(true);
    fixture.close();

    const target = trackTempDir();
    restoreCloudBackup({ backupDir: backup.backupDir, targetRoot: target, sourceCloudRoot: fixture.cloudRoot });
    const external = openCloudFixture(target, {
      env: { ...process.env, WORKOS_MFA_DATA_KEY: randomBytes(32).toString("base64") },
    });
    const challenged = await post(external.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const refused = await post(external.app, "/api/cloud/login/second-factor", {
      challengeToken: challenged.body?.challengeToken,
      code: codeAt(secret, email, Date.now() + 30_000),
    });
    expect(refused.status).toBe(503);
    expect(refused.body?.error).toBe("mfa_key_unavailable");
    expect(refused.cookies).toEqual([]);
    external.close();

    const fromFile = openCloudFixture(target);
    const again = await post(fromFile.app, "/api/cloud/login", { email, password: OWNER_PASSWORD });
    const opened = await post(fromFile.app, "/api/cloud/login/second-factor", {
      challengeToken: again.body?.challengeToken,
      code: codeAt(secret, email, Date.now() + 30_000),
    });
    expect(opened.status).toBe(200);
    expect(opened.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(true);
    fromFile.close();
  });

  it("persists a rate window across a reopened database and fails closed when the store is closed", () => {
    const fixture = createCloudFixture();
    const path = resolveControlPlaneSqlitePath(fixture.cloudRoot);
    const key = "mfa-probe:user";
    expect(accessRateLimited(key, 2, 60_000, fixture.controlPlane.db, 1_000_000)).toBe(false);
    expect(accessRateLimited(key, 2, 60_000, fixture.controlPlane.db, 1_000_000)).toBe(false);
    expect(accessRateLimited(key, 2, 60_000, fixture.controlPlane.db, 1_000_000)).toBe(true);
    fixture.controlPlane.db.pragma("wal_checkpoint(FULL)");
    fixture.close();

    const reopened = openControlPlaneDatabase(path);
    expect(accessRateLimited(key, 2, 60_000, reopened, 1_000_000)).toBe(true);
    expect(accessRateLimited(`${key}:next`, 2, 60_000, reopened, 1_060_000)).toBe(false);
    const other = new Database(path);
    expect(accessRateLimited(`${key}:share`, 1, 60_000, reopened, 2_000_000)).toBe(false);
    expect(accessRateLimited(`${key}:share`, 1, 60_000, other, 2_000_000)).toBe(true);
    other.close();
    reopened.close();
    expect(accessRateLimited(key, 2, 60_000, reopened, 3_000_000)).toBe(true);
  });

  it("keeps local object storage and refuses an unconfigured hosted mode", () => {
    const root = trackTempDir();
    const store = createObjectStore({ WORKOS_OBJECT_STORAGE: "local" });
    const stored = store.put({
      scopeSegments: ["org-a", "requests", "req-1"],
      bytes: new TextEncoder().encode("alfa"),
      documentsRoot: root,
      maxBytes: 32,
      declaredType: "text/plain",
      allowedTypes: ["text/plain"],
    });
    expect(stored.storageKey).not.toContain("..");
    expect(store.read(["org-a", "requests", "req-1"], stored.storageKey, root)).toEqual(new TextEncoder().encode("alfa"));
    expect(() =>
      store.put({
        scopeSegments: ["org-a"],
        bytes: new TextEncoder().encode("prea mare"),
        documentsRoot: root,
        maxBytes: 2,
      }),
    ).toThrow(ObjectStoreError);
    expect(() =>
      store.put({
        scopeSegments: ["..", "escape"],
        bytes: new Uint8Array([1]),
        documentsRoot: root,
      }),
    ).toThrow(/invalid_storage_segment/);
    expect(() => createObjectStore({ WORKOS_OBJECT_STORAGE: "hosted" })).toThrow(ObjectStoreError);
  });

  it("accepts only a later TOTP step, including inside the tolerance window", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier pasi");
    const email = "owner.steps@example.test";
    const user = await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const step = 1_700_000_000;
    const started = await beginSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      currentPassword: OWNER_PASSWORD,
    });
    confirmSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      code: codeAt(started.secret, email, atStep(step)),
      sessionId: null,
      now: new Date(atStep(step)),
    });

    const ahead = finishChallenge(fixture, user.userId, organization.organization.organizationId, email, started.secret, step, step + 1);
    expect(ahead.userId).toBe(user.userId);
    expectReuse(fixture, user.userId, organization.organization.organizationId, email, started.secret, step, step - 1);
    expectReuse(fixture, user.userId, organization.organization.organizationId, email, started.secret, step + 1, step);
    const later = finishChallenge(fixture, user.userId, organization.organization.organizationId, email, started.secret, step + 2, step + 2);
    expect(later.userId).toBe(user.userId);
    expectReuse(fixture, user.userId, organization.organization.organizationId, email, started.secret, step + 2, step + 2);
    fixture.close();
  });

  it("refuses a second-factor ciphertext whose authentication tag is shorter than 16 bytes", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier tag");
    const email = "owner.tag@example.test";
    const user = await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const step = 1_900_000_000;
    const started = await beginSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      currentPassword: OWNER_PASSWORD,
    });
    confirmSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      code: codeAt(started.secret, email, atStep(step)),
      sessionId: null,
      now: new Date(atStep(step)),
    });
    fixture.controlPlane.db
      .prepare(`UPDATE user_second_factors SET secret_ciphertext = ? WHERE user_id = ? AND revoked_at IS NULL`)
      .run(Buffer.alloc(8), user.userId);
    const challenge = startLoginChallenge(
      fixture.controlPlane.db,
      user.userId,
      organization.organization.organizationId,
      new Date(atStep(step + 1)),
    );
    const refused = await post(fixture.app, "/api/cloud/login/second-factor", {
      challengeToken: challenge?.challengeToken,
      code: codeAt(started.secret, email, atStep(step + 1)),
    });
    expect(refused.status).toBe(503);
    expect(refused.body?.error).toBe("mfa_key_unavailable");
    expect(refused.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(false);
    fixture.close();
  });

  it("retires a login challenge after a password change, a reset, a replacement, and a revocation", async () => {
    const fixture = createCloudFixture();
    const organization = await addOrganization(fixture, "Atelier challenge");
    const email = "owner.challenge@example.test";
    const user = await addUser(fixture, {
      email,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });
    const step = 1_800_000_000;
    const first = await beginSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      currentPassword: OWNER_PASSWORD,
    });
    confirmSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      code: codeAt(first.secret, email, atStep(step)),
      sessionId: null,
      now: new Date(atStep(step)),
    });
    const organizationId = organization.organization.organizationId;
    const open = startLoginChallenge(fixture.controlPlane.db, user.userId, organizationId, new Date(atStep(step + 3)));
    expect(open).not.toBeNull();

    const session = fixture.controlPlane.createSession({ userId: user.userId, activeOrganizationId: organizationId });
    const changed = await post(
      fixture.app,
      "/api/account/password",
      { currentPassword: OWNER_PASSWORD, newPassword: "OwnerPass13" },
      `workos_cloud_session=${session.rawToken}`,
    );
    expect(changed.status).toBe(200);
    await expectChallengeRejected(fixture, open?.challengeToken ?? "", first.secret, email, step + 4);

    const again = startLoginChallenge(fixture.controlPlane.db, user.userId, organizationId, new Date(atStep(step + 5)));
    const issued = issuePlatformRecovery(fixture.controlPlane, { email });
    if (!issued.ok) {
      throw new Error(issued.error);
    }
    const reset = await post(fixture.app, "/api/cloud/password-reset/complete", {
      token: issued.value.rawToken,
      newPassword: "OwnerPass14",
    });
    expect(reset.status).toBe(204);
    await expectChallengeRejected(fixture, again?.challengeToken ?? "", first.secret, email, step + 6);

    const beforeReplace = startLoginChallenge(fixture.controlPlane.db, user.userId, organizationId, new Date(atStep(step + 7)));
    const replacement = await beginSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      currentPassword: "OwnerPass14",
    });
    confirmSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      code: codeAt(replacement.secret, email, atStep(step + 8)),
      sessionId: null,
      now: new Date(atStep(step + 8)),
    });
    await expectChallengeRejected(fixture, beforeReplace?.challengeToken ?? "", replacement.secret, email, step + 8);

    const beforeRevoke = startLoginChallenge(fixture.controlPlane.db, user.userId, organizationId, new Date(atStep(step + 9)));
    await revokeOwnSecondFactor(fixture.controlPlane, {
      userId: user.userId,
      email,
      currentPassword: "OwnerPass14",
      sessionId: null,
    });
    const renewed = await beginSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      currentPassword: "OwnerPass14",
    });
    confirmSecondFactorEnrollment(fixture.controlPlane, {
      userId: user.userId,
      email,
      code: codeAt(renewed.secret, email, atStep(step + 10)),
      sessionId: null,
      now: new Date(atStep(step + 10)),
    });
    await expectChallengeRejected(fixture, beforeRevoke?.challengeToken ?? "", renewed.secret, email, step + 10);
    const fresh = finishChallenge(fixture, user.userId, organizationId, email, renewed.secret, step + 11, step + 11);
    expect(fresh.userId).toBe(user.userId);
    fixture.close();
  });
});

const STEP_MS = 30_000;

function atStep(step: number): number {
  return step * STEP_MS + 15_000;
}

function finishChallenge(
  fixture: ReturnType<typeof createCloudFixture>,
  userId: string,
  organizationId: string,
  email: string,
  secret: string,
  observedStep: number,
  codeStep: number,
) {
  const when = new Date(atStep(observedStep));
  const challenge = startLoginChallenge(fixture.controlPlane.db, userId, organizationId, when);
  if (!challenge) {
    throw new Error("missing challenge");
  }
  return completeLoginChallenge(fixture.controlPlane, {
    challengeToken: challenge.challengeToken,
    code: codeAt(secret, email, atStep(codeStep)),
    now: when,
  });
}

function expectReuse(
  fixture: ReturnType<typeof createCloudFixture>,
  userId: string,
  organizationId: string,
  email: string,
  secret: string,
  observedStep: number,
  codeStep: number,
) {
  let caught: unknown;
  try {
    finishChallenge(fixture, userId, organizationId, email, secret, observedStep, codeStep);
    caught = null;
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(MfaFlowError);
  expect((caught as MfaFlowError).code).toBe("mfa_code_reused");
}

async function expectChallengeRejected(
  fixture: ReturnType<typeof createCloudFixture>,
  challengeToken: string,
  secret: string,
  email: string,
  codeStep: number,
) {
  const refused = await post(fixture.app, "/api/cloud/login/second-factor", {
    challengeToken,
    code: codeAt(secret, email, atStep(codeStep)),
  });
  expect(refused.status).toBe(401);
  expect(refused.body?.error).toBe("mfa_challenge_invalid");
  expect(refused.cookies.some((item) => item.startsWith("workos_cloud_session="))).toBe(false);
}
