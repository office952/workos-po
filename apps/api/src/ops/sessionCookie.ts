import { cookieSecure } from "./origin.js";

/**
 * Shared browser session cookie contract for the Cloud account and the operator session.
 * Secure follows the public origin. Loopback HTTP stays non-Secure for the synthetic harness.
 * That flag is not hosted transport security; production startup refuses a loopback public origin.
 */
export const SESSION_COOKIE_CONTRACT = {
  httpOnly: true,
  path: "/",
  sameSite: "Lax",
} as const;

export function sessionCookieAttributes(env: NodeJS.ProcessEnv): {
  httpOnly: true;
  path: "/";
  sameSite: "Lax";
  secure: boolean;
} {
  return {
    httpOnly: SESSION_COOKIE_CONTRACT.httpOnly,
    path: SESSION_COOKIE_CONTRACT.path,
    sameSite: SESSION_COOKIE_CONTRACT.sameSite,
    secure: cookieSecure(env),
  };
}
