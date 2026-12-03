import { afterEach, describe, expect, it } from "vitest";
import { CANONICAL_PRODUCT_CODE, SYNTHETIC_DEMO_SELLER } from "@workos-final/domain";
import { createCloudBackup } from "../src/cloud/backup.js";
import { restoreCloudBackup } from "../src/cloud/restore.js";
import { resetCloudLoginAttemptGuard } from "../src/cloud/controlPlane.js";
import {
  OWNER_PASSWORD,
  addOrganization,
  addUser,
  cleanupCloudTemps,
  createCloudFixture,
  loginCloud,
  openCloudFixture,
  trackTempDir,
  type CloudFixture,
} from "./cloud-harness.js";
import { sessionCookieViaHttp } from "./operator-test-helpers.js";

type Json = Record<string, unknown>;

const values = {
  "root.inscription": "R04",
  "face.finish": "none",
  "face.confirmedAreaMm2": 250000,
  "volume.depthMm": "60",
  "volume.finish": "none",
  "volume.confirmedPerimeterMm": 12500,
};

afterEach(() => {
  resetCloudLoginAttemptGuard();
  cleanupCloudTemps();
});

async function bodyOf(response: Response): Promise<Json> {
  return (await response.json()) as Json;
}

async function send(
  fixture: CloudFixture,
  method: string,
  path: string,
  cookie: string,
  payload?: unknown,
): Promise<{ status: number; body: Json }> {
  const response = await fixture.app.request(path, {
    method,
    headers: {
      cookie,
      ...(payload === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  const body = await bodyOf(response);
  return { status: response.status, body };
}

function task(plan: Json, label: string, scope: string): Json {
  const tasks = ((plan.tasks as Json[] | undefined) ?? []);
  const found = tasks.find((item) => item.processLabel === label && item.scopeLabel === scope);
  if (!found) {
    throw new Error(`missing task ${label} / ${scope}`);
  }
  return found;
}

describe("R04 quote through restored production", () => {
  it("continues a partial production after a separate restore and keeps the other organization out", async () => {
    const fixture = createCloudFixture();
    const alphaOrg = await addOrganization(fixture, "Atelier Alpha comercial");
    const betaOrg = await addOrganization(fixture, "Atelier Beta comercial");
    await addUser(fixture, {
      email: "owner.alpha.chain@example.test",
      password: OWNER_PASSWORD,
      organizationId: alphaOrg.organization.organizationId,
      role: "owner",
    });
    await addUser(fixture, {
      email: "owner.beta.chain@example.test",
      password: OWNER_PASSWORD,
      organizationId: betaOrg.organization.organizationId,
      role: "owner",
    });
    const alpha = (await loginCloud(fixture.app, "owner.alpha.chain@example.test", OWNER_PASSWORD)).cookie ?? "";
    const beta = (await loginCloud(fixture.app, "owner.beta.chain@example.test", OWNER_PASSWORD)).cookie ?? "";
    const { legalName, brand, fiscalId, tradeRegister, address, locality, iban, bank } = SYNTHETIC_DEMO_SELLER;
    const seller = await send(fixture, "PATCH", "/api/seller", alpha, {
      legalName,
      brand,
      fiscalId,
      tradeRegister,
      address,
      locality,
      iban,
      bank,
    });
    expect(seller.status, JSON.stringify(seller.body)).toBe(200);

    const customer = await send(fixture, "POST", "/api/customers", alpha, { displayName: "Client comercial R04" });
    expect(customer.status, JSON.stringify(customer.body)).toBe(201);
    const customerId = String((customer.body.customer as Json).customerId);
    const request = await send(fixture, "POST", "/api/requests", alpha, {
      customerId,
      title: "Cerere comercială R04",
      description: "Lanț ofertă, producție parțială, restaurare.",
    });
    expect(request.status, JSON.stringify(request.body)).toBe(201);
    const requestId = String((request.body.request as Json).requestId);
    const marker = "R04-COMMERCIAL-FILE-ALPHA";
    const form = new FormData();
    form.set("file", new File([marker], "r04-comercial.txt", { type: "text/plain" }));
    const uploaded = await fixture.app.request(`/api/requests/${encodeURIComponent(requestId)}/attachments`, {
      method: "POST",
      headers: { cookie: alpha },
      body: form,
    });
    const uploadedBody = await bodyOf(uploaded);
    expect(uploaded.status, JSON.stringify(uploadedBody)).toBe(201);
    const attachmentId = String((uploadedBody.attachment as Json).attachmentId);
    const earlyDownload = `/api/requests/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(attachmentId)}/download`;
    const earlyForeign = await fixture.app.request(earlyDownload, { headers: { cookie: beta } });
    expect(earlyForeign.status).not.toBe(200);

    const preview = await send(fixture, "POST", `/api/products/${CANONICAL_PRODUCT_CODE}/preview`, alpha, { values });
    expect(preview.status, JSON.stringify(preview.body)).toBe(200);
    const frozen = await send(fixture, "POST", `/api/products/${CANONICAL_PRODUCT_CODE}/quote-snapshots`, alpha, {
      manualProductNetPrice: 400,
      values,
      reviewId: preview.body.reviewId,
      customerId,
      requestId,
    });
    expect(frozen.status, JSON.stringify(frozen.body)).toBe(200);
    const quote = frozen.body.quoteSnapshot as Json;
    const quoteId = String(quote.quoteSnapshotId);
    const quoteHash = String(quote.contentHash);
    const accepted = await send(
      fixture,
      "POST",
      `/api/products/${CANONICAL_PRODUCT_CODE}/quote-snapshots/${encodeURIComponent(quoteId)}/acceptance`,
      alpha,
    );
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);
    const ordered = await send(
      fixture,
      "POST",
      `/api/products/${CANONICAL_PRODUCT_CODE}/quote-snapshots/${encodeURIComponent(quoteId)}/order`,
      alpha,
    );
    expect(ordered.status, JSON.stringify(ordered.body)).toBe(200);
    const order = ordered.body.orderSnapshot as Json;
    const orderId = String(order.orderSnapshotId);
    const orderHash = String(order.contentHash);

    const zone = await send(fixture, "POST", "/api/workcenters", alpha, {
      label: "Zonă CNC",
      lifecycle: "ACTIVE",
      capabilityIds: ["CNC_ROUTING"],
    });
    expect(zone.status, JSON.stringify(zone.body)).toBe(201);
    const machine = await send(fixture, "POST", "/api/machines", alpha, {
      label: "Router CNC",
      workcenterId: (zone.body.workcenter as Json).id,
      lifecycle: "ACTIVE",
      capabilityIds: ["CNC_ROUTING"],
    });
    expect(machine.status, JSON.stringify(machine.body)).toBe(201);

    const released = await send(
      fixture,
      "POST",
      `/api/products/${CANONICAL_PRODUCT_CODE}/orders/${encodeURIComponent(orderId)}/production-release`,
      alpha,
    );
    expect(released.status, JSON.stringify(released.body)).toBe(200);
    const snapshotId = String((released.body.snapshot as Json).snapshotId);
    const createdPlan = await send(
      fixture,
      "POST",
      `/api/products/${CANONICAL_PRODUCT_CODE}/accepted-production-snapshots/${encodeURIComponent(snapshotId)}/execution-plan`,
      alpha,
    );
    expect(createdPlan.status, JSON.stringify(createdPlan.body)).toBe(200);
    const plan = createdPlan.body.executionPlan as Json;
    const planId = String((plan.plan as Json).planId);
    const back = task(plan, "Debitare foaie CNC", "Spate");
    const face = task(plan, "Debitare foaie CNC", "Față");
    const providerId = String(((back.eligibleProviders as Json[])[0] ?? {}).id ?? "");
    expect(providerId).not.toBe("");
    const assigned = await send(fixture, "POST", `/api/execution-tasks/${back.taskId}/provider`, alpha, {
      providerId,
    });
    expect(assigned.status, JSON.stringify(assigned.body)).toBe(200);
    const faceAssigned = await send(fixture, "POST", `/api/execution-tasks/${face.taskId}/provider`, alpha, {
      providerId,
    });
    expect(faceAssigned.status, JSON.stringify(faceAssigned.body)).toBe(200);

    const person = await send(fixture, "POST", "/api/people", alpha, { displayName: "Executor R04" });
    expect(person.status, JSON.stringify(person.body)).toBe(201);
    const personId = String((person.body.person as Json).personId);
    const skills = await send(fixture, "GET", "/api/people/skills", alpha);
    const cncSkill = ((skills.body.skills as Json[]) ?? []).find((item) => item.code === "SK_CNC_OPERATOR");
    expect(cncSkill).toBeTruthy();
    const skilled = await send(fixture, "POST", `/api/people/${encodeURIComponent(personId)}/skills`, alpha, {
      skillId: cncSkill?.skillId,
    });
    expect(skilled.status, JSON.stringify(skilled.body)).toBe(200);
    const operator = await sessionCookieViaHttp(fixture.app, personId, "246810", alpha);
    const both = `${alpha}; ${operator}`;
    const started = await send(fixture, "POST", `/api/execution-tasks/${back.taskId}/start`, both);
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    const completed = await send(fixture, "POST", `/api/execution-tasks/${back.taskId}/complete`, both, {
      completedQuantity: 4,
      note: "Producție parțială înainte de backup",
    });
    expect(completed.status, JSON.stringify(completed.body)).toBe(200);
    const done = task(completed.body.executionPlan as Json, "Debitare foaie CNC", "Spate");
    const pending = task(completed.body.executionPlan as Json, "Debitare foaie CNC", "Față");
    expect(done.status).toBe("COMPLETED");
    expect(pending.status).not.toBe("COMPLETED");

    const backup = await createCloudBackup({ cloudRoot: fixture.cloudRoot, backupRoot: trackTempDir() });
    const snapshotHashes = backup.manifest.artifacts.map((item) => `${item.kind}:${item.path}:${item.sha256}`);
    expect(snapshotHashes.filter((item) => item.startsWith("sqlite:")).length).toBeGreaterThan(1);
    expect(snapshotHashes.some((item) => item.includes("document:"))).toBe(true);
    fixture.close();

    const target = trackTempDir();
    const restoredResult = restoreCloudBackup({
      backupDir: backup.backupDir,
      targetRoot: target,
      sourceCloudRoot: fixture.cloudRoot,
    });
    expect(restoredResult.organizationCount).toBe(2);
    expect(restoredResult.planeCount).toBe(2);

    const restored = openCloudFixture(target);
    const alphaAgain = (await loginCloud(restored.app, "owner.alpha.chain@example.test", OWNER_PASSWORD)).cookie ?? "";
    const betaAgain = (await loginCloud(restored.app, "owner.beta.chain@example.test", OWNER_PASSWORD)).cookie ?? "";
    const download = `/api/requests/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(attachmentId)}/download`;
    const file = await restored.app.request(download, { headers: { cookie: alphaAgain } });
    expect(file.status).toBe(200);
    expect(await file.text()).toBe(marker);
    const foreignFile = await restored.app.request(download, { headers: { cookie: betaAgain } });
    expect(foreignFile.status).not.toBe(200);
    const foreignJob = await send(restored, "GET", `/api/jobs/${encodeURIComponent(orderId)}`, betaAgain);
    expect(foreignJob.status).not.toBe(200);

    const job = await send(restored, "GET", `/api/jobs/${encodeURIComponent(orderId)}`, alphaAgain);
    expect(job.status, JSON.stringify(job.body)).toBe(200);
    expect(String((job.body.order as Json).contentHash)).toBe(orderHash);
    const quoteAgain = await send(restored, "GET", `/api/quotes/${encodeURIComponent(quoteId)}`, alphaAgain);
    expect(quoteAgain.status, JSON.stringify(quoteAgain.body)).toBe(200);
    expect(String((quoteAgain.body.quoteSnapshot as Json).contentHash)).toBe(quoteHash);

    const planAgain = await send(restored, "GET", `/api/execution-plans/${encodeURIComponent(planId)}`, alphaAgain);
    expect(planAgain.status, JSON.stringify(planAgain.body)).toBe(200);
    const restoredPlan = planAgain.body.executionPlan as Json;
    expect(task(restoredPlan, "Debitare foaie CNC", "Spate").status).toBe("COMPLETED");
    expect(String((task(restoredPlan, "Debitare foaie CNC", "Spate").completion as Json).note)).toBe(
      "Producție parțială înainte de backup",
    );
    expect(task(restoredPlan, "Debitare foaie CNC", "Față").status).not.toBe("COMPLETED");

    const operatorAgain = await sessionCookieViaHttp(restored.app, personId, "246810", alphaAgain);
    const continued = await send(
      restored,
      "POST",
      `/api/execution-tasks/${face.taskId}/start`,
      `${alphaAgain}; ${operatorAgain}`,
    );
    expect(continued.status, JSON.stringify(continued.body)).toBe(200);
    const finished = await send(
      restored,
      "POST",
      `/api/execution-tasks/${face.taskId}/complete`,
      `${alphaAgain}; ${operatorAgain}`,
      { completedQuantity: 4, note: "Producție continuată după restaurare" },
    );
    expect(finished.status, JSON.stringify(finished.body)).toBe(200);
    expect(task(finished.body.executionPlan as Json, "Debitare foaie CNC", "Față").status).toBe("COMPLETED");
    expect(task(finished.body.executionPlan as Json, "Debitare foaie CNC", "Spate").status).toBe("COMPLETED");

    const source = openCloudFixture(fixture.cloudRoot);
    const sourceLogin = (await loginCloud(source.app, "owner.alpha.chain@example.test", OWNER_PASSWORD)).cookie ?? "";
    const sourcePlan = await send(source, "GET", `/api/execution-plans/${encodeURIComponent(planId)}`, sourceLogin);
    expect(task(sourcePlan.body.executionPlan as Json, "Debitare foaie CNC", "Față").status).not.toBe("COMPLETED");
    source.close();
    restored.close();
  });
});
