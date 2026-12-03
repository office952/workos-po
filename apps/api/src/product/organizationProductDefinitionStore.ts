import { randomUUID } from "node:crypto";
import {
  assessOrganizationProductEdition,
  buildOrganizationProductEdition,
  type DraftValues,
  type OrganizationProductDefinitionIssue,
  type OrganizationProductEdition,
} from "@workos-final/domain";
import type { SqliteDatabase } from "../persistence/sqlite.js";

export type StoredOrganizationProductDefinition = {
  definitionId: string;
  organizationId: string;
  code: string;
  version: number;
  status: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
  label: string;
  edition: OrganizationProductEdition;
  createdAt: string;
  publishedAt: string | null;
};

type Row = {
  definition_id: string;
  organization_id: string;
  code: string;
  version: number;
  status: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
  label: string;
  document_json: string;
  created_at: string;
  published_at: string | null;
};

export function listOrganizationProductDefinitions(
  db: SqliteDatabase,
  organizationId: string,
): StoredOrganizationProductDefinition[] {
  return (
    db
      .prepare(
        `SELECT definition_id, organization_id, code, version, status, label, document_json, created_at, published_at
         FROM organization_product_definitions
         WHERE organization_id = ?
         ORDER BY code, version`,
      )
      .all(organizationId) as Row[]
  ).flatMap((row) => {
    const stored = mapRow(row);
    return stored ? [stored] : [];
  });
}

export function listPublishedOrganizationProductEditions(
  db: SqliteDatabase,
  organizationId: string,
): OrganizationProductEdition[] {
  return listOrganizationProductDefinitions(db, organizationId)
    .filter((item) => item.status === "PUBLISHED")
    .map((item) => item.edition);
}

export function createOrganizationProductDefinition(
  db: SqliteDatabase,
  input: {
    organizationId: string;
    label: string;
    componentTypeIds: readonly string[];
    fixedValues: DraftValues;
    code?: string;
  },
):
  | { ok: true; definition: StoredOrganizationProductDefinition }
  | { ok: false; issues: OrganizationProductDefinitionIssue[] } {
  const code = input.code ?? `org-${randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const version = nextVersion(db, input.organizationId, code);
  const built = buildOrganizationProductEdition({
    code,
    version: String(version),
    label: input.label,
    componentTypeIds: input.componentTypeIds,
    fixedValues: input.fixedValues,
  });
  if (!built.ok) {
    return built;
  }
  const now = new Date().toISOString();
  const definitionId = `pdef:${randomUUID()}`;
  db.prepare(
    `INSERT INTO organization_product_definitions
     (definition_id, organization_id, code, version, status, label, document_json, created_at, published_at)
     VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?, NULL)`,
  ).run(
    definitionId,
    input.organizationId,
    code,
    version,
    built.edition.template.label,
    JSON.stringify(built.edition),
    now,
  );
  const stored = readOrganizationProductDefinition(db, input.organizationId, definitionId);
  if (!stored) {
    return { ok: false, issues: [{ code: "persist", message: "Definiția nu a putut fi citită după salvare." }] };
  }
  return { ok: true, definition: stored };
}

export function publishOrganizationProductDefinition(
  db: SqliteDatabase,
  organizationId: string,
  definitionId: string,
):
  | { ok: true; definition: StoredOrganizationProductDefinition }
  | { ok: false; status: 404 | 409 | 422; issues: OrganizationProductDefinitionIssue[] } {
  const current = readOrganizationProductDefinition(db, organizationId, definitionId);
  if (!current) {
    return { ok: false, status: 404, issues: [{ code: "missing", message: "Definiția nu există." }] };
  }
  if (current.status !== "DRAFT") {
    return {
      ok: false,
      status: 409,
      issues: [{ code: "not_draft", message: "Numai o definiție în lucru poate fi publicată." }],
    };
  }
  const assessed = assessOrganizationProductEdition(current.edition);
  if (!assessed.ok) {
    return { ok: false, status: 422, issues: assessed.issues };
  }
  const now = new Date().toISOString();
  db.transaction(() => {
    db.prepare(
      `UPDATE organization_product_definitions
       SET status = 'SUPERSEDED'
       WHERE organization_id = ? AND code = ? AND status = 'PUBLISHED'`,
    ).run(organizationId, current.code);
    db.prepare(
      `UPDATE organization_product_definitions
       SET status = 'PUBLISHED', published_at = ?
       WHERE definition_id = ? AND organization_id = ? AND status = 'DRAFT'`,
    ).run(now, definitionId, organizationId);
  })();
  const stored = readOrganizationProductDefinition(db, organizationId, definitionId);
  if (!stored || stored.status !== "PUBLISHED") {
    return { ok: false, status: 409, issues: [{ code: "publish", message: "Publicarea nu a fost confirmată." }] };
  }
  return { ok: true, definition: stored };
}

function nextVersion(db: SqliteDatabase, organizationId: string, code: string): number {
  const row = db
    .prepare(
      `SELECT MAX(version) AS version
       FROM organization_product_definitions
       WHERE organization_id = ? AND code = ?`,
    )
    .get(organizationId, code) as { version: number | null };
  return (row.version ?? 0) + 1;
}

function readOrganizationProductDefinition(
  db: SqliteDatabase,
  organizationId: string,
  definitionId: string,
): StoredOrganizationProductDefinition | null {
  const row = db
    .prepare(
      `SELECT definition_id, organization_id, code, version, status, label, document_json, created_at, published_at
       FROM organization_product_definitions
       WHERE organization_id = ? AND definition_id = ?`,
    )
    .get(organizationId, definitionId) as Row | undefined;
  return row ? mapRow(row) : null;
}

function mapRow(row: Row): StoredOrganizationProductDefinition | null {
  const edition = parseEdition(row.document_json);
  if (!edition) {
    return null;
  }
  return {
    definitionId: row.definition_id,
    organizationId: row.organization_id,
    code: row.code,
    version: row.version,
    status: row.status,
    label: row.label,
    edition,
    createdAt: row.created_at,
    publishedAt: row.published_at,
  };
}

function parseEdition(json: string): OrganizationProductEdition | null {
  try {
    const parsed = JSON.parse(json) as {
      template?: { code?: unknown; components?: unknown };
      formSchema?: { sections?: unknown };
    };
    if (!parsed.template || typeof parsed.template.code !== "string" || !Array.isArray(parsed.template.components)) {
      return null;
    }
    if (!parsed.formSchema || !Array.isArray(parsed.formSchema.sections)) {
      return null;
    }
    return parsed as OrganizationProductEdition;
  } catch {
    return null;
  }
}
