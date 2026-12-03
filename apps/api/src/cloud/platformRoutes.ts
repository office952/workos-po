import type { Hono } from "hono";
import {
  assertCloudProvisionNotProduction,
  provisionControlledOrganization,
  ProvisionConflictError,
  resumeControlledOrganizationProvision,
} from "./provision.js";
import { normalizeEmail } from "./controlPlane.js";
import {
  listPlatformAdministrationEvents,
  recordPlatformAdministrationEvent,
} from "./platformOperator.js";
import { MfaFlowError, platformRevokeSecondFactor } from "./mfa.js";
import type { ApiEnv } from "./context.js";

export function registerPlatformRoutes(app: Hono<ApiEnv>): void {
  app.get("/api/platform/organizations", (c) => {
    if (!c.get("platformOperator")) {
      return c.json({ error: "not_platform_operator" }, 403);
    }
    const controlPlane = c.get("controlPlane");
    if (!controlPlane) {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    return c.json({
      organizations: controlPlane.listOrganizations().map(presentOrganization),
    });
  });

  app.get("/api/platform/events", (c) => {
    if (!c.get("platformOperator")) {
      return c.json({ error: "not_platform_operator" }, 403);
    }
    const controlPlane = c.get("controlPlane");
    if (!controlPlane) {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    return c.json({ events: listPlatformAdministrationEvents(controlPlane.db) });
  });

  app.post("/api/platform/organizations", async (c) => {
    if (!c.get("platformOperator")) {
      return c.json({ error: "not_platform_operator" }, 403);
    }
    const controlPlane = c.get("controlPlane");
    const actor = c.get("cloudUser");
    if (!controlPlane || !actor) {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    const body = (await c.req.json().catch(() => null)) as {
      displayName?: unknown;
      ownerEmail?: unknown;
      ownerPassword?: unknown;
      confirm?: unknown;
    } | null;
    const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";
    const ownerEmail = typeof body?.ownerEmail === "string" ? normalizeEmail(body.ownerEmail) : "";
    const ownerPassword = typeof body?.ownerPassword === "string" ? body.ownerPassword : "";
    if (!displayName || !ownerEmail || !ownerPassword || body?.confirm !== true) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    if (ownerEmail === normalizeEmail(actor.email)) {
      recordPlatformAdministrationEvent(controlPlane.db, {
        actorUserId: actor.userId,
        action: "provision_organization",
        result: "refused",
        detail: "operator_cannot_own_organization",
      });
      return c.json({ error: "operator_cannot_own_organization" }, 403);
    }
    try {
      assertCloudProvisionNotProduction(c.get("env") ?? process.env);
    } catch (error) {
      const code = error instanceof ProvisionConflictError ? error.code : "production_refused";
      recordPlatformAdministrationEvent(controlPlane.db, {
        actorUserId: actor.userId,
        action: "provision_organization",
        result: "refused",
        detail: code,
      });
      return c.json({ error: code }, 403);
    }
    const existing = controlPlane.listOrganizations().find(
      (organization) => organization.displayName.trim().toLocaleLowerCase("ro") === displayName.toLocaleLowerCase("ro"),
    );
    try {
      if (existing) {
        if (existing.provisionOwnerEmail && existing.provisionOwnerEmail !== ownerEmail) {
          recordPlatformAdministrationEvent(controlPlane.db, {
            actorUserId: actor.userId,
            action: "provision_organization",
            organizationId: existing.organizationId,
            result: "conflict",
            detail: "organization_identity_conflict",
          });
          return c.json({ error: "organization_identity_conflict", organization: presentOrganization(existing) }, 409);
        }
        if (existing.status === "ACTIVE") {
          recordPlatformAdministrationEvent(controlPlane.db, {
            actorUserId: actor.userId,
            action: "provision_organization",
            organizationId: existing.organizationId,
            result: "already_active",
          });
          return c.json({ alreadyActive: true, organization: presentOrganization(controlPlane.getOrganization(existing.organizationId) ?? existing) });
        }
        const resumed = await resumeControlledOrganizationProvision({
          cloudRoot: controlPlane.cloudRoot,
          organizationId: existing.organizationId,
          email: ownerEmail,
          password: ownerPassword,
          intent: "NEW_ORGANIZATION",
          confirmControlledProvision: true,
        });
        recordPlatformAdministrationEvent(controlPlane.db, {
          actorUserId: actor.userId,
          action: "provision_organization",
          organizationId: resumed.organization.organizationId,
          result: resumed.alreadyActive ? "already_active" : "resumed",
        });
        return c.json({
          alreadyActive: resumed.alreadyActive,
          organization: presentOrganization(resumed.organization),
          ownerEmail: resumed.user.email,
        });
      }
      const created = await provisionControlledOrganization({
        cloudRoot: controlPlane.cloudRoot,
        displayName,
        email: ownerEmail,
        password: ownerPassword,
        intent: "NEW_ORGANIZATION",
        confirmControlledProvision: true,
      });
      recordPlatformAdministrationEvent(controlPlane.db, {
        actorUserId: actor.userId,
        action: "provision_organization",
        organizationId: created.organization.organizationId,
        result: "provisioned",
      });
      return c.json({
        alreadyActive: created.alreadyActive,
        organization: presentOrganization(created.organization),
        ownerEmail: created.user.email,
      }, 201);
    } catch (error) {
      const code = error instanceof ProvisionConflictError ? error.code : "provision_failed";
      recordPlatformAdministrationEvent(controlPlane.db, {
        actorUserId: actor.userId,
        action: "provision_organization",
        organizationId: existing?.organizationId ?? null,
        result: "failed",
        detail: code,
      });
      const status = code === "production_refused" ? 403 : code === "invalid_password" || code.startsWith("invalid_password") ? 400 : 409;
      return c.json({ error: code }, status);
    }
  });

  app.post("/api/platform/second-factor/revoke", async (c) => {
    if (!c.get("platformOperator")) {
      return c.json({ error: "not_platform_operator" }, 403);
    }
    const controlPlane = c.get("controlPlane");
    const actor = c.get("cloudUser");
    if (!controlPlane || !actor) {
      return c.json({ error: "cloud_disabled" }, 404);
    }
    const body = (await c.req.json().catch(() => null)) as { email?: unknown } | null;
    const email = typeof body?.email === "string" ? body.email : "";
    if (!email) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    try {
      platformRevokeSecondFactor(controlPlane, { actorUserId: actor.userId, email });
      return c.json({ revoked: true });
    } catch (error) {
      if (error instanceof MfaFlowError) {
        return c.json({ error: error.code }, error.status as 401 | 403 | 404);
      }
      throw error;
    }
  });
}

function presentOrganization(organization: {
  organizationId: string;
  slug: string;
  displayName: string;
  status: string;
  provisionOwnerEmail: string | null;
  provisionFailureCode: string | null;
  createdAt: string;
  updatedAt: string;
}) {
  return {
    organizationId: organization.organizationId,
    slug: organization.slug,
    displayName: organization.displayName,
    status: organization.status,
    provisionOwnerEmail: organization.provisionOwnerEmail,
    provisionFailureCode: organization.provisionFailureCode,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  };
}
