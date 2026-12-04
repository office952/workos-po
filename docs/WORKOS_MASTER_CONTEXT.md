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

Waves 0–5 are Owner-accepted and integrated on `main` by PR #144. R01 is integrated by PR #145. R02 and R03 are integrated by PR #146. R04 is integrated by PR #147. `origin/main` is `99f6344a058752a6fc4f3d0cc8a52407bebaf735` (2026-12-03). Master Product Baseline V1 is accepted with limitations. The general audit is closed. Final visual acceptance of the R02/R03 surfaces stays a separate review from that integration. F-002, F-019 and F-020 are operated locally. F-011 is resolved and verified. The recorded 4 EUR internal figure is the sheet-material purchase line, not a full production cost. R05 has a local synthetic candidate and is not a real-company activation. Deploy, mandatory MFA, hosted object storage, scoped roles on a real organization, and a real preflight stay HOLD. D-002, D-003 and D-009 stay open.

What is in place: clients, requests, catalog templates, configurator, issued quotes, orders, jobs, execution plans, atelier, and production completion as a distinct state from delivery.

What is not certified: every route, public signup, a commercial-only lifecycle, hosted operations, billing, or WCAG for the whole app. A platform operator can provision an organization locally, and an organization can publish a definition built from the component types the engine already calculates, then sell and produce that definition. That does not mean every industrial product can be defined. Profiles for a manual workshop, several eligible resources, required material, a later-enabled capability, and an external operation have a local synthetic pass. Skill flexibility, a commercial-only lifecycle, and disabled-module history stay open decisions. That pass is not a launch certificate.

Inventory denominators, not certificates: 18 ownership zones, 32 capabilities, 43 route patterns (40 surfaces), 217 static API paths, 96 migration `CREATE TABLE` names. Business entities are not fully listed.

## Rules that need an Owner GO

Do not add a second engine, a client fork, or a component library. Do not rewrite an issued quote when formulas change. Do not treat production completed as delivered or installed. Do not deploy, migrate a real database, or write real Cloud data. This document does not authorize those actions. R04 is integrated. Real activation of the first company stays a separate Owner decision, recorded in `docs/architecture/R05_FIRST_COMPANY_PILOT_V1.md`.

## How to work

One writer for a mutable scope. Stay in the verified worktree. Prove repository, branch, and HEAD before editing. Commit and push only with an Owner GO. A green test run is not merge permission.

## QA

Fresh synthetic organizations are created only with `node scripts/pilot-e2e.mjs init --root <empty-directory>`. Init refuses a directory that is not empty, the repository, and the protected historical roots. The 2026-11-30 proof used that command, control schema `003`, organization schema `054`, and two synthetic organizations. Ports and the root folder name from that session are not permanent configuration.

Do not point that command at a reference runtime or at N-019, N-020, N-028, or N-029.

## Roadmap

| ID | Outcome | Status |
|---|---|---|
| R00 | Preserve Waves 0–5 and this baseline | This integration |
| R01 | Fix confirmed defects, starting with the atelier lane | Integrated on main by PR #145 |
| R02 | A customer admin configures without a developer | Integrated on main by PR #146 |
| R03 | Different companies by configuration, not forks | Integrated with R02 by PR #146 |
| R04 | A hosted place to run | Integrated on main by PR #147; deploy, mandatory MFA, hosted storage and a real preflight remain HOLD |
| R05 | One assisted real company | Local candidate; synthetic rehearsal passed; real activation not authorized |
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
