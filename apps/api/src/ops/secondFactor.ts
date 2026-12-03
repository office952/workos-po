/**
 * The mechanism exists and stays optional. A confirmed factor is per identity.
 * Production policy does not turn the factor on for existing accounts.
 */
export const SECOND_FACTOR_STATUS = "optional" as const;

export type SecondFactorStatus = typeof SECOND_FACTOR_STATUS;
