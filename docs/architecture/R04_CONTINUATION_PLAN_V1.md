# R04 continuation plan

R02 and R03 are integrated on `main` by PR #146 at `775afd070f05953f8f62222b19c23cfa6d4f74c9` (2026-12-03). The Owner authorized R04 implementation. This document records that authorization and the boundary that stays closed.

```text
R04 = SAAS_PRODUCTION_FOUNDATION
R04_PLAN = AUTHORIZED_SECURITY_FOUNDATION
R04_IMPLEMENTATION = LOCAL_CANDIDATE
R04_PUBLIC_DEPLOY = HOLD
R04_DEPLOY = HOLD
R04_MFA = CONTRACT_PREPARED / SCHEMA_NOT_MIGRATED
R04_HOSTED_OBJECT_STORAGE = HOLD
R04_REAL_PREFLIGHT = HOLD
OWNER_GO_REQUIRED_FOR = DEPLOY, MFA, HOSTED_STORAGE, SCOPED_ROLES, REAL_DATA
```

## What this authorization covers

The security foundation on the existing engine:

- hosted session cookies (`HttpOnly`, `Secure` when the public origin is HTTPS, `SameSite=Lax`) for the Cloud session and the operator session
- cookie clearing that repeats those attributes
- revocation of the session presented at login before a new server token is issued
- session expiry and revocation that already exist on the server
- production refusal of a missing, non-HTTPS, malformed, or loopback public origin
- production refusal of `WORKOS_DEV_OPERATOR_BYPASS`
- baseline response headers, HSTS on hosted HTTPS, and no credentialed CORS in production
- refusal of `Sec-Fetch-Site: cross-site` mutations, plus the existing trusted-origin check
- production login address limit in front of the existing per-email lockout
- bounded login input and redacted unexpected failures
- `GET /api/diagnostics` with aggregate readiness and the security posture, without paths or secrets
- three-organization file isolation, a unique backup snapshot, and restore into a separate root
- a second-factor contract only. No factor table and no extra login step

Login rate limits are process-local. A restart clears them. Another API instance does not share them.

Loopback HTTP remains the synthetic harness. It is not hosted transport security.

## What stays in force

One product repository, one business engine, and one presentation. An issued quote is not rewritten when a definition or a formula changes. A platform operator is not an organization role. Production completed is not delivery. Real business data stays outside Git.

These checks stay open:

- Scoped organization roles stay off unless `WORKOS_ORG_ROLES_V1` is turned on by a later GO (F-003).
- Real preflight and deploy stay HOLD (F-012).
- No MFA (F-017).
- Files stay local. Hosted object storage is unverified (F-021).
- The three-organization proof is in this candidate and is not integrated on `main`.
- Backup and restore remain the quiesced local contract. This plan does not attach a public host.

Public signup and platform billing stay with R06. A real company stays with R05.

## Local candidate

The worktree implements the authorized local scope on the existing engine:

- three-organization isolation of customers, people, requests and files, including an anonymous download and the platform-operator boundary
- scoped roles proven only when a synthetic fixture sets `WORKOS_ORG_ROLES_V1=on`; the process default stays off
- platform administration can resume an incomplete organization without creating a second one
- file bytes stay inside the organization plane, with integrity checked before download
- a later backup does not rewrite the previous snapshot, and restore of the earlier snapshot lands in a separate root
- a production-shaped local process serves the built frontend from the same origin and refuses to start without `index.html` or a valid hosted origin

## Still requires its own GO

The local candidate now includes optional MFA, control-plane migration 005, a persistent rate window in the control plane, and a local object-storage contract. These remain unauthorized:

- mandatory MFA for existing or production accounts
- turning `WORKOS_ORG_ROLES_V1` on for a real organization
- activating hosted object storage, real email delivery, or a real preflight
- DNS, a certificate, and any public deploy
- a rate-limit store shared by more than one API instance

No cloud account is connected by this candidate. Hosted mode fails closed.
