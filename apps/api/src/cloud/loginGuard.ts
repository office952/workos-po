import type { Context } from "hono";
import { accessRateLimited } from "./accessLifecycle.js";
import { clientAddress } from "./clientAddress.js";
import type { ApiEnv } from "./context.js";

export const LOGIN_EMAIL_MAX_LENGTH = 254;
export const LOGIN_PASSWORD_MAX_LENGTH = 256;
export const PRODUCTION_LOGIN_ATTEMPT_LIMIT = 20;
export const PRODUCTION_LOGIN_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

export function loginPayloadBounded(email: string, password: string): boolean {
  return email.length <= LOGIN_EMAIL_MAX_LENGTH && password.length <= LOGIN_PASSWORD_MAX_LENGTH;
}

/**
 * Production-only address window in front of the existing per-email lockout.
 * Development and test stay unlimited here so the synthetic harness is not coupled to a shared bucket.
 * The window is stored in the control plane. A restart does not clear it.
 * Another API on a different root does not share it, and the runtime lease
 * still admits only one API process for a root.
 */
export function productionLoginAttemptLimited(c: Context<ApiEnv>): boolean {
  const env = c.get("env") ?? process.env;
  if (env.NODE_ENV !== "production") {
    return false;
  }
  return accessRateLimited(
    `cloud-login:${clientAddress(c)}`,
    PRODUCTION_LOGIN_ATTEMPT_LIMIT,
    PRODUCTION_LOGIN_ATTEMPT_WINDOW_MS,
    c.get("controlPlane")?.db,
  );
}
