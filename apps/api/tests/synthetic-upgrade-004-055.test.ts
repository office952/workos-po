import { copyFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import {
  applyMigrationSql,
  applySelectedMigrations,
  listOperationalMigrationFiles,
} from "../src/persistence/sqlite.js";
import { listControlPlaneMigrationFiles } from "../src/persistence/controlPlaneSqlite.js";
import { fileURLToPath } from "node:url";

const controlDir = fileURLToPath(new URL("../src/persistence/control-plane-migrations/", import.meta.url));

function applyControlFiles(db: Database.Database, files: readonly string[]): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);
  const applied = new Set(
    db.prepare("SELECT id FROM schema_migrations").all().map((row) => (row as { id: string }).id),
  );
  for (const file of files) {
    if (applied.has(file)) continue;
    db.exec(readFileSync(join(controlDir, file), "utf8"));
    db.prepare("INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)").run(file, "2026-12-01T00:00:00.000Z");
  }
}

describe("synthetic upgrade from the R01 schema", () => {
  it("applies control-plane 004 and operational 055 without rewriting earlier rows", () => {
    const dir = mkdtempSync(join(tmpdir(), "workos-r02-upgrade-"));
    const operationalPath = join(dir, "operational.sqlite");
    const controlPath = join(dir, "control.sqlite");

    const operational = new Database(operationalPath);
    const throughR01 = listOperationalMigrationFiles().filter((file) => file !== "055_organization_product_definitions.sql");
    applySelectedMigrations(operational, throughR01);
    operational.prepare(
      `INSERT INTO product_system_display_metadata
        (entity_kind, entity_id, display_label, revision, updated_at)
       VALUES ('PRODUCT_FAMILY', 'historical-family', 'Familie păstrată', 1, '2026-11-01T00:00:00.000Z')`,
    ).run();
    operational.close();

    const restarted = new Database(operationalPath);
    applySelectedMigrations(restarted, listOperationalMigrationFiles());
    const historical = restarted.prepare(
      `SELECT display_label, revision FROM product_system_display_metadata
       WHERE entity_kind = 'PRODUCT_FAMILY' AND entity_id = 'historical-family'`,
    ).get() as { display_label: string; revision: number };
    expect(historical).toEqual({ display_label: "Familie păstrată", revision: 1 });
    expect(
      restarted.prepare("SELECT id FROM schema_migrations WHERE id = ?").get("055_organization_product_definitions.sql"),
    ).toBeTruthy();
    const backup = join(dir, "operational.backup.sqlite");
    restarted.close();
    copyFileSync(operationalPath, backup);

    const failing = new Database(operationalPath);
    expect(() => applyMigrationSql(failing, "056_broken.sql", "SELECT * FROM missing_upgrade_table;")).toThrow();
    expect(failing.prepare("SELECT id FROM schema_migrations WHERE id = ?").get("056_broken.sql")).toBeUndefined();
    expect(
      failing.prepare(
        `SELECT display_label FROM product_system_display_metadata WHERE entity_id = 'historical-family'`,
      ).get(),
    ).toEqual({ display_label: "Familie păstrată" });
    failing.close();
    copyFileSync(backup, operationalPath);
    const recovered = new Database(operationalPath);
    expect(
      recovered.prepare("SELECT display_label FROM product_system_display_metadata WHERE entity_id = 'historical-family'").get(),
    ).toEqual({ display_label: "Familie păstrată" });
    expect(
      recovered.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'organization_product_definitions'").get(),
    ).toBeTruthy();
    recovered.close();

    const control = new Database(controlPath);
    const beforePlatform = listControlPlaneMigrationFiles().filter((file) => file !== "004_platform_operators.sql");
    applyControlFiles(control, beforePlatform);
    control.prepare(
      `INSERT INTO organizations (organization_id, slug, display_name, status, created_at, updated_at)
       VALUES ('org-historical', 'istoric', 'Organizație istorică', 'ACTIVE', '2026-11-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z')`,
    ).run();
    control.prepare(
      `INSERT INTO users (user_id, email, password_hash, password_salt, kdf, status, created_at, updated_at)
       VALUES ('user-historical', 'istoric@example.test', x'00', x'01', 'scrypt', 'ACTIVE', '2026-11-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z')`,
    ).run();
    applyControlFiles(control, listControlPlaneMigrationFiles());
    control.close();
    const controlRestarted = new Database(controlPath);
    expect(
      controlRestarted.prepare("SELECT display_name FROM organizations WHERE organization_id = 'org-historical'").get(),
    ).toEqual({ display_name: "Organizație istorică" });
    expect(
      controlRestarted.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'platform_operators'").get(),
    ).toBeTruthy();
    expect(
      controlRestarted.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'user_second_factors'").get(),
    ).toBeTruthy();
    expect(
      controlRestarted.prepare("SELECT email FROM users WHERE user_id = 'user-historical'").get(),
    ).toEqual({ email: "istoric@example.test" });
    expect(
      controlRestarted.prepare("SELECT COUNT(*) AS count FROM user_second_factors WHERE user_id = 'user-historical'").get(),
    ).toEqual({ count: 0 });
    controlRestarted.close();
  });
});
