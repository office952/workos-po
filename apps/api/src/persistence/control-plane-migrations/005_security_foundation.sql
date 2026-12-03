-- Additive security foundation. Existing users stay valid without a second factor.

CREATE TABLE user_second_factors (
  factor_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  method TEXT NOT NULL CHECK (method = 'totp'),
  secret_ciphertext BLOB NOT NULL,
  secret_nonce BLOB NOT NULL,
  confirmed_at TEXT,
  revoked_at TEXT,
  last_accepted_step INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_user_second_factors_user ON user_second_factors(user_id);

CREATE TABLE user_recovery_codes (
  code_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  code_hash BLOB NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_user_recovery_codes_user ON user_recovery_codes(user_id);

CREATE TABLE user_auth_challenges (
  challenge_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose = 'login'),
  organization_id TEXT,
  token_hash BLOB NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE access_rate_buckets (
  bucket_key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (bucket_key, window_start)
);
