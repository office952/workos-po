const SAFE_FAULT = /^[a-z0-9_:-]{1,80}$/;

const BASELINE_CSP =
  "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'";

/**
 * Headers that do not replace a stricter policy already set by a handler
 * (for example a sandboxed document download).
 */
export function applyBaselineSecurityHeaders(headers: Headers, env: NodeJS.ProcessEnv): void {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  if (!headers.has("Content-Security-Policy")) {
    headers.set("Content-Security-Policy", BASELINE_CSP);
  }
  if (env.NODE_ENV === "production" && !headers.has("Cross-Origin-Resource-Policy")) {
    headers.set("Cross-Origin-Resource-Policy", "same-origin");
  }
}

/** Fault text that is safe to print. Paths, tokens and free-form messages stay off the console. */
export function publicFaultCode(error: unknown): string {
  if (error instanceof Error && "code" in error && typeof error.code === "string" && SAFE_FAULT.test(error.code)) {
    return error.code;
  }
  if (error instanceof Error && SAFE_FAULT.test(error.message)) {
    return error.message;
  }
  return "startup_failed";
}

export function publicRequestErrorCode(): "internal_error" {
  return "internal_error";
}
