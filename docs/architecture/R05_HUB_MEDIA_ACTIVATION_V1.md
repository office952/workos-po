# R05 Hub Media activation readiness

Preparation only. The company is not active. This document does not authorize purchase, DNS, deployment, or a real organization write.

```text
REPOSITORY = office952/workos-po
BASELINE = 40b049e25e682abd79299e2a194102d80ba08c81
SOURCE_PR = #148
DESIGNATED_FIRST_ORGANIZATION = HUB MEDIA PRODUCTION S.R.L.
FISCAL_IDENTIFIERS = NOT_STORED_IN_GIT
VAT_STATUS = OWNER_DECLARED / NOT_INDEPENDENTLY_VERIFIED
REAL_ORGANIZATION = NOT_CREATED
HOSTED_ACTIVATION = HOLD
GATE_A = HOLD
GATE_B = HOLD
```

The earlier validation direction, RC PUBLIMEDIA, is superseded. HUB MEDIA is one WorkOS organization. Its name, prices, machines, and records stay out of the engine, seeds, and frontend.

## What is already reusable

One Node API, built frontend on the same origin, SQLite on a local disk, per-organization plane, `GET /api/health`, `GET /api/ready`, read-only `pnpm pilot:preflight`, quiesced `cloud:backup`, restore only into a new root, controlled `cloud:provision-organization`, and `cloud:add-organization-user`. Production refuses a missing, non-HTTPS, or loopback public origin, a dev operator bypass, and `WORKOS_OBJECT_STORAGE=hosted`. Files stay on the server disk. The hosted store constructor is not an application adapter.

Platform-operator bootstrap refuses `NODE_ENV=production`. Run it once, with `NODE_ENV` not production, before the production process starts. The operator account must have no organization membership. Organization provisioning is the separate production-safe command.

`WORKOS_ORG_ROLES_V1` stays off in the repository. `costs.internal.read` belongs only to the owner. Comercial, Producție, and Atelier do not receive it when the flag is on.

`OWNER_OUT_OF_BAND` is a documented contract. It is not implemented. Do not confirm a platform factor until the recovery codes are stored outside the server. There is no bypass.

## Host

One European cloud instance, local NVMe, one API process, Caddy on the same machine. Do not put the live SQLite files on a network volume. Offsite storage is a copy of a validated backup directory, not `WORKOS_OBJECT_STORAGE=hosted`.

Current public prices were read on 2026-12-04, excluding VAT. The Hetzner pricing API refused an unauthenticated read, so the figures come from the public pages.

| Item | Verified figure | Note |
| --- | --- | --- |
| CX23, if the console can order it | €5.99 / month, 2 shared vCPU, 4 GB, 40 GB NVMe, 20 TB, NBG1 or HEL1 | The cost-optimized page also marked this SKU not available |
| CPX02 | €5.49 / month, 1 vCPU, 1 GB, 20 GB NVMe, 20 TB, FSN1 or NBG1 | Too small to build and run this process |
| Object Storage base | €6.49 / month, includes 1 TB storage and 1 TB egress, FSN1, NBG1, HEL1 | Operator copy only. Not authorized yet |
| Domain, VAT, primary IPv4 | not priced here | Separate from the floor |

If CX23 can be ordered, the confirmed floor is €5.99 + €6.49 = €12.48 per month, excluding VAT, domain, and IPv4. If CX23 cannot be ordered, choose the smallest shared regular plan in NBG1 or HEL1 that has at least 4 GB RAM and 40 GB local NVMe. Do not start on the dedicated general-purpose line.

## Server activation, after a separate Owner GO

1. Order the instance in Nuremberg or Helsinki. Install Ubuntu, Node 24, and pnpm 11.15.1. Install the compiler packages `better-sqlite3` needs. Do not install Docker for WorkOS.
2. Place commit `40b049e` or a later integrated release at `/opt/workos`. Keep the previous checkout for rollback.
3. `pnpm install --frozen-lockfile` and `pnpm build`. Point `WORKOS_STATIC_ROOT` at `dist`.
4. Create the cloud root and the backup root on the local NVMe. The backup root is outside the cloud root.
5. Generate a 32-byte `WORKOS_MFA_DATA_KEY` and store it outside the cloud root and outside the backup bucket.
6. Bootstrap the platform operator with `NODE_ENV` not production: `pnpm cloud:bootstrap-platform-operator -- --root <root> --email <operator> --confirm-platform-bootstrap --password-stdin`. The person types the password. It is not written in a ticket.
7. Create the user `workos`. Install `deploy/workos-api.service` and `deploy/Caddyfile.example`. The unit starts `apps/api/node_modules/.bin/tsx`, so Node is the main process and SIGTERM reaches the lease release. `/etc/workos/workos.env` is mode 0640 and readable by that user. The cloud root and the backup root are mode 0700 and owned by `workos`. Bind the API to `127.0.0.1`. Set `WORKOS_TRUSTED_PROXIES=loopback`. Caddy replaces `X-Forwarded-For` with the client it accepted. The public origin is `https://` with no path.
8. Start the service. `GET /api/ready` must be ready. Run the authorized read-only `pnpm pilot:preflight`. Exit 0 does not open Gate A by itself.
9. Prove SIGTERM releases `ops/runtime-lease.json` on this host. That proof is still missing.
10. Run `deploy/quiesced-backup.sh`, copy the validated directory offsite only after a separate authorization, then restore that backup into a different non-production root.

## Organization onboarding, after a separate write GO

The administrator uses the browser after the organization exists. The CLI is only the platform step.

1. `pnpm cloud:provision-organization -- --root <root> --org "<legal name>" --email <owner> --intent NEW_ORGANIZATION --confirm-controlled-provision --password-stdin`
2. Owner signs in. Turn on `WORKOS_ORG_ROLES_V1=on` for this host only if Comercial, Producție, and Atelier will be separate people. Leave the repository default off.
3. Owner enrolls TOTP and stores the eight recovery codes offline before any real record.
4. Date firmă: legal name, CUI, trade register, address, VAT treatment, and bank details the Owner supplies. Invalid IBAN is refused.
5. Commercial policy: markup, VAT, approval rule. Do not copy synthetic pilot rates.
6. Enable only the products this company will sell.
7. Confirm the costs those products use. Unknown stays unknown.
8. Zones, machines, people, skills, and PINs, only when workshop execution is needed.
9. Invitations for the other roles. The invitation link is handed over by the operator. Real email stays off.
10. The first real request waits for its own GO. Do not create a fictional job in the real organization.

## Backup proposal

Daily quiesced backup during a named window. The script starts the service again if the copy or the hash check fails. Keep 7 validated local backups. Keep 4 weekly copies offsite after the copy is authorized. The MFA key is stored separately from the backup bucket. A monthly restore goes to a new root and the live root stays untouched. Retention deletion is not automatic until the host stop is verified.

## Gate A and Gate B

Gate A stays HOLD until the Owner names the host, the public origin, and the operator, and authorizes the read-only preflight on that root.

Gate B stays HOLD. The synthetic recovery drill exists. The real-environment drill, the accepted deploy runbook, backup ownership, the real organization, and the first real job do not.

```text
HOSTED_ACTIVATION = HOLD
REAL_COMPANY_PILOT = NOT_STARTED
REAL_DATA = NO
```
