-- Platform operator authority. Not an organization role.
-- Existing organization sessions keep a required organization id.

CREATE TABLE platform_operators (
  user_id TEXT PRIMARY KEY NOT NULL,
  granted_at TEXT NOT NULL,
  grant_source TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE platform_operator_sessions (
  session_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  token_hash BLOB NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  last_seen_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_platform_operator_sessions_user
  ON platform_operator_sessions(user_id);

CREATE TABLE platform_administration_events (
  event_id TEXT PRIMARY KEY NOT NULL,
  actor_user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  organization_id TEXT,
  result TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_platform_administration_events_created
  ON platform_administration_events(created_at);
