# R04 continuation plan

Preparation only. This document does not authorize implementation, a hosted account, a deploy, or a change to production data.

```text
R04 = SAAS_PRODUCTION_FOUNDATION
R04_PLAN = PREPARED
R04_IMPLEMENTATION = NO
OWNER_GO_REQUIRED = YES
```

## Decision this plan waits for

R02 and R03 are one local candidate. The closure suite passed on 2026-12-01 and the functional direction is accepted for continuation. Final visual acceptance and integration on `main` are still open. R04 does not start before the Owner decides that integration.

## What stays in force

One product repository, one business engine, and one presentation. An issued quote is not rewritten when a definition or a formula changes. A platform operator is not an organization role. Production completed is not delivery. Real business data stays outside Git. Loopback HTTP on the synthetic harness is not hosted encryption.

## Already assigned to R04

These checks are transferred, not closed:

- Scoped organization roles stay off unless `WORKOS_ORG_ROLES_V1` is turned on by a later GO (F-003).
- Real preflight and deploy stay HOLD (F-012).
- No MFA (F-017).
- Files stay local. Hosted object storage is unverified (F-021).
- Tenant isolation beyond the one customer proof already exercised.
- File authorization.
- Backup and restore on a hosted-shaped runtime.
- Response headers, rate limits, CSRF and CORS where they apply.
- Dependency security.
- A hosted runtime.

Public signup and platform billing stay with R06. A real company stays with R05. Neither is part of this plan.

## Later sequence, after an explicit GO

1. Confirm the integrated R02/R03 candidate and the protected roots that must not be migrated.
2. Exercise tenant isolation and the existing production refusals on a new synthetic root. Do not deploy.
3. Exercise backup, restore and file authorization on that root. Do not attach a public host.
4. Only then consider MFA, hosted object storage, and a hosted runtime. Each one needs its own GO.

No cloud account, DNS record, certificate, container platform, or infrastructure code is created by this plan.
