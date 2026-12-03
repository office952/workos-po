import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { accessRateLimited, resetAccessRateLimits } from "../src/cloud/accessLifecycle.js";
import { UNKNOWN_CLIENT_ADDRESS } from "../src/cloud/clientAddress.js";
import { PRODUCTION_LOGIN_ATTEMPT_LIMIT, PRODUCTION_LOGIN_ATTEMPT_WINDOW_MS } from "../src/cloud/loginGuard.js";
import { publicFaultCode } from "../src/ops/httpSecurity.js";
import { sessionCookieAttributes } from "../src/ops/sessionCookie.js";
import {
  addOrganization,
  addUser,
  cleanupCloudTemps,
  createCloudFixture,
  loginCloud,
  OWNER_PASSWORD,
} from "./cloud-harness.js";

afterEach(() => {
  resetAccessRateLimits();
  cleanupCloudTemps();
});

const hosted = {
  NODE_ENV: "production",
  WORKOS_PUBLIC_ORIGIN: "https://workos.example",
};

function rawToken(cookiePair: string): string {
  return decodeURIComponent(cookiePair.slice(cookiePair.indexOf("=") + 1));
}

describe("hosted security foundation", () => {
  it("sends baseline security headers and keeps development loopback free of hosted claims", async () => {
    const app = createApp({ env: { NODE_ENV: "development" } });
    const response = await app.request("/api/health");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("cross-origin-resource-policy")).toBeNull();
    expect(response.headers.get("strict-transport-security")).toBeNull();
    expect(sessionCookieAttributes({ NODE_ENV: "development", WORKOS_PUBLIC_ORIGIN: "http://127.0.0.1:5173" }).secure).toBe(
      false,
    );
  });

  it("rejects a cross-site mutation and accepts a same-origin mutation marker", async () => {
    const app = createApp({ env: { NODE_ENV: "development" } });
    const blocked = await app.request("/api/cloud/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "sec-fetch-site": "cross-site",
        origin: "http://127.0.0.1:5173",
      },
      body: JSON.stringify({ email: "a@b.test", password: "OwnerPass12" }),
    });
    expect(blocked.status).toBe(403);
    expect(await blocked.json()).toEqual({ error: "origin_forbidden" });

    const allowed = await app.request("/api/cloud/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "sec-fetch-site": "same-origin",
      },
      body: JSON.stringify({ email: "a@b.test", password: "OwnerPass12" }),
    });
    expect(allowed.status).not.toBe(403);
  });

  it("refuses an oversized login secret before authentication and hides internal failures", async () => {
    const fixture = createCloudFixture();
    const response = await fixture.app.request("/api/cloud/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "owner@example.test", password: "p".repeat(257) }),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_payload" });
    fixture.close();

    const app = createApp();
    app.get("/api/__security_probe", () => {
      throw new Error("session-token=secret password=hunter C:\\cloud\\root");
    });
    const failed = await app.request("/api/__security_probe");
    expect(failed.status).toBe(500);
    const text = await failed.text();
    expect(text).toContain("internal_error");
    expect(text).not.toContain("hunter");
    expect(text).not.toContain("session-token");
    expect(text).not.toContain("cloud");
    expect(publicFaultCode(new Error("C:\\Users\\secret\\control-plane.sqlite"))).toBe("startup_failed");
    expect(publicFaultCode(Object.assign(new Error("detail"), { code: "production_origin_missing" }))).toBe(
      "production_origin_missing",
    );
  });

  it("rotates the presented session on login and clears the hosted cookie with Secure", async () => {
    const fixture = createCloudFixture({ env: hosted });
    const org = await addOrganization(fixture, "Secure Org");
    await addUser(fixture, {
      email: "owner@secure.test",
      password: OWNER_PASSWORD,
      organizationId: org.organization.organizationId,
      role: "owner",
    });
    const first = await loginCloud(fixture.app, "owner@secure.test", OWNER_PASSWORD, undefined, {
      origin: "https://workos.example",
    });
    expect(first.cookie).toBeTruthy();
    const second = await fixture.app.request("/api/cloud/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://workos.example",
        cookie: first.cookie ?? "",
      },
      body: JSON.stringify({ email: "owner@secure.test", password: OWNER_PASSWORD }),
    });
    expect(second.status).toBe(200);
    const nextCookie = second.headers.getSetCookie().find((item) => item.startsWith("workos_cloud_session="));
    expect(nextCookie).toMatch(/Secure/i);
    expect(fixture.controlPlane.resolveSession(rawToken(first.cookie ?? "")).ok).toBe(false);
    const pair = nextCookie?.split(";", 1)[0] ?? "";
    expect(fixture.controlPlane.resolveSession(rawToken(pair)).ok).toBe(true);

    const logout = await fixture.app.request("/api/cloud/logout", {
      method: "POST",
      headers: { origin: "https://workos.example", cookie: pair },
    });
    expect(logout.status).toBe(200);
    const cleared = logout.headers.getSetCookie().find((item) => item.startsWith("workos_cloud_session="));
    expect(cleared).toMatch(/Secure/i);
    expect(cleared).toMatch(/Max-Age=0/i);
    expect(fixture.controlPlane.resolveSession(rawToken(pair)).ok).toBe(false);
    fixture.close();
  });

  it("rate-limits repeated production login attempts from one address and still allows a development attempt", async () => {
    const fixture = createCloudFixture({ env: hosted });
    for (let attempt = 0; attempt < PRODUCTION_LOGIN_ATTEMPT_LIMIT; attempt += 1) {
      accessRateLimited(
        `cloud-login:${UNKNOWN_CLIENT_ADDRESS}`,
        PRODUCTION_LOGIN_ATTEMPT_LIMIT,
        PRODUCTION_LOGIN_ATTEMPT_WINDOW_MS,
        fixture.controlPlane.db,
      );
    }
    const limited = await fixture.app.request("/api/cloud/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://workos.example",
      },
      body: JSON.stringify({ email: "missing@secure.test", password: OWNER_PASSWORD }),
    });
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: "rate_limited" });
    fixture.close();

    resetAccessRateLimits();
    const development = createCloudFixture({ env: { NODE_ENV: "development" } });
    const open = await development.app.request("/api/cloud/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "missing@secure.test", password: OWNER_PASSWORD }),
    });
    expect(open.status).toBe(401);
    development.close();
  });

  it("refuses to build a production app when the development operator bypass is set", () => {
    const fixture = createCloudFixture();
    expect(() =>
      createApp({
        cloud: { controlPlane: fixture.controlPlane, registry: fixture.registry },
        env: { ...hosted, WORKOS_DEV_OPERATOR_BYPASS: "1" },
      }),
    ).toThrow(/allowed only when NODE_ENV is development or test/);
    fixture.close();
  });
});
