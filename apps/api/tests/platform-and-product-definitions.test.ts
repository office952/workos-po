import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import { derivePlanePaths } from "../src/cloud/paths.js";
import { grantPlatformOperator } from "../src/cloud/platformOperator.js";
import { provisionControlledOrganization } from "../src/cloud/provision.js";
import {
  MEMBER_PASSWORD,
  OWNER_PASSWORD,
  addUser,
  cleanupCloudTemps,
  createCloudFixture,
  loginCloud,
  type CloudFixture,
} from "./cloud-harness.js";

const PLATFORM_PASSWORD = "PlatformPass12";
const NEW_OWNER_PASSWORD = "NewOwnerPass12";

afterEach(() => {
  cleanupCloudTemps();
});

describe("platform operator and organization product definitions", () => {
  it("provisions only for the platform operator and keeps a new family inside one organization", async () => {
    const fixture = createCloudFixture();
    const first = await provisionControlledOrganization({
      cloudRoot: fixture.cloudRoot,
      displayName: "Firma Sintetica A",
      email: "owner-a@example.test",
      password: OWNER_PASSWORD,
      intent: "NEW_ORGANIZATION",
      confirmControlledProvision: true,
    });
    const second = await provisionControlledOrganization({
      cloudRoot: fixture.cloudRoot,
      displayName: "Firma Sintetica B",
      email: "owner-b@example.test",
      password: OWNER_PASSWORD,
      intent: "NEW_ORGANIZATION",
      confirmControlledProvision: true,
    });
    const operator = await fixture.controlPlane.createUser({
      email: "platform@example.test",
      password: PLATFORM_PASSWORD,
    });
    grantPlatformOperator(fixture.controlPlane.db, operator.userId);
    const member = await addUser(fixture, {
      email: "member-a@example.test",
      password: MEMBER_PASSWORD,
      organizationId: first.organization.organizationId,
      role: "member",
    });

    const unauthenticated = await fixture.app.request("/api/platform/organizations");
    expect(unauthenticated.status).toBe(401);

    const ownerLogin = await loginCloud(fixture.app, "owner-a@example.test", OWNER_PASSWORD);
    expect(ownerLogin.response.status).toBe(200);
    const ownerDenied = await fixture.app.request("/api/platform/organizations", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: ownerLogin.cookie ?? "" },
      body: JSON.stringify({
        displayName: "Alta firma",
        ownerEmail: "other@example.test",
        ownerPassword: NEW_OWNER_PASSWORD,
        confirm: true,
      }),
    });
    expect(ownerDenied.status).toBe(403);

    const memberLogin = await loginCloud(fixture.app, "member-a@example.test", MEMBER_PASSWORD);
    const memberDenied = await fixture.app.request("/api/platform/organizations", {
      headers: { cookie: memberLogin.cookie ?? "" },
    });
    expect(memberDenied.status).toBe(403);

    const platformLogin = await loginCloud(fixture.app, "platform@example.test", PLATFORM_PASSWORD);
    expect(platformLogin.response.status).toBe(200);
    expect(platformLogin.body.platformOperator).toBe(true);
    expect(platformLogin.body.organization).toBeNull();
    const platformCookie = platformLogin.cookie ?? "";
    const commercial = await fixture.app.request("/api/product-catalog", {
      headers: { cookie: platformCookie },
    });
    expect(commercial.status).toBe(403);
    const commercialBody = await commercial.json() as { error?: string };
    expect(commercialBody.error).toBe("platform_scope");

    const created = await fixture.app.request("/api/platform/organizations", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: platformCookie },
      body: JSON.stringify({
        displayName: "Firma Noua Sintetica",
        ownerEmail: "owner-new@example.test",
        ownerPassword: NEW_OWNER_PASSWORD,
        confirm: true,
      }),
    });
    expect(created.status).toBe(201);
    const repeated = await fixture.app.request("/api/platform/organizations", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: platformCookie },
      body: JSON.stringify({
        displayName: "Firma Noua Sintetica",
        ownerEmail: "owner-new@example.test",
        ownerPassword: NEW_OWNER_PASSWORD,
        confirm: true,
      }),
    });
    expect(repeated.status).toBe(200);
    const repeatedBody = await repeated.json() as { alreadyActive?: boolean; organization?: { organizationId?: string } };
    const createdBody = await created.json() as { organization?: { organizationId?: string } };
    expect(repeatedBody.alreadyActive).toBe(true);
    expect(repeatedBody.organization?.organizationId).toBe(createdBody.organization?.organizationId);

    const listed = await fixture.app.request("/api/platform/organizations", {
      headers: { cookie: platformCookie },
    });
    const listedBody = await listed.json() as { organizations: { displayName: string }[] };
    expect(listedBody.organizations.some((item) => item.displayName === "Firma Noua Sintetica")).toBe(true);
    expect(JSON.stringify(listedBody)).not.toContain("price");

    const events = await fixture.app.request("/api/platform/events", {
      headers: { cookie: platformCookie },
    });
    const eventsBody = await events.json() as { events: { result: string }[] };
    expect(eventsBody.events.some((event) => event.result === "provisioned")).toBe(true);

    const newOwner = await loginCloud(fixture.app, "owner-new@example.test", NEW_OWNER_PASSWORD);
    expect(newOwner.response.status).toBe(200);
    expect(newOwner.body.organization).toMatchObject({ role: "owner" });

    const membership = fixture.controlPlane.db.prepare(
      "SELECT membership_id FROM organization_memberships WHERE user_id = ? AND organization_id = ?",
    ).get(member.userId, first.organization.organizationId) as { membership_id: string };
    const escalated = await fixture.app.request(
      `/api/admin/access/memberships/${membership.membership_id}/role`,
      {
        method: "POST",
        headers: { "content-type": "application/json", cookie: ownerLogin.cookie ?? "" },
        body: JSON.stringify({ role: "platform_operator" }),
      },
    );
    expect(escalated.status).toBeGreaterThanOrEqual(400);
    const escalatedBody = await escalated.json() as { error?: string };
    expect(escalatedBody.error).toBe("invalid_role");
    expect(fixture.controlPlane.db.prepare("SELECT user_id FROM platform_operators WHERE user_id = ?").get(member.userId)).toBeUndefined();

    const ownerCookie = ownerLogin.cookie ?? "";
    const invalid = await fixture.app.request("/api/admin/product-definitions", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: ownerCookie },
      body: JSON.stringify({
        label: "Panou respins",
        componentTypeIds: ["FOREX_BACK"],
        fixedValues: { "back.materialFamily": "forex", "back.thicknessMm": 5 },
      }),
    });
    expect(invalid.status).toBe(201);
    const invalidBody = await invalid.json() as { definition: { definitionId: string } };
    const refused = await fixture.app.request(
      `/api/admin/product-definitions/${invalidBody.definition.definitionId}/publish`,
      { method: "POST", headers: { cookie: ownerCookie } },
    );
    expect(refused.status).toBe(422);

    const draft = await fixture.app.request("/api/admin/product-definitions", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: ownerCookie },
      body: JSON.stringify({
        label: "Panou plat Forex",
        componentTypeIds: ["FOREX_BACK"],
        fixedValues: { "back.materialFamily": "forex", "back.thicknessMm": 10 },
      }),
    });
    expect(draft.status).toBe(201);
    const draftBody = await draft.json() as { definition: { definitionId: string; code: string } };
    const published = await fixture.app.request(
      `/api/admin/product-definitions/${draftBody.definition.definitionId}/publish`,
      { method: "POST", headers: { cookie: ownerCookie } },
    );
    expect(published.status).toBe(200);
    const before = definitionDocument(fixture, first.organization.organizationId, draftBody.definition.definitionId);

    const evolved = await fixture.app.request("/api/admin/product-definitions", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: ownerCookie },
      body: JSON.stringify({
        label: "Panou plat Forex",
        code: draftBody.definition.code,
        componentTypeIds: ["FOREX_BACK"],
        fixedValues: { "back.materialFamily": "forex", "back.thicknessMm": 10 },
      }),
    });
    expect(evolved.status).toBe(201);
    const evolvedBody = await evolved.json() as { definition: { definitionId: string; version: number } };
    expect(evolvedBody.definition.version).toBe(2);
    const publishedNext = await fixture.app.request(
      `/api/admin/product-definitions/${evolvedBody.definition.definitionId}/publish`,
      { method: "POST", headers: { cookie: ownerCookie } },
    );
    expect(publishedNext.status).toBe(200);
    expect(definitionDocument(fixture, first.organization.organizationId, draftBody.definition.definitionId)).toBe(before);

    const catalogA = await fixture.app.request("/api/product-catalog", { headers: { cookie: ownerCookie } });
    const catalogABody = await catalogA.json() as { tree: unknown };
    expect(JSON.stringify(catalogABody)).toContain(draftBody.definition.code);
    const ownerB = await loginCloud(fixture.app, "owner-b@example.test", OWNER_PASSWORD);
    const catalogB = await fixture.app.request("/api/product-catalog", { headers: { cookie: ownerB.cookie ?? "" } });
    const catalogBBody = await catalogB.json() as { tree: unknown };
    expect(JSON.stringify(catalogBBody)).not.toContain(draftBody.definition.code);
    const hidden = await fixture.app.request(`/api/products/${draftBody.definition.code}`, {
      headers: { cookie: ownerB.cookie ?? "" },
    });
    expect(hidden.status).toBe(404);

    fixture.close();
    expect(second.organization.organizationId).not.toBe(first.organization.organizationId);
  });
});

function definitionDocument(fixture: CloudFixture, organizationId: string, definitionId: string): string {
  const plane = fixture.controlPlane.getPlaneByOrganization(organizationId);
  if (!plane) {
    throw new Error("plane missing");
  }
  const paths = derivePlanePaths(fixture.cloudRoot, plane.planeKey);
  const db = new Database(paths.sqlitePath, { readonly: true });
  try {
    const row = db.prepare(
      "SELECT document_json, status FROM organization_product_definitions WHERE definition_id = ?",
    ).get(definitionId) as { document_json: string; status: string };
    return createHash("sha256").update(row.document_json).digest("hex");
  } finally {
    db.close();
  }
}
