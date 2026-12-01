import { BACK_AREA_FIELD, BACK_COMPONENT_ID } from "./back.js";
import {
  compileDefinition,
} from "./compiler.js";
import { evaluateProductComponents } from "./componentEvaluation.js";
import {
  COMPONENT_TYPE_IDS,
  componentTypes,
  type ComponentTypeDefinition,
} from "./componentTypes.js";
import type { ComponentTypeId } from "./types.js";
import type {
  DraftValues,
  FormField,
  FormSchema,
  ProductComponent,
  ProductTemplate,
} from "./types.js";

export const ORGANIZATION_PRODUCT_DEFINITION_LIMIT =
  "O definiție nouă se compune numai din tipurile de componente pe care motorul le interpretează deja. Nu se adaugă un tip nou, o tehnologie nouă sau o formulă nouă din acest flux.";

const COMPONENT_ID: Record<ComponentTypeId, string> = {
  PLEXIGLAS_FACE: "FACE",
  ALUMINIUM_VOLUME: "VOLUME",
  FOREX_BACK: BACK_COMPONENT_ID,
  LIGHTING_FRONT_LED: "LIGHTING",
  ACM_CASSETTE_BODY: "ACM_BODY",
  STEEL_INTERNAL_FRAME: "STEEL_FRAME",
};

const FACE_AREA_FIELD = "face.confirmedAreaMm2";

export type OrganizationProductDefinitionInput = {
  code: string;
  version: string;
  label: string;
  componentTypeIds: readonly string[];
  fixedValues: DraftValues;
};

export type OrganizationProductEdition = {
  template: ProductTemplate;
  formSchema: FormSchema;
};

export type OrganizationProductDefinitionIssue = {
  code: string;
  message: string;
};

export type OrganizationProductConstruct = {
  typeId: ComponentTypeId;
  label: string;
  description: string;
  fixedAttributes: readonly { id: string; label: string; kind: string }[];
};

export function organizationProductConstructs(): OrganizationProductConstruct[] {
  return componentTypes.map((type) => ({
    typeId: type.id,
    label: type.label,
    description: type.description,
    fixedAttributes: type.attributes
      .filter((attribute) => attribute.ownership === "FIXED_BY_PRODUCT")
      .map((attribute) => ({
        id: attribute.id,
        label: attribute.label,
        kind: attribute.kind,
      })),
  }));
}

export function buildOrganizationProductEdition(
  input: OrganizationProductDefinitionInput,
): { ok: true; edition: OrganizationProductEdition } | { ok: false; issues: OrganizationProductDefinitionIssue[] } {
  const issues = validateShape(input);
  if (issues.length > 0) {
    return { ok: false, issues };
  }
  const typeIds = input.componentTypeIds as ComponentTypeId[];
  const selected = typeIds.map((typeId) => componentTypes.find((type) => type.id === typeId)!);
  const hasFace = typeIds.includes("PLEXIGLAS_FACE");
  const hasBack = typeIds.includes("FOREX_BACK");
  const components: ProductComponent[] = selected.map((type) => ({
    id: COMPONENT_ID[type.id],
    label: type.label,
    required: true,
    typeId: type.id,
    ...(type.id === "FOREX_BACK"
      ? {
          inputMapping: {
            confirmedAreaMm2FromComponentId: hasFace ? "FACE" : BACK_COMPONENT_ID,
          },
        }
      : {}),
  }));
  const template: ProductTemplate = {
    code: input.code,
    version: input.version,
    familyId: `org-family:${input.code}`,
    categoryId: `org-category:${input.code}`,
    label: input.label.trim(),
    description: "Definiție de produs a organizației, interpretată de același compilator ca definițiile canonice.",
    identityFacts: identityFacts(selected, input.fixedValues),
    fixedValues: fixedValuesFor(selected, input.fixedValues),
    components,
    formSchemaId: `${input.code}-form-v${input.version}`,
    status: "PILOT",
  };
  const fields: FormField[] = [
    {
      id: "root.inscription",
      componentId: "ROOT",
      label: "Denumire pe comandă",
      type: "text",
      required: true,
      visibleWhen: { kind: "always" },
    },
  ];
  if (hasFace) {
    fields.push(areaField(FACE_AREA_FIELD, "FACE", "Suprafață confirmată (mm²)"));
  }
  if (hasBack && !hasFace) {
    fields.push(areaField(BACK_AREA_FIELD, BACK_COMPONENT_ID, "Suprafață confirmată (mm²)"));
  }
  const formSchema: FormSchema = {
    id: template.formSchemaId,
    templateCode: template.code,
    sections: [
      {
        id: "order",
        title: "Comandă",
        componentId: "ROOT",
        fields,
      },
    ],
  };
  return { ok: true, edition: { template, formSchema } };
}

export function assessOrganizationProductEdition(
  edition: OrganizationProductEdition,
): { ok: true } | { ok: false; issues: OrganizationProductDefinitionIssue[] } {
  const draft = sampleDraft(edition.formSchema);
  const definition = compileDefinition(edition.template, edition.formSchema, {
    templateCode: edition.template.code,
    values: draft,
  });
  if (definition.readiness !== "ready") {
    return {
      ok: false,
      issues: definition.missing.map((item) => ({
        code: "not_ready",
        message: item.label,
      })),
    };
  }
  const evaluations = evaluateProductComponents({
    template: edition.template,
    selectedComponentIds: definition.selectedComponentIds,
    values: definition.values,
    measurements: definition.measurements,
  });
  const blocked = evaluations.filter(
    (item) => item.result.status !== "CALCULATED" || item.result.unavailable.length > 0,
  );
  if (blocked.length > 0) {
    return {
      ok: false,
      issues: blocked.map((item) => ({
        code: "component_not_calculated",
        message: item.result.unavailable[0] ?? `${item.component.label}: ${item.result.status}`,
      })),
    };
  }
  return { ok: true };
}

function validateShape(input: OrganizationProductDefinitionInput): OrganizationProductDefinitionIssue[] {
  const issues: OrganizationProductDefinitionIssue[] = [];
  if (!input.label.trim() || input.label.trim().length > 120) {
    issues.push({ code: "label", message: "Denumirea produsului este obligatorie și are cel mult 120 de caractere." });
  }
  if (!/^org-[a-z0-9-]{8,40}$/.test(input.code)) {
    issues.push({ code: "code", message: "Codul definiției nu este valid." });
  }
  if (!/^[1-9][0-9]*$/.test(input.version)) {
    issues.push({ code: "version", message: "Versiunea nu este validă." });
  }
  if (input.componentTypeIds.length === 0) {
    issues.push({ code: "components", message: "Alege cel puțin o componentă pe care motorul o cunoaște." });
  }
  const seen = new Set<string>();
  for (const typeId of input.componentTypeIds) {
    if (!(COMPONENT_TYPE_IDS as readonly string[]).includes(typeId)) {
      issues.push({ code: "unknown_component", message: "Componenta aleasă nu este interpretată de motor." });
      continue;
    }
    if (seen.has(typeId)) {
      issues.push({ code: "duplicate_component", message: "Aceeași componentă este aleasă de două ori." });
    }
    seen.add(typeId);
  }
  if (issues.length > 0) {
    return issues;
  }
  const selected = input.componentTypeIds.map(
    (typeId) => componentTypes.find((type) => type.id === typeId)!,
  );
  for (const type of selected) {
    for (const attribute of type.attributes) {
      if (attribute.ownership !== "FIXED_BY_PRODUCT") {
        continue;
      }
      const value = input.fixedValues[attribute.id];
      if (attribute.kind === "thickness") {
        if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
          issues.push({
            code: "fixed_value",
            message: `${attribute.label} trebuie să fie un număr mai mare decât zero.`,
          });
        }
      } else if (typeof value !== "string" || value.trim().length === 0) {
        issues.push({
          code: "fixed_value",
          message: `${attribute.label} este obligatoriu pentru această componentă.`,
        });
      }
    }
  }
  return issues;
}

function fixedValuesFor(
  selected: readonly ComponentTypeDefinition[],
  provided: DraftValues,
): DraftValues {
  const values: DraftValues = {};
  for (const type of selected) {
    for (const attribute of type.attributes) {
      if (attribute.ownership === "FIXED_BY_PRODUCT") {
        values[attribute.id] = provided[attribute.id] ?? null;
      }
    }
  }
  return values;
}

function identityFacts(
  selected: readonly ComponentTypeDefinition[],
  provided: DraftValues,
): ProductTemplate["identityFacts"] {
  return selected.flatMap((type) =>
    type.attributes
      .filter((attribute) => attribute.ownership === "FIXED_BY_PRODUCT")
      .map((attribute) => ({
        id: attribute.id,
        componentId: COMPONENT_ID[type.id],
        label: attribute.label,
        value: String(provided[attribute.id] ?? ""),
      })),
  );
}

function areaField(id: string, componentId: string, label: string): FormField {
  return {
    id,
    componentId,
    label,
    type: "number",
    required: true,
    min: 1,
    visibleWhen: { kind: "always" },
    hint: "Valoare confirmată de operator. Motorul o folosește la calculul suprafeței.",
  };
}

function sampleDraft(schema: FormSchema): DraftValues {
  const values: DraftValues = {};
  for (const section of schema.sections) {
    for (const field of section.fields) {
      switch (field.type) {
        case "text":
          values[field.id] = "Panou sintetic";
          break;
        case "number":
          values[field.id] = field.min ?? 1;
          break;
        case "boolean":
          values[field.id] = false;
          break;
        case "select":
          values[field.id] = field.options?.[0]?.value ?? "";
          break;
        default: {
          const exhaustive: never = field.type;
          values[field.id] = exhaustive;
        }
      }
    }
  }
  return values;
}
