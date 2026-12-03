import { organizationProductConstructs, type DraftValues } from "@workos-final/domain";
import type { Hono } from "hono";
import { getProductSystem, type ApiEnv, can } from "../cloud/context.js";
import { requireCapability } from "../cloud/middleware.js";

export function registerOrganizationProductDefinitionRoutes(app: Hono<ApiEnv>): void {
  app.get("/api/admin/product-definitions", (c) => {
    const runtime = getProductSystem(c);
    return c.json({
      canEdit: can(c, "org.settings.manage"),
      limit: organizationProductConstructs().length > 0,
      constructs: organizationProductConstructs(),
      guidance:
        "O definiție nouă se compune numai din tipurile de componente pe care motorul le interpretează deja.",
      definitions: runtime.listOrganizationProductDefinitions().map(presentDefinition),
    });
  });

  app.post("/api/admin/product-definitions", requireCapability("org.settings.manage"), async (c) => {
    const runtime = getProductSystem(c);
    const body = (await c.req.json().catch(() => null)) as {
      label?: unknown;
      componentTypeIds?: unknown;
      fixedValues?: unknown;
      code?: unknown;
    } | null;
    const label = typeof body?.label === "string" ? body.label : "";
    const componentTypeIds = Array.isArray(body?.componentTypeIds)
      ? body.componentTypeIds.filter((item): item is string => typeof item === "string")
      : [];
    const fixedValues = readFixedValues(body?.fixedValues);
    if (!fixedValues) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const code = typeof body?.code === "string" && body.code.trim() ? body.code.trim() : undefined;
    const saved = runtime.createOrganizationProductDefinition({
      label,
      componentTypeIds,
      fixedValues,
      code,
    });
    if (!saved.ok) {
      return c.json({ error: "invalid_definition", issues: saved.issues }, 400);
    }
    return c.json({ definition: presentDefinition(saved.definition) }, 201);
  });

  app.post(
    "/api/admin/product-definitions/:definitionId/publish",
    requireCapability("org.settings.manage"),
    (c) => {
      const runtime = getProductSystem(c);
      const result = runtime.publishOrganizationProductDefinition(c.req.param("definitionId"));
      if (!result.ok) {
        return c.json({ error: "publish_refused", issues: result.issues }, result.status);
      }
      return c.json({ definition: presentDefinition(result.definition) });
    },
  );
}

function presentDefinition(definition: {
  definitionId: string;
  code: string;
  version: number;
  status: string;
  label: string;
  edition: { template: { description: string; fixedValues: Readonly<Record<string, string | number | boolean | null>>; components: readonly { typeId: string; label: string }[] }; formSchema: { sections: readonly { fields: readonly { id: string; label: string; type: string; required: boolean }[] }[] } };
  createdAt: string;
  publishedAt: string | null;
}) {
  return {
    definitionId: definition.definitionId,
    code: definition.code,
    version: definition.version,
    status: definition.status,
    label: definition.label,
    description: definition.edition.template.description,
    components: definition.edition.template.components.map((component) => ({
      typeId: component.typeId,
      label: component.label,
    })),
    orderFields: definition.edition.formSchema.sections.flatMap((section) =>
      section.fields.map((field) => ({
        id: field.id,
        label: field.label,
        type: field.type,
        required: field.required,
      })),
    ),
    fixedValues: Object.entries(definition.edition.template.fixedValues).flatMap(([id, value]) =>
      typeof value === "string" || typeof value === "number" ? [{ id, value }] : [],
    ),
    createdAt: definition.createdAt,
    publishedAt: definition.publishedAt,
  };
}

function readFixedValues(value: unknown): DraftValues | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const values: DraftValues = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string" || typeof item === "number" || typeof item === "boolean" || item === null) {
      values[key] = item;
    } else {
      return null;
    }
  }
  return values;
}
