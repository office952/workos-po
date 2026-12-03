import type { Context, Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import {
  ORGANIZATION_ROLE_PRESENTATION,
  capabilitiesForRole,
  isOrganizationRole,
  isScopedOrganizationRole,
} from "@workos-final/domain";
import { organizationRolesV1Enabled } from "./rolesFlag.js";
import { SESSION_COOKIE_CONTRACT, sessionCookieAttributes } from "../ops/sessionCookie.js";
import { loginPayloadBounded, productionLoginAttemptLimited } from "./loginGuard.js";
import { completeLoginChallenge, MfaFlowError, startLoginChallenge } from "./mfa.js";
import { OPERATOR_SESSION_COOKIE } from "../operator/store.js";
import {
  CLOUD_SESSION_COOKIE,
  CLOUD_SESSION_MAX_AGE_SEC,
  type CloudUser,
  type ControlPlane,
} from "./controlPlane.js";
import type { ApiEnv } from "./context.js";
import { PlaneIdentityError } from "./planeIdentity.js";
import {
  createPlatformOperatorSession,
  isPlatformOperator,
  resolvePlatformOperatorSession,
  revokePlatformOperatorSession,
} from "./platformOperator.js";

export const CLOUD_SESSION_COOKIE_CONTRACT = SESSION_COOKIE_CONTRACT;

export function registerCloudRoutes(app: Hono<ApiEnv>): void {
  app.get("/api/cloud/session", (c) => {
    if (c.get("accessMode") !== "cloud") {
      return c.json({ mode: "single_plane", user: null, organization: null, memberships: [] });
    }
    const controlPlane = c.get("controlPlane");
    if (!controlPlane) {
      return c.json({
        mode: "cloud",
        authConfigured: false,
        user: null,
        organization: null,
        memberships: [],
      });
    }
    const cookie = getCookie(c, CLOUD_SESSION_COOKIE);
    const platform = resolvePlatformOperatorSession(controlPlane.db, cookie);
    if (platform.ok) {
      return c.json({
        mode: "cloud",
        platformOperator: true,
        user: { userId: platform.user.userId, email: platform.user.email },
        organization: null,
        memberships: [],
      });
    }
    const resolved = controlPlane.resolveSession(cookie);
    if (!resolved.ok) {
      return c.json({ mode: "cloud", user: null, organization: null, memberships: [] });
    }
    const organization = controlPlane.getOrganization(resolved.session.activeOrganizationId);
    const membership = controlPlane.getActiveMembership(
      resolved.user.userId,
      resolved.session.activeOrganizationId,
    );
    const scopedDisabled =
      membership !== null &&
      isScopedOrganizationRole(membership.role) &&
      !organizationRolesV1Enabled(c.get("env") ?? process.env);
    if (!organization || organization.status !== "ACTIVE" || !membership || scopedDisabled) {
      controlPlane.revokeSession(cookie);
      return c.json({ mode: "cloud", user: null, organization: null, memberships: [] });
    }
    const memberships = controlPlane.listMembershipsForUser(resolved.user.userId);
    return c.json({
      mode: "cloud",
      user: { userId: resolved.user.userId, email: resolved.user.email },
      organization: {
        organizationId: organization.organizationId,
        displayName: organization.displayName,
        slug: organization.slug,
        role: membership.role,
        ...roleCapabilityPresentation(membership.role),
      },
      memberships,
    });
  });

  app.post("/api/cloud/login", async (c) => {
    if (c.get("accessMode") !== "cloud") {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    const controlPlane = c.get("controlPlane");
    if (!controlPlane) {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    const body = (await c.req.json().catch(() => null)) as {
      email?: unknown;
      password?: unknown;
      organizationId?: unknown;
      scope?: unknown;
    } | null;
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password || !loginPayloadBounded(email, password)) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    if (productionLoginAttemptLimited(c)) {
      return c.json({ error: "rate_limited" }, 429);
    }
    const verified = await controlPlane.verifyLogin(email, password);
    if (!verified.ok) {
      const status = verified.error === "rate_limited" ? 429 : verified.error === "disabled" ? 403 : 401;
      return c.json({ error: verified.error }, status);
    }
    const rolesEnabled = organizationRolesV1Enabled(c.get("env") ?? process.env);
    const memberships = controlPlane
      .listMembershipsForUser(verified.user.userId)
      .filter((item) => item.status === "ACTIVE")
      // V1 forward recovery: scoped roles are inactive while WORKOS_ORG_ROLES_V1 is off.
      .filter((item) => rolesEnabled || !isScopedOrganizationRole(item.role));
    const platformScope = body?.scope === "platform";
    const presented = getCookie(c, CLOUD_SESSION_COOKIE);
    if (platformScope) {
      if (!isPlatformOperator(controlPlane.db, verified.user.userId)) {
        return c.json({ error: "not_platform_operator" }, 403);
      }
      return respondPlatformLogin(c, controlPlane, verified.user, presented);
    }
    if (memberships.length === 0) {
      if (isPlatformOperator(controlPlane.db, verified.user.userId)) {
        return respondPlatformLogin(c, controlPlane, verified.user, presented);
      }
      return c.json({ error: "no_membership" }, 403);
    }
    const requested =
      typeof body?.organizationId === "string" ? body.organizationId.trim() : "";
    let organizationId = memberships[0]?.organizationId ?? "";
    if (memberships.length > 1) {
      if (!requested) {
        return c.json(
          {
            error: "organization_selection_required",
            memberships,
          },
          409,
        );
      }
      const selected = memberships.find((item) => item.organizationId === requested);
      if (!selected) {
        return c.json({ error: "forbidden" }, 403);
      }
      organizationId = selected.organizationId;
    } else if (requested && requested !== organizationId) {
      return c.json({ error: "forbidden" }, 403);
    }
    const challenge = startLoginChallenge(controlPlane.db, verified.user.userId, organizationId);
    if (challenge) {
      return c.json({ mfaRequired: true, challengeToken: challenge.challengeToken, expiresAt: challenge.expiresAt });
    }
    retirePresentedCloudSession(controlPlane, presented);
    let created: ReturnType<typeof controlPlane.createSession>;
    try {
      created = controlPlane.createSession({
        userId: verified.user.userId,
        activeOrganizationId: organizationId,
      });
    } catch {
      return c.json({ error: "no_membership" }, 403);
    }
    const { session, rawToken } = created;
    setCloudSessionCookie(c, rawToken);
    const organization = controlPlane.getOrganization(organizationId);
    const membership = memberships.find((item) => item.organizationId === organizationId);
    return c.json({
      mode: "cloud",
      user: { userId: verified.user.userId, email: verified.user.email },
      organization: organization
        ? {
            organizationId: organization.organizationId,
            displayName: organization.displayName,
            slug: organization.slug,
            role: membership?.role ?? null,
            ...roleCapabilityPresentation(membership?.role ?? null),
          }
        : null,
      memberships,
      session: { sessionId: session.sessionId, expiresAt: session.expiresAt },
    });
  });

  app.post("/api/cloud/login/second-factor", async (c) => {
    const controlPlane = c.get("controlPlane");
    if (!controlPlane) {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    const body = (await c.req.json().catch(() => null)) as { challengeToken?: unknown; code?: unknown } | null;
    const challengeToken = typeof body?.challengeToken === "string" ? body.challengeToken : "";
    const code = typeof body?.code === "string" ? body.code : "";
    if (!challengeToken || !code) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    let completed: { userId: string; organizationId: string | null };
    try {
      completed = completeLoginChallenge(controlPlane, {
        challengeToken,
        code,
        env: c.get("env") ?? process.env,
      });
    } catch (error) {
      if (error instanceof MfaFlowError) {
        return c.json({ error: error.code }, error.status as 401 | 403 | 404 | 409 | 429 | 503);
      }
      throw error;
    }
    const user = controlPlane.getUser(completed.userId);
    if (!user) {
      return c.json({ error: "mfa_challenge_invalid" }, 401);
    }
    const presented = getCookie(c, CLOUD_SESSION_COOKIE);
    if (!completed.organizationId) {
      return respondPlatformLogin(c, controlPlane, user, presented, { factorSatisfied: true });
    }
    retirePresentedCloudSession(controlPlane, presented);
    let created: ReturnType<typeof controlPlane.createSession>;
    try {
      created = controlPlane.createSession({
        userId: user.userId,
        activeOrganizationId: completed.organizationId,
      });
    } catch {
      return c.json({ error: "no_membership" }, 403);
    }
    setCloudSessionCookie(c, created.rawToken);
    const organization = controlPlane.getOrganization(completed.organizationId);
    const membership = controlPlane
      .listMembershipsForUser(user.userId)
      .find((item) => item.organizationId === completed.organizationId);
    return c.json({
      mode: "cloud",
      user: { userId: user.userId, email: user.email },
      organization: organization
        ? {
            organizationId: organization.organizationId,
            displayName: organization.displayName,
            slug: organization.slug,
            role: membership?.role ?? null,
            ...roleCapabilityPresentation(membership?.role ?? null),
          }
        : null,
      session: { sessionId: created.session.sessionId, expiresAt: created.session.expiresAt },
    });
  });

  app.post("/api/cloud/logout", (c) => {
    const controlPlane = c.get("controlPlane");
    const registry = c.get("runtimeRegistry");
    const operatorToken = getCookie(c, OPERATOR_SESSION_COOKIE);
    if (controlPlane && registry) {
      const resolved = controlPlane.resolveSession(getCookie(c, CLOUD_SESSION_COOKIE));
      if (resolved.ok) {
        const descriptor = controlPlane.getPlaneByOrganization(
          resolved.session.activeOrganizationId,
        );
        if (descriptor) {
          try {
            const runtime = registry.getOrOpen(descriptor, controlPlane.cloudRoot);
            if (operatorToken) {
              runtime.logoutOperatorSession(operatorToken);
            }
          } catch (error) {
            if (!(error instanceof PlaneIdentityError)) {
              throw error;
            }
          }
        }
      }
      controlPlane.revokeSession(getCookie(c, CLOUD_SESSION_COOKIE));
      revokePlatformOperatorSession(controlPlane.db, getCookie(c, CLOUD_SESSION_COOKIE));
    }
    clearSessionCookie(c, CLOUD_SESSION_COOKIE);
    clearSessionCookie(c, OPERATOR_SESSION_COOKIE);
    return c.json({ ok: true });
  });

  app.post("/api/cloud/active-organization", async (c) => {
    if (c.get("accessMode") !== "cloud") {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    const controlPlane = c.get("controlPlane");
    const user = c.get("cloudUser");
    const current = c.get("organization");
    const runtime = c.get("productSystem");
    if (!controlPlane || !user) {
      return c.json({ error: "invalid_session" }, 401);
    }
    const body = (await c.req.json().catch(() => null)) as { organizationId?: unknown } | null;
    const organizationId =
      typeof body?.organizationId === "string" ? body.organizationId.trim() : "";
    if (!organizationId) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const membership = controlPlane.getActiveMembership(user.userId, organizationId);
    const organization = controlPlane.getOrganization(organizationId);
    if (!membership || !organization) {
      return c.json({ error: "forbidden" }, 403);
    }
    if (organization.status !== "ACTIVE") {
      return c.json({ error: "organization_disabled" }, 403);
    }
    const resolved = controlPlane.resolveSession(getCookie(c, CLOUD_SESSION_COOKIE));
    if (!resolved.ok) {
      return c.json({ error: "invalid_session" }, 401);
    }
    const operatorToken = getCookie(c, OPERATOR_SESSION_COOKIE);
    if (runtime && operatorToken && current?.organizationId !== organizationId) {
      runtime.logoutOperatorSession(operatorToken);
    }
    clearSessionCookie(c, OPERATOR_SESSION_COOKIE);
    const switchedSession = controlPlane.switchActiveOrganization(
      resolved.session.sessionId,
      organizationId,
    );
    if (!switchedSession) {
      return c.json({ error: "forbidden" }, 403);
    }
    const memberships = controlPlane.listMembershipsForUser(user.userId);
    return c.json({
      mode: "cloud",
      user: { userId: user.userId, email: user.email },
      organization: {
        organizationId: organization.organizationId,
        displayName: organization.displayName,
        slug: organization.slug,
        role: membership.role,
        ...roleCapabilityPresentation(membership.role),
      },
      memberships,
    });
  });
}

/**
 * V1 Organization Access: the client reflects server-owned capabilities; it never derives them.
 */
function respondPlatformLogin(
  c: Context<ApiEnv>,
  controlPlane: ControlPlane,
  user: CloudUser,
  presented: string | undefined,
  options: { factorSatisfied?: boolean } = {},
) {
  const challenge = options.factorSatisfied ? null : startLoginChallenge(controlPlane.db, user.userId, null);
  if (challenge) {
    return c.json({ mfaRequired: true, challengeToken: challenge.challengeToken, expiresAt: challenge.expiresAt });
  }
  retirePresentedCloudSession(controlPlane, presented);
  try {
    const created = createPlatformOperatorSession(controlPlane.db, user.userId);
    setCloudSessionCookie(c, created.rawToken);
    return c.json({
      mode: "cloud",
      platformOperator: true,
      user: { userId: user.userId, email: user.email },
      organization: null,
      memberships: [],
      session: { sessionId: created.session.sessionId, expiresAt: created.session.expiresAt },
    });
  } catch {
    return c.json({ error: "not_platform_operator" }, 403);
  }
}

export function roleCapabilityPresentation(role: string | null): { roleLabel: string | null; capabilities: string[] } {
  return {
    roleLabel: isOrganizationRole(role) ? ORGANIZATION_ROLE_PRESENTATION[role].label : null,
    capabilities: capabilitiesForRole(role),
  };
}

function retirePresentedCloudSession(controlPlane: ControlPlane, presented: string | undefined): void {
  controlPlane.revokeSession(presented);
  revokePlatformOperatorSession(controlPlane.db, presented);
}

export function clearSessionCookie(c: Context<ApiEnv>, name: string): void {
  const env = c.get("env") ?? process.env;
  deleteCookie(c, name, sessionCookieAttributes(env));
}

export function setCloudSessionCookie(c: Context<ApiEnv>, rawToken: string): void {
  const env = c.get("env") ?? process.env;
  setCookie(c, CLOUD_SESSION_COOKIE, rawToken, {
    ...sessionCookieAttributes(env),
    maxAge: CLOUD_SESSION_MAX_AGE_SEC,
  });
}
