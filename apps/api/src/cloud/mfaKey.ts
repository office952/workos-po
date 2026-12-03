import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const MFA_DATA_KEY_FILE = "mfa-data.key";
const KEY_BYTES = 32;

export class MfaKeyError extends Error {
  readonly code = "mfa_key_unavailable" as const;

  constructor() {
    super("mfa_key_unavailable");
    this.name = "MfaKeyError";
  }
}

export function mfaDataKeyPath(cloudRoot: string): string {
  return join(cloudRoot, "control", MFA_DATA_KEY_FILE);
}

/**
 * The data key encrypts TOTP secrets at rest. Production does not invent a key:
 * it uses WORKOS_MFA_DATA_KEY or a key file already stored in the Cloud root.
 * Development and test may create that file inside the synthetic root.
 * The key is not logged.
 */
export function loadMfaDataKey(cloudRoot: string, env: NodeJS.ProcessEnv = process.env): Buffer {
  const configured = env.WORKOS_MFA_DATA_KEY?.trim();
  if (configured) {
    const key = Buffer.from(configured, "base64");
    if (key.length !== KEY_BYTES) {
      throw new MfaKeyError();
    }
    return key;
  }
  const path = mfaDataKeyPath(cloudRoot);
  if (existsSync(path)) {
    const key = readFileSync(path);
    if (key.length !== KEY_BYTES) {
      throw new MfaKeyError();
    }
    return key;
  }
  if (env.NODE_ENV === "production") {
    throw new MfaKeyError();
  }
  const created = randomBytes(KEY_BYTES);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, created, { flag: "wx", mode: 0o600 });
  chmodSync(path, 0o600);
  return created;
}
