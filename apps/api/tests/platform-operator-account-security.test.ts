import { randomBytes } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { afterEach, describe, expect, it } from "vitest";
import { grantPlatformOperator } from "../src/cloud/platformOperator.js";
import { provisionCloudUser } from "../src/cloud/provision.js";
import { resetAccessRateLimits } from "../src/cloud/accessLifecycle.js";
import {
  OWNER_PASSWORD,
  addOrganization,
  addUser,
  cleanupCloudTemps,
  createCloudFixture,
  loginCloud,
} from "./cloud-harness.js";

const OPERATOR_EMAIL = "platform.operator@example.test";
const OPERATOR_PASSWORD = "OperatorPass12";
const COMPANY_EMAIL = "company.owner@example.test";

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

function sessionCookie(cookies: string[]): string | undefined {
  return cookies.find((item) => item.startsWith("workos_cloud_session="))?.split(";", 1)[0];
}

async function request(
  app: ReturnType<typeof createCloudFixture>["app"],
  method: string,
  path: string,
  input: { cookie?: string; body?: unknown; origin?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (input.body !== undefined) {
    headers["content-type"] = "application/json";
  }
  if (input.cookie) {
    headers.cookie = input.cookie;
  }
  if (input.origin) {
    headers.origin = input.origin;
  }
  const response = await app.request(path, {
    method,
    headers,
    body: input.body === undefined ? undefined : JSON.stringify(input.body),
  });
  return {
    status: response.status,
    body: (await response.json().catch(() => null)) as Record<string, unknown> | null,
    cookies: response.headers.getSetCookie(),
  };
}

describe("platform operator own-account security", () => {
  it("enrolls MFA, requires it at the next login, and keeps organization data closed", async () => {
    const fixture = createCloudFixture();
    const operator = await provisionCloudUser(fixture.controlPlane, {
      email: OPERATOR_EMAIL,
      password: OPERATOR_PASSWORD,
    });
    grantPlatformOperator(fixture.controlPlane.db, operator.userId);
    const organization = await addOrganization(fixture, "Atelier izolat", "SYNTHETIC_TEST");
    const owner = await addUser(fixture, {
      email: COMPANY_EMAIL,
      password: OWNER_PASSWORD,
      organizationId: organization.organization.organizationId,
      role: "owner",
    });

    const login = await request(fixture.app, "POST", "/api/cloud/login", {
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    expect(login.status).toBe(200);
    expect(login.body?.platformOperator).toBe(true);
    expect(login.body?.organization).toBeNull();
    expect(login.body?.memberships).toEqual([]);
    const cookie = sessionCookie(login.cookies);
    expect(cookie).toBeTruthy();

    const security = await request(fixture.app, "GET", "/api/account/security", { cookie });
    expect(security.status).toBe(200);
    expect(security.body?.email).toBe(OPERATOR_EMAIL);
    expect(security.body?.memberships).toEqual([]);
    expect(security.body?.secondFactor).toEqual({ capability: "optional", confirmed: false });
    const sessions = security.body?.sessions as Array<{ current: boolean }>;
    expect(sessions.some((item) => item.current)).toBe(true);

    const customers = await request(fixture.app, "GET", "/api/customers", { cookie });
    expect(customers.status).toBe(403);
    expect(customers.body?.error).toBe("platform_scope");
    const passwordChange = await request(fixture.app, "POST", "/api/account/password", {
      cookie,
      body: { currentPassword: OPERATOR_PASSWORD, newPassword: "AnotherPass12" },
    });
    expect(passwordChange.status).toBe(403);
    expect(passwordChange.body?.error).toBe("platform_scope");
    const revokeOthers = await request(fixture.app, "POST", "/api/account/sessions/revoke-others", { cookie });
    expect(revokeOthers.status).toBe(403);
    expect(revokeOthers.body?.error).toBe("platform_scope");

    const verification = await request(fixture.app, "POST", "/api/account/email-verification", {
      cookie,
      body: { email: COMPANY_EMAIL },
    });
    expect(verification.status).toBe(409);
    expect(verification.body?.error).toBe("delivery_unavailable");
    const foreignTokens = fixture.controlPlane.db
      .prepare(`SELECT COUNT(*) AS count FROM credential_tokens WHERE user_id = ?`)
      .get(owner.userId) as { count: number };
    expect(foreignTokens.count).toBe(0);

    const enrolled = await request(fixture.app, "POST", "/api/account/second-factor/enrollment", {
      cookie,
      body: { currentPassword: OPERATOR_PASSWORD, email: COMPANY_EMAIL, userId: owner.userId },
    });
    expect(enrolled.status).toBe(200);
    const secret = String(enrolled.body?.secret);
    expect(secret.length).toBeGreaterThan(0);
    const ownerFactors = fixture.controlPlane.db
      .prepare(`SELECT COUNT(*) AS count FROM user_second_factors WHERE user_id = ?`)
      .get(owner.userId) as { count: number };
    expect(ownerFactors.count).toBe(0);

    const enrolledAt = Date.now();
    const confirmed = await request(fixture.app, "POST", "/api/account/second-factor/confirm", {
      cookie,
      body: { code: codeAt(secret, OPERATOR_EMAIL, enrolledAt) },
    });
    expect(confirmed.status).toBe(200);
    const recoveryCodes = confirmed.body?.recoveryCodes as string[];
    expect(recoveryCodes).toHaveLength(8);
    expect(new Set(recoveryCodes).size).toBe(8);
    expect(recoveryCodes.every((item) => /^[a-z2-9]{5}-[a-z2-9]{5}$/.test(item))).toBe(true);

    const challenged = await request(fixture.app, "POST", "/api/cloud/login", {
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    expect(challenged.status).toBe(200);
    expect(challenged.body?.mfaRequired).toBe(true);
    expect(challenged.body?.session).toBeUndefined();
    expect(sessionCookie(challenged.cookies)).toBeUndefined();

    const rejected = await request(fixture.app, "POST", "/api/cloud/login/second-factor", {
      body: { challengeToken: challenged.body?.challengeToken, code: "000000" },
    });
    expect(rejected.status).toBe(401);
    expect(rejected.body?.error).toBe("mfa_invalid_code");
    expect(sessionCookie(rejected.cookies)).toBeUndefined();

    const firstCode = codeAt(secret, OPERATOR_EMAIL, enrolledAt + 30_000);
    const accepted = await request(fixture.app, "POST", "/api/cloud/login/second-factor", {
      body: { challengeToken: challenged.body?.challengeToken, code: firstCode },
    });
    expect(accepted.status).toBe(200);
    expect(accepted.body?.platformOperator).toBe(true);
    expect(sessionCookie(accepted.cookies)).toBeTruthy();

    const again = await request(fixture.app, "POST", "/api/cloud/login", {
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    const reused = await request(fixture.app, "POST", "/api/cloud/login/second-factor", {
      body: { challengeToken: again.body?.challengeToken, code: firstCode },
    });
    expect(reused.status).toBe(401);
    expect(reused.body?.error).toBe("mfa_code_reused");
    expect(sessionCookie(reused.cookies)).toBeUndefined();

    const recoveryLogin = await request(fixture.app, "POST", "/api/cloud/login", {
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    const recovered = await request(fixture.app, "POST", "/api/cloud/login/second-factor", {
      body: { challengeToken: recoveryLogin.body?.challengeToken, code: recoveryCodes[0] },
    });
    expect(recovered.status).toBe(200);
    expect(sessionCookie(recovered.cookies)).toBeTruthy();
    const recoveryAgain = await request(fixture.app, "POST", "/api/cloud/login", {
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    const spent = await request(fixture.app, "POST", "/api/cloud/login/second-factor", {
      body: { challengeToken: recoveryAgain.body?.challengeToken, code: recoveryCodes[0] },
    });
    expect(spent.status).toBe(401);
    expect(spent.body?.error).toBe("mfa_invalid_code");
    expect(sessionCookie(spent.cookies)).toBeUndefined();

    const operatorCookie = sessionCookie(recovered.cookies);
    const revokeOther = await request(fixture.app, "POST", "/api/platform/second-factor/revoke", {
      cookie: operatorCookie,
      body: { email: COMPANY_EMAIL },
    });
    expect(revokeOther.status).toBe(403);
    expect(revokeOther.body?.error).toBe("platform_factor_reset_inactive");

    const revoked = await request(fixture.app, "POST", "/api/account/second-factor/revoke", {
      cookie: operatorCookie,
      body: { currentPassword: OPERATOR_PASSWORD, email: COMPANY_EMAIL },
    });
    expect(revoked.status).toBe(200);
    expect(revoked.body).toEqual({ revoked: true });
    const ownerStill = fixture.controlPlane.db
      .prepare(`SELECT COUNT(*) AS count FROM user_second_factors WHERE user_id = ? AND revoked_at IS NULL AND confirmed_at IS NOT NULL`)
      .get(owner.userId) as { count: number };
    expect(ownerStill.count).toBe(0);
    const clearLogin = await request(fixture.app, "POST", "/api/cloud/login", {
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    expect(clearLogin.status).toBe(200);
    expect(clearLogin.body?.mfaRequired).toBeUndefined();
    expect(sessionCookie(clearLogin.cookies)).toBeTruthy();

    const company = await loginCloud(
      fixture.app,
      COMPANY_EMAIL,
      OWNER_PASSWORD,
      organization.organization.organizationId,
    );
    expect(company.cookie).toBeTruthy();
    const companySecurity = await request(fixture.app, "GET", "/api/account/security", { cookie: company.cookie ?? undefined });
    expect(companySecurity.status).toBe(200);
    expect(companySecurity.body?.email).toBe(COMPANY_EMAIL);
    const companyCustomers = await request(fixture.app, "GET", "/api/customers", { cookie: company.cookie ?? undefined });
    expect(companyCustomers.status).toBe(200);
    const companyEnrollment = await request(fixture.app, "POST", "/api/account/second-factor/enrollment", {
      cookie: company.cookie ?? undefined,
      body: { currentPassword: OWNER_PASSWORD },
    });
    expect(companyEnrollment.status).toBe(200);

    fixture.close();
  });

  it("keeps the production origin check on the operator's own enrollment", async () => {
    const fixture = createCloudFixture({
      env: {
        NODE_ENV: "production",
        WORKOS_PUBLIC_ORIGIN: "https://workos.example",
        WORKOS_MFA_DATA_KEY: randomBytes(32).toString("base64"),
      },
    });
    const operator = await provisionCloudUser(fixture.controlPlane, {
      email: OPERATOR_EMAIL,
      password: OPERATOR_PASSWORD,
    });
    grantPlatformOperator(fixture.controlPlane.db, operator.userId);
    const login = await request(fixture.app, "POST", "/api/cloud/login", {
      origin: "https://workos.example",
      body: { email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD },
    });
    const cookie = sessionCookie(login.cookies);
    const blocked = await request(fixture.app, "POST", "/api/account/second-factor/enrollment", {
      cookie,
      origin: "https://evil.example",
      body: { currentPassword: OPERATOR_PASSWORD },
    });
    expect(blocked.status).toBe(403);
    expect(blocked.body?.error).toBe("origin_forbidden");
    const allowed = await request(fixture.app, "POST", "/api/account/second-factor/enrollment", {
      cookie,
      origin: "https://workos.example",
      body: { currentPassword: OPERATOR_PASSWORD },
    });
    expect(allowed.status).toBe(200);
    expect(typeof allowed.body?.secret).toBe("string");
    fixture.close();
  });
});
