-- Organization product definitions. Additive. Canonical templates stay in code.
-- A published row is not rewritten. A later version inserts a new row and marks the previous one SUPERSEDED.

CREATE TABLE organization_product_definitions (
  definition_id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED', 'SUPERSEDED')),
  label TEXT NOT NULL,
  document_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  published_at TEXT,
  UNIQUE (organization_id, code, version)
);

CREATE UNIQUE INDEX idx_organization_product_one_published
  ON organization_product_definitions (organization_id, code)
  WHERE status = 'PUBLISHED';

CREATE INDEX idx_organization_product_definitions_org
  ON organization_product_definitions (organization_id, status, code);
