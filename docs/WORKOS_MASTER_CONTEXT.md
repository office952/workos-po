# WorkOS master context

Map for a new session. Detail lives in `docs/ROADMAP.md` and `docs/governance/WORKOS_BASELINE_REGISTER_V1.md`. This file is not a second product truth.

## Product

WorkOS is one browser product for an organization that sells and produces physical work. The first validation domain is advertising production. That domain does not hard-code one company as the universal model.

```text
PRODUCT_MODEL = SAAS_ONLY
PRIMARY_DELIVERY = BROWSER
PRIMARY_RUNTIME = HOSTED_CLOUD
PRIMARY_TENANCY = ORGANIZATION
ONE_CODEBASE = YES
ONE_BUSINESS_ENGINE = YES
NO_CLIENT_CODE_FORK = YES
```

Canonical repository: `office952/workos-po`. Presentation is the root frontend. Business rules live in `apps/api` and `packages/domain`. Real customer data stays outside Git.

Local ports and synthetic roots are engineering infrastructure, not a second way to sell the product.

## State

Waves 0–5 are Owner-accepted as local work and are consolidated on `feat/canonical-foundation-wave-0`. Master Product Baseline V1 is accepted with limitations. The general audit is closed. `origin/main` at the baseline was `d0ea8e9d564fb433118e0d8c72f7c072bad5c037`. Merge is a separate Owner GO.

What is in place: clients, requests, catalog templates, configurator, issued quotes, orders, jobs, execution plans, atelier, and production completion as a distinct state from delivery.

What is not certified: every route, all eight company profiles, customer self-provisioning, hosted operations, billing, or WCAG for the whole app.

Inventory denominators, not certificates: 18 ownership zones, 32 capabilities, 43 route patterns (40 surfaces), 217 static API paths, 96 migration `CREATE TABLE` names. Business entities are not fully listed.

## Rules that need an Owner GO

Do not add a second engine, a client fork, or a component library. Do not rewrite an issued quote when formulas change. Do not treat production completed as delivered or installed. Do not deploy, migrate a real database, or write real Cloud data. Do not start R01 from this document.

## How to work

One writer for a mutable scope. Stay in the verified worktree. Prove repository, branch, and HEAD before editing. Commit and push only with an Owner GO. A green test run is not merge permission.

## QA

Fresh synthetic organizations are created only with `node scripts/pilot-e2e.mjs init --root <empty-directory>`. Init refuses a directory that is not empty, the repository, and the protected historical roots. The 2026-11-30 proof used that command, control schema `003`, organization schema `054`, and two synthetic organizations. Ports and the root folder name from that session are not permanent configuration.

Do not point that command at a reference runtime or at N-019, N-020, N-028, or N-029.

## Roadmap

| ID | Outcome | Status |
|---|---|---|
| R00 | Preserve Waves 0–5 and this baseline | This integration |
| R01 | Fix confirmed defects, starting with the atelier lane | Proposed, not authorized |
| R02 | A customer admin configures without a developer | Proposed |
| R03 | Different companies by configuration, not forks | Proposed |
| R04 | A hosted place to run | Proposed; preparation may later run beside R02 |
| R05 | One assisted real company | Not authorized |
| R06 | An independent paying customer | Not authorized |
| R07 | Stock, time, delivery, installation | Not in the launch path |

Critical path to a real pilot: R00, then R01, then a safety slice of R04, then R05. Critical path to an independent customer adds R02 and an explicit charging decision.

## Evidence packs

Git does not store the packs. Identifiers:

- `20261130-142337-wave-5-integrated-production-experience`
- `20261130-194645-workos-master-product-baseline-v1`
- `20261130-200458-workos-master-product-baseline-v1-closure`
- `20261130-211200-runtime-addendum`

Open checks and finding IDs F-001 through F-021 are in the baseline register.
