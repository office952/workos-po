import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { hashRawSessionToken, createSessionToken } from "../operator/crypto.js";
import type { SqliteDatabase } from "../persistence/sqlite.js";
import { appendAccessEvent } from "./accessLifecycle.js";
import { normalizeEmail, type ControlPlane } from "./controlPlane.js";
import { isPlatformOperator } from "./platformOperator.js";
import { loadMfaDataKey, MfaKeyError } from "./mfaKey.js";
import { accessRateLimited } from "./accessLifecycle.js";

export const MFA_CAPABILITY = "optional" as const;
export const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
export const MFA_ATTEMPT_LIMIT = 5;
export const MFA_PERIOD_SEC = 30;
const RECOVERY_CODE_COUNT = 8;
const GCM_TAG_BYTES = 16;

type FactorRow = {
  factor_id: string;
  secret_ciphertext: Buffer;
  secret_nonce: Buffer;
  last_accepted_step: number | null;
};

type ChallengeRow = {
  challenge_id: string;
  user_id: string;
  organization_id: string | null;
  expires_at: string;
  consumed_at: string | null;
  attempts: number;
};

export type MfaFailure =
  | "invalid_credentials"
  | "mfa_key_unavailable"
  | "mfa_not_pending"
  | "mfa_invalid_code"
  | "mfa_code_reused"
  | "mfa_challenge_invalid"
  | "mfa_rate_limited"
  | "not_platform_operator"
  | "platform_factor_protected"
  | "platform_factor_reset_inactive"
  | "user_not_found";

export class MfaFlowError extends Error {
  readonly code: MfaFailure;
  readonly status: number;

  constructor(code: MfaFailure, status: number) {
    super(code);
    this.name = "MfaFlowError";
    this.code = code;
    this.status = status;
  }
}

export function confirmedSecondFactor(db: SqliteDatabase, userId: string): { factorId: string } | null {
  const row = db
    .prepare(
      `SELECT factor_id FROM user_second_factors
       WHERE user_id = ? AND confirmed_at IS NOT NULL AND revoked_at IS NULL`,
    )
    .get(userId) as { factor_id: string } | undefined;
  return row ? { factorId: row.factor_id } : null;
}

export function secondFactorPresentation(db: SqliteDatabase, userId: string): {
  capability: typeof MFA_CAPABILITY;
  confirmed: boolean;
} {
  return { capability: MFA_CAPABILITY, confirmed: confirmedSecondFactor(db, userId) !== null };
}

export async function beginSecondFactorEnrollment(
  controlPlane: ControlPlane,
  input: { userId: string; email: string; currentPassword: string; env?: NodeJS.ProcessEnv },
): Promise<{ otpauthUri: string; secret: string }> {
  const verified = await controlPlane.verifyLogin(input.email, input.currentPassword);
  if (!verified.ok || verified.user.userId !== input.userId) {
    throw new MfaFlowError("invalid_credentials", 401);
  }
  if (accessRateLimited(`mfa-enroll:${input.userId}`, 5, 15 * 60 * 1000, controlPlane.db)) {
    throw new MfaFlowError("mfa_rate_limited", 429);
  }
  const key = readKey(controlPlane.cloudRoot, input.env);
  const secret = new Secret({ size: 20 });
  const totp = totpFor(input.email, secret);
  const sealed = sealSecret(secret.base32, key);
  const now = new Date().toISOString();
  controlPlane.runImmediateTransaction(() => {
    controlPlane.db
      .prepare(`DELETE FROM user_second_factors WHERE user_id = ? AND confirmed_at IS NULL`)
      .run(input.userId);
    controlPlane.db
      .prepare(
        `INSERT INTO user_second_factors
         (factor_id, user_id, method, secret_ciphertext, secret_nonce, confirmed_at, revoked_at, last_accepted_step, created_at)
         VALUES (?, ?, 'totp', ?, ?, NULL, NULL, NULL, ?)`,
      )
      .run(`sf:${randomBytes(16).toString("hex")}`, input.userId, sealed.ciphertext, sealed.nonce, now);
    appendAccessEvent(controlPlane.db, {
      organizationId: null,
      actorUserId: input.userId,
      subjectUserId: input.userId,
      action: "second_factor.enrollment_started",
    });
  });
  return { otpauthUri: totp.toString(), secret: secret.base32 };
}

export function confirmSecondFactorEnrollment(
  controlPlane: ControlPlane,
  input: {
    userId: string;
    email: string;
    code: string;
    sessionId: string | null;
    platformSessionId?: string | null;
    env?: NodeJS.ProcessEnv;
    now?: Date;
  },
): { recoveryCodes: string[] } {
  if (accessRateLimited(`mfa-confirm:${input.userId}`, MFA_ATTEMPT_LIMIT, 15 * 60 * 1000, controlPlane.db)) {
    throw new MfaFlowError("mfa_rate_limited", 429);
  }
  const pending = controlPlane.db
    .prepare(
      `SELECT factor_id, secret_ciphertext, secret_nonce, last_accepted_step
       FROM user_second_factors
       WHERE user_id = ? AND confirmed_at IS NULL AND revoked_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(input.userId) as FactorRow | undefined;
  if (!pending) {
    throw new MfaFlowError("mfa_not_pending", 409);
  }
  const key = readKey(controlPlane.cloudRoot, input.env);
  const acceptedAt = input.now ?? new Date();
  acceptTotp(controlPlane.db, pending, input.email, input.code, key, acceptedAt);
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => newRecoveryCode());
  const now = acceptedAt.toISOString();
  controlPlane.runImmediateTransaction(() => {
    controlPlane.db
      .prepare(
        `UPDATE user_second_factors
         SET revoked_at = ?
         WHERE user_id = ? AND factor_id != ? AND revoked_at IS NULL`,
      )
      .run(now, input.userId, pending.factor_id);
    controlPlane.db
      .prepare(`UPDATE user_second_factors SET confirmed_at = ? WHERE factor_id = ?`)
      .run(now, pending.factor_id);
    controlPlane.db.prepare(`DELETE FROM user_recovery_codes WHERE user_id = ?`).run(input.userId);
    consumeOpenLoginChallenges(controlPlane.db, input.userId, now);
    const insert = controlPlane.db.prepare(
      `INSERT INTO user_recovery_codes (code_id, user_id, code_hash, used_at, created_at) VALUES (?, ?, ?, NULL, ?)`,
    );
    for (const code of codes) {
      insert.run(`rc:${randomBytes(16).toString("hex")}`, input.userId, recoveryHash(code, key), now);
    }
    revokeSecuritySessions(controlPlane.db, input.userId, input.sessionId, input.platformSessionId ?? null);
    appendAccessEvent(controlPlane.db, {
      organizationId: null,
      actorUserId: input.userId,
      subjectUserId: input.userId,
      action: "second_factor.confirmed",
    });
  });
  return { recoveryCodes: codes };
}

export async function revokeOwnSecondFactor(
  controlPlane: ControlPlane,
  input: {
    userId: string;
    email: string;
    currentPassword: string;
    sessionId: string | null;
    platformSessionId?: string | null;
  },
): Promise<void> {
  const verified = await controlPlane.verifyLogin(input.email, input.currentPassword);
  if (!verified.ok || verified.user.userId !== input.userId) {
    throw new MfaFlowError("invalid_credentials", 401);
  }
  const now = new Date().toISOString();
  controlPlane.runImmediateTransaction(() => {
    clearFactors(controlPlane.db, input.userId, now);
    revokeSecuritySessions(controlPlane.db, input.userId, input.sessionId, input.platformSessionId ?? null);
    appendAccessEvent(controlPlane.db, {
      organizationId: null,
      actorUserId: input.userId,
      subjectUserId: input.userId,
      action: "second_factor.revoked",
    });
  });
}

export function platformRevokeSecondFactor(
  controlPlane: ControlPlane,
  input: { actorUserId: string; email: string },
): never {
  if (!isPlatformOperator(controlPlane.db, input.actorUserId)) {
    throw new MfaFlowError("not_platform_operator", 403);
  }
  const target = controlPlane.getUserByEmail(normalizeEmail(input.email));
  if (!target) {
    throw new MfaFlowError("user_not_found", 404);
  }
  if (isPlatformOperator(controlPlane.db, target.userId)) {
    throw new MfaFlowError("platform_factor_protected", 403);
  }
  // The account revokes its own factor with the current password. A platform
  // operator clearing another account's factor is not an authorized recovery path.
  throw new MfaFlowError("platform_factor_reset_inactive", 403);
}

export function startLoginChallenge(
  db: SqliteDatabase,
  userId: string,
  organizationId: string | null,
  now = new Date(),
): { challengeToken: string; expiresAt: string } | null {
  if (!confirmedSecondFactor(db, userId)) {
    return null;
  }
  const token = createSessionToken();
  const expiresAt = new Date(now.getTime() + MFA_CHALLENGE_TTL_MS).toISOString();
  db.prepare(
    `INSERT INTO user_auth_challenges
     (challenge_id, user_id, purpose, organization_id, token_hash, expires_at, consumed_at, attempts, created_at)
     VALUES (?, ?, 'login', ?, ?, ?, NULL, 0, ?)`,
  ).run(
    `ch:${randomBytes(16).toString("hex")}`,
    userId,
    organizationId,
    token.tokenHash,
    expiresAt,
    now.toISOString(),
  );
  return { challengeToken: token.rawToken, expiresAt };
}

export function completeLoginChallenge(
  controlPlane: ControlPlane,
  input: { challengeToken: string; code: string; env?: NodeJS.ProcessEnv; now?: Date },
): { userId: string; organizationId: string | null } {
  const now = input.now ?? new Date();
  let tokenHash: Buffer;
  try {
    tokenHash = hashRawSessionToken(input.challengeToken);
  } catch {
    throw new MfaFlowError("mfa_challenge_invalid", 401);
  }
  const challenge = controlPlane.db
    .prepare(
      `SELECT challenge_id, user_id, organization_id, expires_at, consumed_at, attempts
       FROM user_auth_challenges WHERE token_hash = ?`,
    )
    .get(tokenHash) as ChallengeRow | undefined;
  if (!challenge || challenge.consumed_at || challenge.expires_at <= now.toISOString()) {
    throw new MfaFlowError("mfa_challenge_invalid", 401);
  }
  if (challenge.attempts >= MFA_ATTEMPT_LIMIT || accessRateLimited(`mfa-login:${challenge.user_id}`, 10, 15 * 60 * 1000, controlPlane.db, now.getTime())) {
    consumeChallenge(controlPlane.db, challenge.challenge_id, now);
    throw new MfaFlowError("mfa_rate_limited", 429);
  }
  controlPlane.db
    .prepare(`UPDATE user_auth_challenges SET attempts = attempts + 1 WHERE challenge_id = ?`)
    .run(challenge.challenge_id);
  const user = controlPlane.getUser(challenge.user_id);
  if (!user) {
    throw new MfaFlowError("mfa_challenge_invalid", 401);
  }
  const key = readKey(controlPlane.cloudRoot, input.env);
  const code = input.code.trim().toLowerCase();
  const accepted = controlPlane.runImmediateTransaction(() => {
    const current = controlPlane.db
      .prepare(
        `SELECT consumed_at, expires_at
         FROM user_auth_challenges WHERE challenge_id = ?`,
      )
      .get(challenge.challenge_id) as { consumed_at: string | null; expires_at: string } | undefined;
    if (!current || current.consumed_at || current.expires_at <= now.toISOString()) {
      throw new MfaFlowError("mfa_challenge_invalid", 401);
    }
    const liveFactor = controlPlane.db
      .prepare(
        `SELECT factor_id, secret_ciphertext, secret_nonce, last_accepted_step
         FROM user_second_factors
         WHERE user_id = ? AND confirmed_at IS NOT NULL AND revoked_at IS NULL`,
      )
      .get(challenge.user_id) as FactorRow | undefined;
    if (!liveFactor) {
      throw new MfaFlowError("mfa_challenge_invalid", 401);
    }
    if (code.includes("-")) {
      if (!consumeRecoveryCode(controlPlane.db, challenge.user_id, code, key, now)) {
        return false;
      }
      appendAccessEvent(controlPlane.db, {
        organizationId: challenge.organization_id,
        actorUserId: challenge.user_id,
        subjectUserId: challenge.user_id,
        action: "second_factor.recovery_used",
      });
    } else {
      acceptTotp(controlPlane.db, liveFactor, user.email, code, key, now);
    }
    if (!consumeChallenge(controlPlane.db, challenge.challenge_id, now)) {
      throw new MfaFlowError("mfa_challenge_invalid", 401);
    }
    return true;
  });
  if (!accepted) {
    appendAccessEvent(controlPlane.db, {
      organizationId: challenge.organization_id,
      actorUserId: challenge.user_id,
      subjectUserId: challenge.user_id,
      action: "second_factor.rejected",
    });
    throw new MfaFlowError("mfa_invalid_code", 401);
  }
  return { userId: challenge.user_id, organizationId: challenge.organization_id };
}

function readKey(cloudRoot: string, env?: NodeJS.ProcessEnv): Buffer {
  try {
    return loadMfaDataKey(cloudRoot, env);
  } catch (error) {
    if (error instanceof MfaKeyError) {
      throw new MfaFlowError("mfa_key_unavailable", 503);
    }
    throw error;
  }
}

function totpFor(email: string, secret: Secret): TOTP {
  return new TOTP({
    issuer: "WorkOS",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: MFA_PERIOD_SEC,
    secret,
  });
}

function acceptTotp(
  db: SqliteDatabase,
  factor: FactorRow,
  email: string,
  code: string,
  key: Buffer,
  now = new Date(),
): void {
  const timestamp = now.getTime();
  const secret = Secret.fromBase32(openSecret(factor, key));
  const delta = totpFor(email, secret).validate({
    token: code.replace(/\s/g, ""),
    window: 1,
    timestamp,
  });
  if (delta === null) {
    throw new MfaFlowError("mfa_invalid_code", 401);
  }
  const step = TOTP.counter({ period: MFA_PERIOD_SEC, timestamp }) + delta;
  const claimed = db
    .prepare(
      `UPDATE user_second_factors
       SET last_accepted_step = ?
       WHERE factor_id = ?
         AND revoked_at IS NULL
         AND (last_accepted_step IS NULL OR last_accepted_step < ?)`,
    )
    .run(step, factor.factor_id, step);
  if (claimed.changes === 1) {
    return;
  }
  const current = db
    .prepare(`SELECT revoked_at FROM user_second_factors WHERE factor_id = ?`)
    .get(factor.factor_id) as { revoked_at: string | null } | undefined;
  if (!current || current.revoked_at) {
    throw new MfaFlowError("mfa_challenge_invalid", 401);
  }
  throw new MfaFlowError("mfa_code_reused", 401);
}

export function consumeOpenLoginChallenges(db: SqliteDatabase, userId: string, now: Date | string = new Date()): void {
  const stamp = typeof now === "string" ? now : now.toISOString();
  db.prepare(
    `UPDATE user_auth_challenges
     SET consumed_at = ?
     WHERE user_id = ? AND purpose = 'login' AND consumed_at IS NULL`,
  ).run(stamp, userId);
}

function sealSecret(secret: string, key: Buffer): { ciphertext: Buffer; nonce: Buffer } {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce, { authTagLength: GCM_TAG_BYTES });
  const body = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  if (tag.length !== GCM_TAG_BYTES) {
    throw new MfaFlowError("mfa_key_unavailable", 503);
  }
  return { ciphertext: Buffer.concat([body, tag]), nonce };
}

function openSecret(factor: FactorRow, key: Buffer): string {
  try {
    const ciphertext = factor.secret_ciphertext;
    if (ciphertext.length <= GCM_TAG_BYTES || factor.secret_nonce.length !== 12) {
      throw new MfaFlowError("mfa_key_unavailable", 503);
    }
    const tag = ciphertext.subarray(ciphertext.length - GCM_TAG_BYTES);
    const body = ciphertext.subarray(0, ciphertext.length - GCM_TAG_BYTES);
    const decipher = createDecipheriv("aes-256-gcm", key, factor.secret_nonce, { authTagLength: GCM_TAG_BYTES });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch (error) {
    if (error instanceof MfaFlowError) {
      throw error;
    }
    throw new MfaFlowError("mfa_key_unavailable", 503);
  }
}

function recoveryHash(code: string, key: Buffer): Buffer {
  return createHmac("sha256", key).update(code).digest();
}

function consumeRecoveryCode(db: SqliteDatabase, userId: string, code: string, key: Buffer, now: Date): boolean {
  const expected = recoveryHash(code, key);
  const rows = db
    .prepare(`SELECT code_id, code_hash FROM user_recovery_codes WHERE user_id = ? AND used_at IS NULL`)
    .all(userId) as Array<{ code_id: string; code_hash: Buffer }>;
  const match = rows.find((row) => row.code_hash.length === expected.length && timingSafeEqual(row.code_hash, expected));
  if (!match) {
    return false;
  }
  const result = db
    .prepare(`UPDATE user_recovery_codes SET used_at = ? WHERE code_id = ? AND used_at IS NULL`)
    .run(now.toISOString(), match.code_id);
  return result.changes === 1;
}

function consumeChallenge(db: SqliteDatabase, challengeId: string, now: Date): boolean {
  const result = db
    .prepare(`UPDATE user_auth_challenges SET consumed_at = ? WHERE challenge_id = ? AND consumed_at IS NULL`)
    .run(now.toISOString(), challengeId);
  return result.changes === 1;
}

function clearFactors(db: SqliteDatabase, userId: string, now: string): void {
  db.prepare(`UPDATE user_second_factors SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, userId);
  db.prepare(`UPDATE user_recovery_codes SET used_at = ? WHERE user_id = ? AND used_at IS NULL`).run(now, userId);
  consumeOpenLoginChallenges(db, userId, now);
}

function revokeSecuritySessions(
  db: SqliteDatabase,
  userId: string,
  exceptSessionId: string | null,
  exceptPlatformSessionId: string | null,
): void {
  const now = new Date().toISOString();
  if (exceptSessionId) {
    db.prepare(
      `UPDATE platform_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL AND session_id != ?`,
    ).run(now, userId, exceptSessionId);
  } else {
    db.prepare(`UPDATE platform_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, userId);
  }
  if (exceptPlatformSessionId) {
    db.prepare(
      `UPDATE platform_operator_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL AND session_id != ?`,
    ).run(now, userId, exceptPlatformSessionId);
  } else {
    db.prepare(`UPDATE platform_operator_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, userId);
  }
}

function newRecoveryCode(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const chars = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return `${chars.slice(0, 5)}-${chars.slice(5)}`;
}
