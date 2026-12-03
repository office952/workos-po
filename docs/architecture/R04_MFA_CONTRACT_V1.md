# R04 second-factor contract

Local capability. Enrollment is optional. A confirmed factor is required on the next login for that account only. Existing accounts stay on email and password until they confirm a factor.

```text
SECOND_FACTOR_CAPABILITY = OPTIONAL
MANDATORY_MFA_PRODUCTION = NO
SCHEMA = control-plane migration 005_security_foundation.sql
TOTP = otpauth 9.6.0
SECRET_STORAGE = AES-256-GCM
AUTH_TAG_BYTES = 16
KEY = WORKOS_MFA_DATA_KEY or control/mfa-data.key
LOGIN = EMAIL_AND_PASSWORD, THEN TOTP OR RECOVERY CODE WHEN CONFIRMED
PASSWORD_RECOVERY = EXISTING_CONTROL_PLANE_FLOW
REAL_EMAIL_DELIVERY = OFF_IN_PRODUCTION
```

`GET /api/diagnostics` reports `security.secondFactor: "optional"`. That value is the capability, not a claim that a particular account is protected.

`GET /api/account/security` reports `secondFactor: { capability: "optional", confirmed: boolean }`.

## Behavior

- Enrollment starts only after the current password. The base32 secret and otpauth URI are returned once. The stored secret uses a 16-byte GCM authentication tag. A shorter tag is refused and does not create a session.
- Confirmation stores eight one-time recovery codes as HMAC-SHA256. The raw codes are returned once.
- A confirmed factor replaces the session cookie with a five-minute login challenge. The challenge is not a session.
- A TOTP step is accepted once. Any step less than or equal to the last accepted step is refused, including a step still inside the one-period tolerance window. The claim is one conditional update of `last_accepted_step`, using the same timestamp that validated the code. Five bad attempts consume the challenge.
- A login challenge is consumed when the password changes, when a password reset completes, when a factor is confirmed or replaced, and when the account revokes its factor. A challenge issued before that change cannot open a session.
- A recovery code with a hyphen is single-use. Restore marks every unused recovery code used, consumes open challenges, and revokes platform, platform-operator, and operator sessions. The TOTP secret remains so the user can sign in and issue new codes. The backup directory itself is not rewritten.
- An organization session cannot call the platform route. That route refuses a platform-operator target. It also refuses to clear an organization user's factor.
- Password reset completion does not issue a session. Invitation accept issues a session only when the account has no confirmed factor; otherwise it returns a login challenge.
- Production does not invent an encryption key. Missing `WORKOS_MFA_DATA_KEY` and a missing key file fail closed.
- Hosted activation, mandatory MFA, and real email stay unauthorized.

## Key and backups

`WORKOS_MFA_DATA_KEY` is the external key and wins over `control/mfa-data.key`. The environment value is not written into the cloud root and is not copied into a backup. A process that receives the same value can open the ciphertext after restore. A different value fails closed with `mfa_key_unavailable` and does not create a session. A restored key file does not replace the external key.

`control/mfa-data.key` exists only for the local development and test path. It is a raw 32-byte secret, created with mode `0600`. A backup copies that file only when it already exists, as artifact kind `key`. The copy is also mode `0600`. That artifact is secret material and needs the same protection as the cloud root. It is not an encryption wrapper around the key.

## Platform operator who lost the device and the recovery codes

```text
STATUS = CONTRACT_ONLY
ACTIVATED = NO
NO_MFA_BYPASS = YES
```

A confirmed platform-operator factor cannot be cleared by an organization user, by another platform operator, or by `POST /api/platform/second-factor/revoke`. That route returns `platform_factor_protected`. There is no login parameter, query flag, or development switch that skips the factor.

```text
ORGANIZATION_FACTOR_RESET_BY_PLATFORM = NOT_ACTIVATED
```

The same route does not clear an organization user's factor. The response is `platform_factor_reset_inactive`. It does not change the factor, the recovery codes, the open challenges, or the sessions, and it does not set a cookie. The account revokes its own factor with the current password. Recovery codes remain the account's one-time recovery. A platform operator removing another account's factor was not part of that authorization, and absence of a new cookie does not make the removal authorized. The operation stays inactive until a separate Owner decision. This candidate does not add a recovery authority for it.

Exceptional recovery of a platform operator is not implemented. If the Owner later authorizes it, it needs an authority outside the login API:

```text
BREAK_GLASS_AUTHORITY = OWNER_OUT_OF_BAND
BREAK_GLASS_EFFECT = clear that one platform-operator factor, revoke every platform-operator session, write an audit event, require a new enrollment on the next login
BREAK_GLASS_MUST_NOT = issue a session, impersonate the operator, enter an organization, accept a code that was not stored before the loss, or disable MFA for any other account
```

No environment variable in this candidate enables that authority.
