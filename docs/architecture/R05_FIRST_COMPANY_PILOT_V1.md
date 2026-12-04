# R05 first company pilot

Functional baseline integrated on main by PR #148. This document does not authorize a real organization, a public deploy, or copying company records into Git. The designated company and the activation procedure are in R05_HUB_MEDIA_ACTIVATION_V1.md.

```text
REPOSITORY = office952/workos-po
BRANCH = feat/r05-first-real-company-pilot
BASE = 99f6344a058752a6fc4f3d0cc8a52407bebaf735
R04 = INTEGRATED_ON_MAIN (PR #147)
R05_REAL_PILOT = NOT_RUN
REAL_DATA = NO
PUBLIC_DEPLOY = NO
TARGET = R05_PILOT_ACTIVATION_READY_FOR_OWNER_REVIEW
```

The earlier validation direction was RC PUBLIMEDIA SRL / P-Media. That designation is superseded. The product stays one SaaS codebase. Nothing in the engine is named for a company.

## Readiness matrix

| Condition | Class | Pilot effect |
| --- | --- | --- |
| Organization, isolated plane, canonical migrations through control `005` and operational `055` | LOCALLY_VERIFIED | A new empty root can be prepared without a code change |
| Company identity, products, commercial policy, costs, zones, machines, people, invitations | LOCALLY_VERIFIED | Administrator uses Administrare. First organization is still created by the platform-operator CLI |
| Letters frontlit quote, freeze, acceptance, order, job, 12 operations, issue, completion | LOCALLY_VERIFIED | One executable advertising job. Production completed is not delivery |
| Issued quote unchanged after a later commercial policy and a later company identity | LOCALLY_VERIFIED | History holds |
| Second organization cannot read the first. Four roles enforced while `WORKOS_ORG_ROLES_V1=on` | LOCALLY_VERIFIED | Synthetic process only. The production default stays off |
| Simple company without people or machines reaches an accepted job. Atelier explains the missing module | LOCALLY_VERIFIED | A small company is not forced into the workshop profile |
| Incomplete cost stays `PARTIAL`. Unknown is not zero. Production and Atelier do not receive internal cost | LOCALLY_VERIFIED | |
| HTTPS public origin, real `pilot:preflight`, DNS, certificate | HOSTED_VERIFICATION_REQUIRED | Gate A remains HOLD |
| Company legal identity, real users, real rates, real machines, real catalog | COMPANY_CONFIGURATION_REQUIRED | Synthetic values are not P-Media values |
| Scoped roles on for the real deployment | OWNER_DECISION_REQUIRED | Without the flag, Comercial / Producție / Atelier separation is not in force. Single-owner operation does not need it |
| TOTP for the platform operator and the organization owner before real data | OWNER_DECISION_REQUIRED | Capability is optional. Mandatory MFA is not activated |
| Break-glass `OWNER_OUT_OF_BAND` | OWNER_DECISION_REQUIRED | Contract only. Do not confirm a platform factor until recovery codes are stored offline, or until this authority exists |
| Hosted object storage inside the application | PILOT_BLOCKER if required now | `WORKOS_OBJECT_STORAGE=hosted` fails closed. One company can keep files on the server disk |
| Real email delivery | COMMERCIAL_LAUNCH_DEBT | Assisted pilot hands the invitation link to the person. Not required to start |
| Public signup, billing | COMMERCIAL_LAUNCH_DEBT | R06 |
| Stock, scheduling, delivery, installation | COMMERCIAL_LAUNCH_DEBT | R07. Production completed stays distinct from delivery |
| PostgreSQL, Redis, Kubernetes, a second API | not recommended | The runtime contract is one Node process and SQLite on local disk |

No new product family was added. Print, lamination, totems and vehicle wrapping were not executed. The executed product is the existing frontlit plexiglass letter. ACM cassette and frontlit logo were enabled and were not carried through a second production.

## Synthetic rehearsal

Root, outside Git: `%LOCALAPPDATA%\WorkOS\R05-first-company-pilot`.

API, same origin, left running: `http://127.0.0.1:8945`.

Protected ports were not used: `5173`, `8787`, `5181`, `8912`.

Organizations:

- `WORKOS PILOT DEMO SRL` — advanced synthetic workshop.
- `WORKOS PILOT B SRL` — simple control company.

Offered products on A: `PRD-LETTERS-FRONTLIT-PLEXI-AL06`, `PRD-ACM-CASSETTE-NONE`, `PRD-LOGO-FRONTLIT-PLEXI-AL06`.

Workshop on A, created in the browser: Zonă CNC with CNC 3020 Pilot, Zonă formare profil with Formatoare profil Pilot, Masă asamblare with manual assembly and no machine. People: Ana Pilot CNC, Bogdan Pilot Profil, Carmen Pilot Montaj, Dan Pilot Electric. These names and the 25% markup, 19% VAT, and the letter price are synthetic.

Journey `e2e/pilot/pilot-journey.mjs` on this root: 214 of 214 checks passed. The finished letter job has 12 of 12 operations completed, one resolved material issue, and planned-versus-actual marked `PARTIAL`. A later policy version did not rewrite the frozen quote.

Evidence: `evidence/R05/20261203-2359-synthetic-rehearsal/`. 92 screenshots are listed with SHA-256 in `manifest.md` in that folder. The folder also contains the browser profiles used by the journey. Do not publish the folder.

Credentials stay in `pilot-e2e-secrets.json` on the synthetic root. They are not copied into Git.

## What the administrator can do

Through the existing admin, after the organization exists:

- identity, bank details, and later versions of that identity
- which existing products are offered
- markup, VAT, and the commercial approval rule
- production costs and the workshop labour rate; an unconfirmed rate is shown to the owner and is not treated as zero
- zones, machines, and capabilities
- people, skills, and operator PINs
- invitations for Comercial, Producție, and Atelier when scoped roles are on

The first organization and the platform-operator grant remain a controlled CLI. That is the assisted pilot. It is not a second configuration system. A company administrator does not need the repository, SQLite, or ProductDefinition JSON for the path above.

Suppliers, roll widths, and a full material catalog are not a separate import. Costs that exist are confirmed in Administrare. A missing cost stays unknown.

## Hosted shape for the first company

One company, few users, one API process. No PostgreSQL, Redis, or Kubernetes.

Recommended shape, not purchased:

- One Hetzner Cloud CX23 in Nuremberg or Helsinki: 2 shared vCPU, 4 GB RAM, 40 GB local NVMe, 20 TB traffic included.
- Price read from `https://www.hetzner.com/cloud/cost-optimized` on 2026-12-03: from €5.99 per month, excluding VAT, €0.0096 per hour, monthly cap. The page states the EU locations NBG1 and HEL1.
- Caddy or an equivalent reverse proxy on the same machine. TLS terminates there. The API binds to loopback. `WORKOS_PUBLIC_ORIGIN` is the `https://` origin. `WORKOS_TRUSTED_PROXIES=loopback`.
- `WORKOS_CLOUD_ROOT` on the local NVMe. Hetzner Volumes are network-attached block storage (`https://docs.hetzner.com/cloud/volumes/overview`, last change 2023-08-01). The WorkOS contract refuses SQLite on a network filesystem. The live planes stay on the instance disk.
- Quiesced backup: stop the API, backup, validate, restart. Copy the backup directory off the machine.
- Offsite copy: Hetzner Object Storage, base €6.49 per month excluding VAT, including 1 TB storage and 1 TB egress, read from `https://www.hetzner.com/storage/object-storage` on 2026-12-03. This is an operator copy of the backup directory. It is not `WORKOS_OBJECT_STORAGE=hosted`, which still fails closed.
- Confirmed recurring floor: €5.99 + €6.49 = €12.48 per month, excluding VAT. A domain name is extra and was not priced. VAT depends on the billing country. The volume €/GB figure was not stated as a number on the page fetched the same day, and the recommendation does not use a volume for the live database.
- Secrets: `WORKOS_MFA_DATA_KEY` in the process environment, not inside the cloud root and not in Git. The development key file is not the hosted key.
- Email: not purchased. Invitation links are delivered by the operator.
- Monitoring: `GET /api/health`, `GET /api/ready`, and disk space on the 40 GB disk. Rate limiting stays process-local, which matches one API instance.
- Later growth: quiesce, copy the cloud root to a larger CX. That is the migration. A second API replica is not.

## Security still required before real data

1. Owner names the host, the public origin, and the operator. Then an authorized read-only `pnpm pilot:preflight` on that root. Gate A is HOLD until then.
2. Decision on `WORKOS_ORG_ROLES_V1` for that deployment. Default remains off.
3. Decision on TOTP for the platform operator and the organization owner. Enrollment stays optional until that decision. Recovery codes are stored offline before a platform factor is confirmed.
4. `OWNER_OUT_OF_BAND` stays inactive. No bypass was added.
5. Backup root outside the cloud root, restored once into a separate non-production root, with a named owner for the cadence.
6. Application object storage stays `local` on the server disk.
7. No real customer file, mailbox, or database is read as part of setup.

## Data the company will bring later

Assisted entry through the existing screens is enough for the first company. A generic import engine was not added.

| Record | Required before first useful work | Entered through | Can wait |
| --- | --- | --- | --- |
| Legal name, CUI, address, bank | Before the first issued quote | Administrare, date firmă | Brand details |
| Owner account | At provision | Platform CLI, password set by that person | |
| Comercial, Producție, Atelier | Before those people work | Invitation when roles are on | Extra staff |
| Products offered | Before the first request | Administrare, products already in the engine | Further definitions in Product Studio |
| Markup, VAT, approval rule | Before the first price | Administrare | |
| Labour rate and the costs the quote will use | Before relying on internal cost | Administrare. Unknown stays partial | Costs for products not yet sold |
| Zones, machines, skills, PINs | Before workshop execution | Administrare | A commercial-only start, as company B showed |
| Customers and requests | At the first job | Clienți, Cereri | Historical archive |
| Documents | When the request has a drawing | The request | |

Validation already in the product: invalid IBAN is refused and the draft remains; a stale company edit returns 409; a duplicate organization name with the same owner returns the existing organization; a duplicate customer name is allowed and selection is by CUI and id.

Do not paste real rows into Git, tests, or this evidence folder.

## Runbook for the first real activation

Stop if any line is missing its own authorization.

1. Confirm `origin/main` and the candidate SHA. This candidate is not merged.
2. Create the CX23. Install Node from the version this repository already uses. Put the built `dist` and the API on the machine. Bind the API to `127.0.0.1`.
3. Set `NODE_ENV=production`, `WORKOS_CLOUD_ROOT` on the local disk, `WORKOS_BACKUP_ROOT` outside that directory, `WORKOS_PUBLIC_ORIGIN` to the HTTPS origin, `WORKOS_STATIC_ROOT` to the built frontend, `WORKOS_MFA_DATA_KEY` from a secret store. Do not set `WORKOS_DEV_OPERATOR_BYPASS`. Do not set `WORKOS_OBJECT_STORAGE=hosted`.
4. Start the process. `GET /api/ready` must be ready. Run the authorized read-only preflight. Exit 0 does not authorize the first job.
5. Provision one organization with `pnpm cloud:provision-organization` for the real company name and the real owner email. The password is entered by the owner, not stored in the ticket.
6. Owner signs in, completes date firmă, enables the products the company will sell, confirms rates, and adds zones, machines, people, and PINs. Invite the other roles only after the roles flag decision.
7. One synthetic-shaped check on that host is not a substitute for the first real job. The first real request waits for a separate Owner GO.
8. Backup after the organization exists and before the first real quote: stop, backup, copy offsite, start, restore the backup into a different root, confirm the original root was not the restore target.
9. Rollback is the previous backup restored to a new root and the proxy pointed only after that root is ready. Incident stop is: stop the API process and leave the cloud root untouched.

## Owner decisions, one package

Accepting R05 start did not accept this package.

```text
HOST = Hetzner CX23, EU, one process, local NVMe, offsite backup copy
PUBLIC_ORIGIN = named by the Owner
ORG_ROLES = off, or on for this deployment only
MFA_FOR_PRIVILEGED_ACCOUNTS = decision before real data
BREAK_GLASS = still inactive
HOSTED_APP_STORAGE = off
REAL_EMAIL = off
FIRST_REAL_JOB = separate GO after Gate A and the backup restore
RC_PUBLIMEDIA_IMPORT = not now; assisted entry of the records above
```

D-002, D-003, and D-009 were not changed.

## Product experience maturation

Local presentation work on this branch. Visual acceptance remains an Owner decision. No business rule, formula, ProductDefinition, route, or permission changed. The Owner runtime on port 8945 and its finished letter job were not reopened. Active operational states were built on a separate synthetic root, `R05-experience-qa`, through the supported pilot paths.

The earlier field measure, the closed resource-line disclosure, and the wider execution button remain. They are not this maturation. Each family below is a composition for the activity.

Company and cost. The center is a ledger of the accounts that already exist: all, materials, labor, operations and services, then “De confirmat” and “Cost lipsă” only when those gaps exist. Each account shows how many rows are confirmed, still to verify, or missing. Choosing an account opens the existing registry and the existing inspector. Missing stays a gap. No cost and no formula was invented. Date firmă still sizes a CUI, a trade-register number, and a locality short, a legal name and an IBAN medium, and the address on the value column.

Production. The situation answers, from the plan and the open issues already on the job: what is happening, how many operations are finished, what needs intervention, what is next, and whether the dossier has documents. The known economic result stays under those answers. Hours stay in their own record. Resource lines stay behind “Resurse, linie cu linie”. Partial cost stays partial. Unknown stays unknown. Production finished is not delivery. Coordination stays grouped by machine and zone. An operation already in progress is placed in “Acum pe acest utilaj sau în această zonă”. No duration and no progress percent was invented.

Atelier and execution. The operator’s floor leads with the operation in hand: “Execuți acum” when one is already started, otherwise “Poți porni”. The rest of the startable queue follows. Holds stay visible with the server reason. On the operation, Pornește, Continuă, the machine, and Finalizează sit with the next step, before quantity and consumption. Problem reporting stays on the operation and does not by itself change the operation state. Identification is unchanged.

Commercial continuity. The request opens with one object: the same client, request, product, offer, and order, using the fields the server already returns. An absent step stays “Încă neales” or “Încă nu există”. The catalog library, the product sheet, and the configurator workbench were not rebuilt.

Closed disclosures are hidden with an author style, because an author `display` on the table would otherwise override the browser’s default for a closed `details`.

The active states were captured before the readiness journey finished the same synthetic job. That journey then completed every operation. The Owner runtime on port 8945 was left running and was not the target. Visual acceptance is still the Owner’s.

## Functional UI baseline

```text
FUNCTIONAL_UI_ORGANIZATION = COMPLETED
PREMIUM_VISUAL_DESIGN = DEFERRED
DESIGN_OWNER_ACCEPTANCE = PENDING
CREATIVE_DESIGN_LAB = FUTURE_INITIATIVE
```

Verified on an isolated synthetic root at `http://127.0.0.1:8965`, after the candidate was rebuilt. The default pilot journey passed 214/214. The Date firmă composition check, which that journey does not include, passed 9/9 on the same root. The Owner runtime on port 8945 and the earlier QA runtime on port 8955 were left running.

The functional organization keeps one product. A later design pass reads these contracts and does not rebuild the engine.

```text
IDENTITY_AND_COMPANY = Administrare › Date firmă (CompanyAdminPage, seller profile)
ADMINISTRATION = AdminLayout and the existing domain map
ECONOMIC_CONFIGURATION = CostLedgerBoard selects the account; ResourcesAdminPage edits the row the server already stores
PRODUCTS_AND_RESOURCES = catalog library and the product sheet, unchanged
CLIENT_REQUEST_CONFIGURATION_OFFER_ORDER = CommercialObject on the request, then the existing ledger, configurator and quote
JOB_COORDINATION_ATELIER_EXECUTION = JobSituationBrief, JobsWorkload, AtelierPage, OperationWorkspace
FINAL_ECONOMIC_RESULT = JobEconomicsPanel, partial stays partial
BUSINESS_ENGINE = apps/api + packages/domain
PRESENTATION = src/surfaces, src/presentation, src/styles/surfaces
```

The cost accounts replace the duplicate filter chips. The situation answers stay on Situație; the operation register stays on Operații. The request chain does not repeat the row’s next action. Production finished is not delivery. Unknown cost stays unknown.
