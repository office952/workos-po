/**
 * Development-only operator identity helpers.
 * Never enable in production. Fail closed.
 */

export const DEV_OPERATOR_BYPASS_ENV = "WORKOS_DEV_OPERATOR_BYPASS";
export const DEV_OPERATOR_PERSON_ID_ENV = "WORKOS_DEV_OPERATOR_PERSON_ID";

export type DevOperatorEnv = {
  NODE_ENV?: string;
  WORKOS_DEV_OPERATOR_BYPASS?: string;
  WORKOS_DEV_OPERATOR_PERSON_ID?: string;
};

export function isProductionRuntime(env: DevOperatorEnv = process.env): boolean {
  return env.NODE_ENV === "production";
}

export function isDevOperatorBypassRequested(env: DevOperatorEnv = process.env): boolean {
  return env.WORKOS_DEV_OPERATOR_BYPASS === "1";
}

/** Bypass exists only for an explicit local test or development process. */
export function isExplicitDevOperatorRuntime(env: DevOperatorEnv = process.env): boolean {
  return env.NODE_ENV === "development" || env.NODE_ENV === "test";
}

/** Both an explicit non-production runtime AND the bypass flag are required. */
export function isDevOperatorModeEnabled(env: DevOperatorEnv = process.env): boolean {
  return isExplicitDevOperatorRuntime(env) && !isProductionRuntime(env) && isDevOperatorBypassRequested(env);
}

export function getConfiguredDevOperatorPersonId(
  env: DevOperatorEnv = process.env,
): string | null {
  const raw = env.WORKOS_DEV_OPERATOR_PERSON_ID?.trim() ?? "";
  return raw.length > 0 ? raw : null;
}

export class DevOperatorConfigError extends Error {
  readonly code = "production_dev_operator_bypass" as const;

  constructor() {
    super(
      "Refusing to start: WORKOS_DEV_OPERATOR_BYPASS=1 is allowed only when NODE_ENV is development or test.",
    );
    this.name = "DevOperatorConfigError";
  }
}

/**
 * Production must never start with the bypass flag set.
 * An omitted NODE_ENV is not development. Call once at API process boot before listen.
 */
export function assertDevOperatorConfigSafe(env: DevOperatorEnv = process.env): void {
  if (isDevOperatorBypassRequested(env) && !isDevOperatorModeEnabled(env)) {
    throw new DevOperatorConfigError();
  }
}
