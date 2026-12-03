# Production runtime contract

Living operator-safe contract for WorkOS PO Cloud runtime. This is not a cutover authorization.

Primary product direction is SaaS. Primary product runtime is Cloud. Normal WorkOS startup requires `WORKOS_CLOUD_ROOT` and fails closed without it. Local loopback runtimes and synthetic Cloud roots are engineering infrastructure, not a customer product variant.

```text
DEPLOY_PRODUCTION = HOLD
CUTOVER = HOLD
REAL_HUB_MEDIA_CLOUD_ROOT_ACCESS = HOLD
REAL_CLOUD_WRITE = HOLD
REAL_DB_WRITE = HOLD
BACKUP_MODE = QUIESCED_OFFLINE_V1
CLOUD_RUNTIME_RECOVERY_SYNTHETIC_PROOF = COMPLETE
ONLINE_BACKUP_WITH_CONCURRENT_BUSINESS_WRITES = NOT_YET_SUPPORTED
UNATTENDED_STALE_LEASE_CONCURRENT_RECOVERY = FUTURE_HARDENING
PRODUCTION_PUBLIC_ORIGIN_REQUIRED = YES
PRODUCTION_ORIGIN_MISSING = FAIL_CLOSED
PRODUCTION_ORIGIN_HTTP_PUBLIC = FAIL_CLOSED
HSTS_AUTHORITY = WORKOS_APPLICATION
```

## Topology

```text
HTTPS reverse proxy
→ same-origin frontend (built static files)
→ /api/*
→ single WorkOS Node API process
→ WORKOS_CLOUD_ROOT
   → control/control-plane.sqlite
   → organizations/<plane>/product-system.sqlite
   → organizations/<plane>/documents/
   → ops/runtime-lease.json
```

```text
PROCESS_MODEL = SINGLE_API_PROCESS
STORAGE = LOCAL_OR_BLOCK
SQLITE = ONE_OPERATIONAL_PLANE_PER_ORGANIZATION
FRONTEND_API = SAME_ORIGIN
VITE_IN_PRODUCTION = NO
CROSS_ORIGIN_DEFAULT = NO
NETWORK_FILESYSTEM_SQLITE = NO
POSTGRES = NO
KUBERNETES = NO
REDIS = NO
MULTI_API_REPLICAS = NO
```

Do not redesign tenancy. Do not add `organization_id` to operational tables.

## Required environment

Safe examples only. Never commit secrets or real Cloud paths.

| Variable | Role |
| --- | --- |
| `NODE_ENV=production` | Production cookie / origin / HSTS policy |
| `HOST` | Bind address, typically `127.0.0.1` behind the proxy |
| `PORT` | API listen port |
| `WORKOS_CLOUD_ROOT` | External persistent Cloud root. Not in Git. |
| `WORKOS_BACKUP_ROOT` | Backup destination **outside** the Cloud root |
| `WORKOS_PUBLIC_ORIGIN` | Required production Cloud public origin. Must be a normalized `https://` origin with no path, query, hash, or userinfo. |
| `WORKOS_TRUSTED_ORIGINS` | Optional extra allowed mutating origins. In production Cloud each entry must be a normalized `https://` origin. |
| `WORKOS_STATIC_ROOT` | Built frontend directory served by the API. A production process requires `index.html` in this directory, or in `dist` beside the API working directory. A missing file fails closed with `production_static_root_missing` before the runtime lease is taken. That check is the local process shape. It is not a public deploy. |
| `WORKOS_TRUSTED_PROXIES` | Optional. Comma-separated exact proxy IPs (`loopback` = `127.0.0.1` and `::1`) whose `X-Forwarded-For` is honoured for the account rate limits (password reset, invitations). Unset: `X-Forwarded-For` is ignored and the TCP peer address is used (behind a proxy all clients then share the proxy's limit — stricter, never looser). With the API bound to `127.0.0.1` behind the reverse proxy, set `loopback`; the proxy must append the real client address. |

`WORKOS_CLOUD_ROOT` remains external persistent storage. Real business data must not live in Git.

Production Cloud startup fails closed when `WORKOS_PUBLIC_ORIGIN` is missing, malformed, or not HTTPS. That is configuration, not a temporary dependency outage. Local loopback HTTP origins are not a production Cloud public origin.

## Runtime lease

One exclusive Cloud-root lease lives at `ops/runtime-lease.json`. It is operational metadata, not Product Truth. It may contain only `pid`, `startedAt`, `leaseId`, and `purpose` (`api` or `backup`).

```text
ONE CLOUD ROOT = ONE EXCLUSIVE LEASE
API START = acquire purpose=api or refuse
BACKUP = acquire purpose=backup before the first Control snapshot; release after the manifest is written
ANY LIVE LEASE = refuse API start and refuse a second backup
STALE LEASE = recover only after the recorded process is proven not alive
LIVENESS UNKNOWN = FAIL_CLOSED
CLEAN SHUTDOWN / BACKUP FINALLY = remove only this operation's lease
```

## Health and readiness

`GET /api/health` stays lightweight: process is up and the contract id is published.

`GET /api/ready` is production readiness. In Cloud mode it inspects the Control Plane and **every active Operational Plane**: database present, current migration contract valid, plane identity valid. If any active plane is invalid, readiness is `not_ready` and HTTP 503. The public body stays aggregate booleans. It must not expose paths, emails, organization IDs, plane keys, filenames, or stack traces.

## Pilot preflight

Canonical invocation:

```text
pnpm pilot:preflight
```

This command is read-only. It inspects build artifacts, production configuration, the Control Plane, active Operational Planes, the runtime lease, backup/restore support, and provisioning debt. It does not create organizations, migrate databases, acquire or remove a lease, back up, restore, or write a readiness marker.

```text
PRODUCTION_PILOT_READINESS_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_PRODUCTION_PILOT_READINESS_V1 = YES
PREFLIGHT_ENGINE = SYNTHETICALLY_PROVEN
REAL_ENVIRONMENT_PREFLIGHT = NOT_RUN
DEPLOY_PRODUCTION = HOLD
CUTOVER = HOLD
REAL_CLOUD_WRITE = HOLD
REAL_DB_WRITE = HOLD
FIRST_REAL_BUSINESS_OPERATION = HOLD
REAL_HUB_MEDIA_CLOUD_ROOT_ACCESS = HOLD
NEXT_WAVE_AUTHORIZED = NO
```

Exit `0` means READY. Exit `2` means blocked by configuration or readiness. Exit `3` means inspection failed closed. `--json` prints the same result object. Output must stay free of passwords, tokens, paths, and customer identifiers.

An existing valid organization can be READY while customer self-service / production organization provisioning UX stays deferred (`ADMIN_TOOLING_DEBT` / NONBLOCKING). Controlled platform operator provisioning of a new organization is implemented (`pnpm cloud:provision-organization`) and is not missing capability. Additional Cloud users are supported through `pnpm cloud:add-organization-user`. A real production cutover and first real business operation remain deferred and are not authorized by documentation alone. General SaaS debts (signup, email verification, password recovery, MFA, billing, commercial onboarding) are advisories for a controlled pilot. Optional modules such as Site Installation and product enablement are not pilot blockers.

Pilot preflight reuses `evaluateReadiness`. It may be stricter than `GET /api/ready`. It must not report READY when that evaluator reports not ready. The preflight engine is Owner-accepted on synthetic proof. A real environment preflight has not been run. This acceptance does not authorize deployment, cutover, or a real Cloud inspection.

## Backup and restore

```text
BACKUP_MODE = QUIESCED_OFFLINE_V1
```

Supported production backup remains an operator-controlled quiesced operation:

```text
STOP API
→ VERIFY STOPPED
→ BACKUP
→ VALIDATE
→ START API
```

Do not enable unattended scheduled production backup with automatic service restart yet. Concurrent recovery of an unattended stale lease is future hardening. This advisory does not reopen Cloud Runtime and Recovery V1.

```text
SYNTHETIC_OPERATOR_RECOVERY_DRILL = EXECUTED_ONCE / PASS / OWNER_ACCEPTANCE_PENDING
REAL_ENVIRONMENT_RECOVERY_DRILL = NOT_RUN
```

The [PILOT-0 drill evidence](PILOT_0_SYNTHETIC_RECOVERY_DRILL_EVIDENCE_V1.md) followed this stop → verify → backup → validate → restore sequence on new synthetic roots. "Stop API" means a stop that runs the in-process shutdown and releases the lease. On Windows, signals from another process terminate Node before that handler runs, so the stop mechanism must be chosen and verified per host ([deploy/rollback runbook](PILOT_DEPLOY_ROLLBACK_INCIDENT_RUNBOOK_V1.md)).

```text
pnpm --filter @workos-final/api cloud:backup
pnpm --filter @workos-final/api cloud:restore -- --backup <dir> --target <new-root>
```

```text
ONLINE_BACKUP_WITH_CONCURRENT_BUSINESS_WRITES = NOT_YET_SUPPORTED
```

A live Cloud API lease refuses backup with `cloud_runtime_active`. While backup holds the exclusive lease, API start and a second backup are refused. Per-SQLite `better-sqlite3` `.backup()` is a consistent snapshot of that one file. It is not global application consistency while the API can accept writes. V1 does not pretend otherwise.

After the API is quiesced, backup snapshots Control Plane first, reads organization / plane inventory from **that Control snapshot**, then snapshots each Operational Plane and copies documents. Backup does not invent migration IDs from source files. Every backed-up plane must match the current supported schema. Restore validates Control and Operational migration ledgers against the current supported schema **before** any automatic migration can modify a restored database. Incompatible backups fail closed with `schema_mismatch`.

```text
RESTORE_SUPPORTED_SCHEMA = CURRENT_SUPPORTED_SCHEMA
```

Restore writes only to a new isolated root. Artifact paths must resolve inside the backup directory. The restore target must not equal, contain, or be nested inside the source Cloud root or the backup artifact directory. The target must be absent or an empty real directory. A symbolic link or directory junction is refused with `restore_target_not_empty`, including when it points at an empty directory and when its referent is missing. The link is left in place and its referent is not modified. Restore repeats that directory-entry check immediately before it publishes the validated staging directory. The check does not make the publish atomic against a concurrent filesystem change. Any other pre-existing content is refused with `restore_target_not_empty` before anything is written. A target nested inside a recognizable WorkOS storage root is refused with `restore_target_not_isolated` even when `WORKOS_CLOUD_ROOT` is not set. A directory is recognizable when it contains `control/control-plane.sqlite`, `ops/runtime-lease.json`, an `organizations` entry, or a root-level `product-system.sqlite`. The `organizations` entry and the root-level `product-system.sqlite` use the same presence checks as business-storage classification. A `control/` directory whose `control-plane.sqlite` file is missing is not a marker by itself. Restore prepares and validates the data in its own staging directory next to the target and moves it into place only after validation; on failure it removes only that staging directory. An empty intermediate parent that this restore created for an absent nested target may remain after failure. That leftover is accepted and is not removed recursively. A restore process killed mid-copy can leave a `.<target>.restore-<id>` staging directory, which is safe to delete.

Offsite vendor upload is a reserved future seam. This V1 destination is a local `WORKOS_BACKUP_ROOT`.

## Security

Preserved:

- HttpOnly Cloud session cookie and HttpOnly operator session cookie
- Secure on both cookies when the public origin is HTTPS
- SameSite=Lax
- Logout and other cookie clears repeat those attributes, including `Secure`, so the browser actually drops the hosted cookie
- A new login revokes the session cookie presented with that request, then issues a new server-generated token
- server-side session and active organization
- membership enforcement
- operator-session clear on organization switch
- plane identity verification
- owner-write enforcement

Production Cloud mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `Origin` to match the normalized trusted origin set. An empty trusted set does not allow all origins. A browser `Sec-Fetch-Site: cross-site` mutation is refused in every runtime. A missing `Sec-Fetch-Site` stays on the origin policy.

Responses carry `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, a baseline `Content-Security-Policy` of `frame-ancestors 'none'`, and a locked `Permissions-Policy`. Production also sends `Cross-Origin-Resource-Policy: same-origin`. A handler that already set a stricter `Content-Security-Policy` keeps it. Unexpected failures return `{ error: "internal_error" }` and the process log records `request_failed` without the exception text.

The WorkOS application is the HSTS authority. When `NODE_ENV=production` and the request is known to be HTTPS through the trusted proxy / public HTTPS origin, HSTS is applied to **all** responses: `/`, static assets, and `/api/*`.

The reverse proxy must terminate TLS and forward `X-Forwarded-Proto`. Loopback HTTP is the synthetic harness. It does not set `Secure` and it does not send HSTS. A production public origin of `http://`, or an `https://` origin whose host is `localhost`, `127.0.0.1` or `::1`, fails startup. `WORKOS_DEV_OPERATOR_BYPASS=1` fails startup unless `NODE_ENV` is `development` or `test`.

```text
LOGIN_RATE_LIMIT_LIMITATION = PROCESS_LOCAL_IN_MEMORY
LOGIN_RATE_LIMIT_RESTART = CLEARED
LOGIN_RATE_LIMIT_MULTI_INSTANCE = NOT_SHARED
```

Login lockout is per email inside the API process: five failures, then sixty seconds. Production adds a second window of twenty login attempts per fifteen minutes per client address. That production window is stored in the control-plane table `access_rate_buckets` and survives a restart of the same Cloud root. Two connections to that file share the counter. The runtime lease still allows one API process, so this is not a distributed multi-instance limiter. If the table cannot be updated, the attempt is refused. The address comes from the trusted-proxy rule. A second factor is optional per account: it is required only after that account confirms enrollment. Password recovery exists as a control-plane flow; real email delivery stays off in production.

## Provisioning

Dev provision CLI remains refused when `NODE_ENV=production`.

Controlled platform operator organization provisioning is implemented through `pnpm cloud:provision-organization`. Additional Cloud users for an existing organization are added with `pnpm cloud:add-organization-user`. Those commands are platform-operator tooling. They do not add browser user creation or customer self-service onboarding UX. Documentation of these capabilities does not mean a real production organization has already been provisioned.

```text
ADDITIONAL_USER_OPERATOR_TOOLING_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
CONTROLLED_PLATFORM_OPERATOR_PROVISIONING = IMPLEMENTED
CUSTOMER_SELF_SERVICE_PROVISIONING_UX = DEFERRED
PRODUCTION_ORG_PROVISIONING_UX = DEFERRED / ADMIN_TOOLING_DEBT / NONBLOCKING
ADMIN_TOOLING_DEBT = RECORDED_NOT_IMPLEMENTED
```

Recorded deferred admin debt remains nonblocking: self-service signup, email verification, password recovery, MFA, billing/subscriptions, production organization provisioning UX, commercial onboarding automation.

Production cutover and the first real business operation remain deferred. Do not enable unrestricted customer-facing production provisioning without a later Owner GO.

## Observability

Operational logs use event names only: startup, shutdown, Control Plane open failure, migration failure, plane identity failure, backup success/failure, restore validation success/failure. They must not include passwords, session tokens, PINs, attachment bytes, or avoidable filesystem paths.

## Product identity

```text
ONE WORKOS CODEBASE
PRODUCT_MODEL = SAAS_ONLY
PRIMARY_PRODUCT_DIRECTION = SAAS
PRIMARY_PRESENTATION = UI20
PRIMARY_ACCESS = BROWSER
PRIMARY_AUTH = EMAIL_PASSWORD
PRIMARY_SESSION = SERVER_SIDE_CLOUD_SESSION
PRIMARY_TENANCY = ORGANIZATION
PRIMARY_RUNTIME = CLOUD
PRIMARY_PRODUCTION_TOPOLOGY = SAME_ORIGIN_HTTPS
ALTERNATIVE_PRODUCT_DELIVERY = NO
CLIENT_SPECIFIC_FORKS = NO
ORGANIZATION_TENANCY = PRESERVED
```

There must not be separate Cloud product code, a second customer-delivery track, or client-specific forks. Frontend, API, domain, business logic, migrations, and Product Truth stay shared. HUB MEDIA is a validation organization, not a client-specific codebase.

Normal customers use the browser SaaS product. They do not need Cursor, source access, or direct SQLite edits. Synthetic development provisioning is bootstrap tooling, not customer onboarding UX.

## Engineering synthetic reference runtime

This is local engineering infrastructure. It is not production, not real Cloud, and not Product Truth.

```text
REFERENCE_URL = http://127.0.0.1:8787
REFERENCE_PORT = 8787
REFERENCE_CLASSIFICATION = SYNTHETIC_REFERENCE
ORGANIZATION = WorkOS Test
BOOTSTRAP_POLICY = SYNTHETIC_TEST
FIXTURE_KIND = OWNER_REVIEW_V1
REAL_HUB_MEDIA = NO
REAL_CLOUD = NO
```

Default data root is user-local, outside Git/worktrees:

- Windows: `%LOCALAPPDATA%\WorkOS\reference-runtime`
- Override: `WORKOS_REFERENCE_ROOT`

The reference process does not inherit ambient `WORKOS_CLOUD_ROOT`. An existing directory with business storage but without the `SYNTHETIC_REFERENCE` marker is refused.

Engineering commands:

- `pnpm reference:start`
- `pnpm reference:status`
- `pnpm reference:restart`
- `pnpm reference:seed`
- `pnpm reference:reset`
- `pnpm reference:stop`

`reference:reset` rebuilds only the isolated synthetic reference Cloud root. It does **not** auto-claim arbitrary existing roots: the Owner-facing wrapper resolves the target path and classifies it read-only — it never writes `SYNTHETIC_REFERENCE` immediately before a wipe. Destructive reset requires prior synthetic ownership proof (a proven `SYNTHETIC_REFERENCE` marker); an absent path may be created as create-only; an existing unmarked directory — empty or nonempty — is refused and left untouched. Unmarked nonempty roots are hard-refused. It also hard-refuses production, unclassified business storage, OWNER_REVIEW_V1 planes that are not `SYNTHETIC_TEST`, and arbitrary organization id/name selectors. Narrow legacy exception: a root that already carries a valid `SYNTHETIC_REFERENCE` marker and a pre-OWNER_REVIEW_V1 synthetic identity may still be wiped and upgraded even if its plane was originally `NEW_ORGANIZATION`. Initial create/provision (`reference:start`) may establish ownership only through safe create semantics (absent path or truly empty unmarked directory). After reset, run `reference:start` then `reference:seed`.

`reference:seed` populates the deterministic Owner-review connected dataset (clients, requests, quotes, jobs, assembly E2E, planning, Atelier tasks) through canonical Cloud HTTP APIs. It does not use direct SQL insertion.

Synthetic Owner-review login (local reference root only; not production credentials):

```text
Email:         owner@workos.test
Password:      workos1234
Organization:  WorkOS Test
Also seeded:   comercial@workos.test, productie@workos.test (member)
Operator PIN:  246810 (atelier people)
```

`reference:start` and `reference:restart` always run `pnpm build` before launching a new reference process. `reference:status` does not rebuild. The launched process command line includes `--workos-reference-runtime`. `reference:stop` / `reference:restart` terminate only a recorded `SYNTHETIC_REFERENCE` process on port 8787 whose live command line contains that marker. If the command line cannot be read, or the marker is absent, the process is not killed.

Port 8787 is protected Owner reference. Generic `ports:reclaim` / `dev:canonical` must not terminate it. Automated tests use isolated non-8787 ports.
