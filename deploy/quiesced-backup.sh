#!/bin/sh
# Quiesced backup. If this script stops the service, it starts it again even when the copy or the hash check fails.
set -eu
umask 0077

: "${WORKOS_CLOUD_ROOT:?}"
: "${WORKOS_BACKUP_ROOT:?}"
APP_ROOT="${WORKOS_APP_ROOT:-/opt/workos}"
UNIT="${WORKOS_SERVICE_UNIT:-workos-api}"
PNPM="${WORKOS_PNPM:-pnpm}"

node --input-type=module -e '
import { resolve, sep } from "node:path";
const cloud = resolve(process.env.WORKOS_CLOUD_ROOT ?? "");
const backup = resolve(process.env.WORKOS_BACKUP_ROOT ?? "");
const nested = (parent, child) => child === parent || child.startsWith(parent + sep);
if (nested(cloud, backup) || nested(backup, cloud)) {
  process.stderr.write("backup_root_not_separate\n");
  process.exit(1);
}
'

systemctl stop "$UNIT"
stopped=1

set +e
(
  cd "$APP_ROOT" || exit 1
  output="$("$PNPM" --filter @workos-final/api cloud:backup)" || exit 1
  BACKUP_DIR="$(WORKOS_BACKUP_OUTPUT="$output" node --input-type=module -e '
import { existsSync } from "node:fs";
import { join } from "node:path";
const lines = (process.env.WORKOS_BACKUP_OUTPUT ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
let found = "";
for (const line of lines) {
  if (existsSync(join(line, "manifest.json"))) found = line;
}
if (!found) {
  process.stderr.write("backup_manifest_missing\n");
  process.exit(1);
}
process.stdout.write(found);
')" || exit 1
  WORKOS_BACKUP_DIR="$BACKUP_DIR" node --input-type=module -e '
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.env.WORKOS_BACKUP_DIR ?? "";
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
if (manifest.version !== "workos-cloud-backup-v1" || !Array.isArray(manifest.artifacts)) {
  process.stderr.write("backup_manifest_invalid\n");
  process.exit(2);
}
for (const artifact of manifest.artifacts) {
  if (!artifact || typeof artifact.path !== "string" || typeof artifact.sha256 !== "string") {
    process.stderr.write("backup_manifest_invalid\n");
    process.exit(2);
  }
  if (artifact.path.length === 0 || artifact.path.includes("..") || artifact.path.startsWith("/") || artifact.path.includes("\\")) {
    process.stderr.write("backup_artifact_path_refused\n");
    process.exit(2);
  }
  const bytes = readFileSync(join(dir, artifact.path));
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== artifact.sha256) {
    process.stderr.write("backup_hash_mismatch\n");
    process.exit(3);
  }
}
'
)
rc=$?
set -e

restart_rc=0
if [ "$stopped" -eq 1 ]; then
  systemctl start "$UNIT" || restart_rc=$?
fi
if [ "$rc" -ne 0 ]; then
  exit "$rc"
fi
if [ "$restart_rc" -ne 0 ]; then
  echo "service_restart_failed" >&2
  exit "$restart_rc"
fi
echo "backup_validated"
