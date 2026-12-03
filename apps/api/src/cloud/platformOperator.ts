import { randomUUID } from "node:crypto";
import type { SqliteDatabase } from "../persistence/sqlite.js";
import { createSessionToken, hashRawSessionToken } from "../operator/crypto.js";
import { CLOUD_SESSION_TTL_MS, type CloudUser } from "./controlPlane.js";

export type PlatformOperatorSession = {
  sessionId: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  lastSeenAt: string;
};

export type PlatformAdministrationEvent = {
  eventId: string;
  actorUserId: string;
  action: string;
  organizationId: string | null;
  result: string;
  detail: string | null;
  createdAt: string;
};

export function isPlatformOperator(db: SqliteDatabase, userId: string): boolean {
  const row = db
    .prepare("SELECT user_id FROM platform_operators WHERE user_id = ?")
    .get(userId) as { user_id: string } | undefined;
  return Boolean(row);
}

export function organizationMembershipCount(db: SqliteDatabase, userId: string): number {
  const row = db
    .prepare("SELECT count(*) AS n FROM organization_memberships WHERE user_id = ?")
    .get(userId) as { n: number };
  return row.n;
}

export function grantPlatformOperator(db: SqliteDatabase, userId: string): { alreadyGranted: boolean } {
  const existing = isPlatformOperator(db, userId);
  if (existing) {
    return { alreadyGranted: true };
  }
  db.prepare(
    `INSERT INTO platform_operators (user_id, granted_at, grant_source)
     VALUES (?, ?, 'BOOTSTRAP_CLI')`,
  ).run(userId, new Date().toISOString());
  return { alreadyGranted: false };
}

export function createPlatformOperatorSession(
  db: SqliteDatabase,
  userId: string,
): { rawToken: string; session: PlatformOperatorSession } {
  if (!isPlatformOperator(db, userId)) {
    throw new Error("not_platform_operator");
  }
  const now = new Date();
  const session: PlatformOperatorSession = {
    sessionId: `pos:${randomUUID()}`,
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + CLOUD_SESSION_TTL_MS).toISOString(),
    revokedAt: null,
    lastSeenAt: now.toISOString(),
  };
  const token = createSessionToken();
  db.prepare(
    `INSERT INTO platform_operator_sessions
     (session_id, user_id, token_hash, created_at, expires_at, revoked_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`,
  ).run(
    session.sessionId,
    session.userId,
    token.tokenHash,
    session.createdAt,
    session.expiresAt,
    session.lastSeenAt,
  );
  return { rawToken: token.rawToken, session };
}

export function resolvePlatformOperatorSession(
  db: SqliteDatabase,
  rawToken: string | undefined,
): { ok: true; user: CloudUser; session: PlatformOperatorSession } | { ok: false } {
  if (!rawToken) {
    return { ok: false };
  }
  let tokenHash: Buffer;
  try {
    tokenHash = hashRawSessionToken(rawToken);
  } catch {
    return { ok: false };
  }
  const row = db
    .prepare(
      `SELECT session_id, user_id, created_at, expires_at, revoked_at, last_seen_at
       FROM platform_operator_sessions
       WHERE token_hash = ?`,
    )
    .get(tokenHash) as
    | {
        session_id: string;
        user_id: string;
        created_at: string;
        expires_at: string;
        revoked_at: string | null;
        last_seen_at: string;
      }
    | undefined;
  if (!row || row.revoked_at || Date.parse(row.expires_at) <= Date.now()) {
    return { ok: false };
  }
  if (!isPlatformOperator(db, row.user_id)) {
    return { ok: false };
  }
  const user = db
    .prepare(
      `SELECT user_id, email, status, created_at, updated_at
       FROM users WHERE user_id = ?`,
    )
    .get(row.user_id) as
    | {
        user_id: string;
        email: string;
        status: "ACTIVE" | "DISABLED";
        created_at: string;
        updated_at: string;
      }
    | undefined;
  if (!user || user.status !== "ACTIVE") {
    return { ok: false };
  }
  return {
    ok: true,
    user: {
      userId: user.user_id,
      email: user.email,
      status: user.status,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    },
    session: {
      sessionId: row.session_id,
      userId: row.user_id,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      revokedAt: row.revoked_at,
      lastSeenAt: row.last_seen_at,
    },
  };
}

export function revokePlatformOperatorSession(db: SqliteDatabase, rawToken: string | undefined): void {
  if (!rawToken) {
    return;
  }
  try {
    const tokenHash = hashRawSessionToken(rawToken);
    db.prepare(
      `UPDATE platform_operator_sessions
       SET revoked_at = ?
       WHERE token_hash = ? AND revoked_at IS NULL`,
    ).run(new Date().toISOString(), tokenHash);
  } catch {
    // A malformed cookie is already unusable.
  }
}

export function recordPlatformAdministrationEvent(
  db: SqliteDatabase,
  input: {
    actorUserId: string;
    action: string;
    organizationId?: string | null;
    result: string;
    detail?: string | null;
  },
): PlatformAdministrationEvent {
  const event: PlatformAdministrationEvent = {
    eventId: `pae:${randomUUID()}`,
    actorUserId: input.actorUserId,
    action: input.action,
    organizationId: input.organizationId ?? null,
    result: input.result,
    detail: input.detail ?? null,
    createdAt: new Date().toISOString(),
  };
  db.prepare(
    `INSERT INTO platform_administration_events
     (event_id, actor_user_id, action, organization_id, result, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    event.eventId,
    event.actorUserId,
    event.action,
    event.organizationId,
    event.result,
    event.detail,
    event.createdAt,
  );
  return event;
}

export function listPlatformAdministrationEvents(
  db: SqliteDatabase,
  limit = 50,
): PlatformAdministrationEvent[] {
  const rows = db
    .prepare(
      `SELECT event_id, actor_user_id, action, organization_id, result, detail, created_at
       FROM platform_administration_events
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(limit) as {
    event_id: string;
    actor_user_id: string;
    action: string;
    organization_id: string | null;
    result: string;
    detail: string | null;
    created_at: string;
  }[];
  return rows.map((row) => ({
    eventId: row.event_id,
    actorUserId: row.actor_user_id,
    action: row.action,
    organizationId: row.organization_id,
    result: row.result,
    detail: row.detail,
    createdAt: row.created_at,
  }));
}
