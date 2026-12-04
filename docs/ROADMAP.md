# WorkOS PO roadmap

Living program authority for `office952/workos-po`.

This file is not a worklog and not an implementation plan.

```text
CANONICAL_PRODUCT_REPOSITORY = office952/workos-po
NO PARTIAL PRODUCTION CUTOVER
NO PARALLEL PRODUCT TRUTH
```

## Current status (2026-12-03, R05 local candidate)

R00 is integrated on `main` by PR #144. R01 is integrated on `main` by PR #145. R02 and R03 are integrated on `main` by PR #146. R04 is integrated on `main` by PR #147. `origin/main` is `99f6344a058752a6fc4f3d0cc8a52407bebaf735`. R05 is a local candidate on `feat/r05-first-real-company-pilot` at that same SHA, plus the documents in this candidate. The synthetic rehearsal passed. It is not a real-company pilot, not a public deploy, and not integrated.

```text
MAIN = 99f6344a058752a6fc4f3d0cc8a52407bebaf735
R00 = INTEGRATED_ON_MAIN (PR #144)
R01 = INTEGRATED_ON_MAIN (PR #145)
R02_R03 = INTEGRATED_ON_MAIN (PR #146)
R04 = INTEGRATED_ON_MAIN (PR #147)
R04_MANDATORY_MFA_HOSTED_STORAGE_REAL_PREFLIGHT_DEPLOY = HOLD
R05 = FIRST_REAL_COMPANY_PILOT / LOCAL_CANDIDATE / SYNTHETIC_REHEARSAL_PASS / REAL_ACTIVATION_NOT_AUTHORIZED
R06 = COMMERCIAL_LAUNCH / NOT_AUTHORIZED
R07 = PRODUCT_EXPANSION / NOT_AUTHORIZED
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
REAL_DATA = NO
```

Detail of the candidate: `docs/architecture/R05_FIRST_COMPANY_PILOT_V1.md`. Gate A and Gate B stay HOLD. The block below is the record from earlier on 2026-12-03, before R04 was recorded as merged. Its statement that R04 is still in implementation is superseded by this block.

## Previous status (2026-12-03, before the R04 merge record)

R00 is integrated on `main` by PR #144. R01 is integrated on `main` by PR #145. R02 and R03 are integrated on `main` by PR #146. The merge commit is `775afd070f05953f8f62222b19c23cfa6d4f74c9`. R04 implementation is authorized on `feat/r04-saas-production-foundation`. The local candidate covers the security foundation and the authorized operational domains. It does not deploy, turn on MFA, attach hosted object storage, enable scoped roles by default, or run a real preflight.

```text
MAIN = 775afd070f05953f8f62222b19c23cfa6d4f74c9
R00 = INTEGRATED_ON_MAIN
R01 = INTEGRATED_ON_MAIN
R02_R03 = INTEGRATED_ON_MAIN (PR #146)
R04 = SAAS_PRODUCTION_FOUNDATION / SECURITY_FOUNDATION_IN_IMPLEMENTATION
R04_DEPLOY_MFA_HOSTED_STORAGE = HOLD
R05 = FIRST_REAL_COMPANY_PILOT / NOT_AUTHORIZED
R06 = COMMERCIAL_LAUNCH / NOT_AUTHORIZED
R07 = PRODUCT_EXPANSION / NOT_AUTHORIZED
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
```

The 2026-12-01 block below is that date's record. Its statements that R02/R03 are not integrated, and that R04 is not authorized, are superseded by the blocks above.

## Previous status (2026-12-01)

R00 is integrated on `main` by PR #144. R01 is integrated on `main` by PR #145. The merge commit is `7ce024ce8c3214f54ff2007c39333288577d756e`. R02 and R03 are published together on `feat/autonomous-business-platform` for independent review and are not integrated. Acceptance of Waves 0–5 and Master Product Baseline V1 stays limited as recorded on 2026-11-30. This is not production certification, not a real-company pilot, and not SaaS launch.

```text
MAIN = 7ce024ce8c3214f54ff2007c39333288577d756e
WAVES_0_5 = OWNER_ACCEPTED / INTEGRATED_ON_MAIN (PR #144)
MASTER_PRODUCT_BASELINE_V1 = OWNER_ACCEPTED_WITH_LIMITATIONS
GENERAL_AUDIT_PHASE = CLOSED_WITH_LIMITATIONS
R00 = INTEGRATED_ON_MAIN
R01 = INTEGRATED_ON_MAIN
R02_R03 = PUBLISHED_FOR_INDEPENDENT_REVIEW / NOT_INTEGRATED / VISUAL_ACCEPTANCE_OPEN
R04_PLAN = PREPARED / IMPLEMENTATION_NOT_AUTHORIZED
R04 = SAAS_PRODUCTION_FOUNDATION / NOT_AUTHORIZED
R05 = FIRST_REAL_COMPANY_PILOT / NOT_AUTHORIZED
R06 = COMMERCIAL_LAUNCH / NOT_AUTHORIZED
R07 = PRODUCT_EXPANSION / NOT_AUTHORIZED
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
MERGE = NO
```

R02 and R03 stay one vertical on `feat/autonomous-business-platform` and are not integrated on main. A platform operator, distinct from an organization role, can provision an organization in the product. That organization published a flat Forex panel through the studio and carried it through configuration, quote, acceptance, order, execution and production completion. The issued quote was not rewritten when the definition gained a later version. Sheet cutting now freezes the material the component calculation already required, so a required material check can block that operation until the material is confirmed. Public signup, billing, hosted TLS, a commercial-only lifecycle, and a claim that any industrial product can be defined stay outside this execution. The local Pilot Readiness journey on this candidate passed 214 of 214 checks. F-002, F-019 and F-020 are operated locally. F-011 is resolved and verified. The Owner accepted continuation on the current functional and structural direction. Final visual acceptance stays open, and the same pages were not rebuilt again. On 2026-12-01 the closure suite passed: domain 981 of 981, API 879 passed and 1 skipped, frontend 1505 of 1505. The 4 EUR figure is the Forex sheet purchase line, not labor, machine time, waste, or a full production cost. Cutting on an active workcenter with no machine, and the changed canonical quote fingerprints, are explained in `docs/architecture/PLATFORM_AND_PRODUCT_DEFINITIONS_V1.md`. An organization definition can select only component types the engine already calculates. R04 has a preparation plan and no implementation: `docs/architecture/R04_CONTINUATION_PLAN_V1.md`. Skill flexibility (D-002), a commercial-only lifecycle (D-003) and disabled-module history (D-009) stay open decisions.

## Previous status (2026-11-30)

Owner accepted Waves 0–5 locally and accepted Master Product Baseline V1 with the limitations recorded in `docs/WORKOS_MASTER_CONTEXT.md` and `docs/governance/WORKOS_BASELINE_REGISTER_V1.md`. Acceptance is not production certification, not a real-company pilot, and not SaaS launch. At that date `origin/main` was still `d0ea8e9d564fb433118e0d8c72f7c072bad5c037` until PR #144 merged.

```text
MAIN = d0ea8e9d564fb433118e0d8c72f7c072bad5c037
WAVES_0_5 = OWNER_ACCEPTED_LOCAL / CONSOLIDATED_ON_FEATURE_BRANCH
MASTER_PRODUCT_BASELINE_V1 = OWNER_ACCEPTED_WITH_LIMITATIONS
GENERAL_AUDIT_PHASE = CLOSED_WITH_LIMITATIONS
R00 = CANONICAL_BASELINE_AND_PRESERVATION
R01 = PRODUCT_STABILIZATION / PROPOSED / NOT_AUTHORIZED
R02 = CUSTOMER_AUTONOMY / PROPOSED / NOT_AUTHORIZED
R03 = SMART_MODULARITY / PROPOSED / NOT_AUTHORIZED
R04 = SAAS_PRODUCTION_FOUNDATION / PROPOSED / NOT_AUTHORIZED
R05 = FIRST_REAL_COMPANY_PILOT / NOT_AUTHORIZED
R06 = COMMERCIAL_LAUNCH / NOT_AUTHORIZED
R07 = PRODUCT_EXPANSION / NOT_AUTHORIZED
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
NEXT_IMPLEMENTATION = HOLD
```

The 2026-11-28 block below is that date's record. Its line `OWNER_ACCEPTANCE_NOT_RECORDED` for Wave 0 is superseded by this block. It is not deleted.

Counts from the baseline, with their denominators. They are an inventory, not a certificate:

- 18 domain ownership zones.
- 32 classified capabilities.
- 43 frontend route patterns, of which 40 are functional surfaces.
- 217 static API method-and-path registrations. Authorization was not reviewed on each one.
- 96 `CREATE TABLE` names in migrations, including historical names. Business entities were not fully enumerated.
- 28 routes opened on a fresh synthetic runtime (2026-11-30 addendum). This does not add to the 6 earlier operational captures without checking overlap, and it is not full E2E.
- Eight company profiles were not fully demonstrated.
- Security and hosted SaaS operations remain partial.

On that date the next proposed initiative was R01, and it had not started. Open checks transferred to R01–R04 are listed in the baseline register.

## Previous status (2026-11-28)

Last verified `origin/main` on that date: `d0ea8e9d564fb433118e0d8c72f7c072bad5c037` (PR #143 merge, 2026-11-24). The 2026-11-16 block below is that date's record. Integration is not Owner acceptance.

```text
MAIN = d0ea8e9d564fb433118e0d8c72f7c072bad5c037
SCHEMA_ORGANIZATION_PLANE_LAST = 054_commercial_continuity_v2
ORGANIZATION_ACCESS_V1 = INTEGRATED_ON_MAIN (PR #134) / OFF_BY_DEFAULT (WORKOS_ORG_ROLES_V1 != on)
ORGANIZATION_ACCESS_V1_REAL_ENABLEMENT = HOLD / OWNER_GO_REQUIRED
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
CANONICAL_FOUNDATION_WAVE_0 = IMPLEMENTED_LOCAL / NOT_INTEGRATED / OWNER_ACCEPTANCE_NOT_RECORDED
BLOCK_1 = Canonical Foundation (this wave; local, not merged)
BLOCK_2 = Visual Foundation and Product System (IMPLEMENTED_LOCAL / NOT_INTEGRATED / OWNER_ACCEPTANCE_NOT_RECORDED)
BLOCK_3 = Business Experience Integration (PLANNED)
BLOCK_4 = Integrated Product Verification (PLANNED)
WAVE_7_EXTRA_CAPABILITIES = SEPARATE / NOT_STARTED
```

Integrated on `main` after the 2026-11-16 block (first-parent merges through #143):

| PR | Scope | State on main |
| --- | --- | --- |
| #136 | Commercial and financial control, migration 053 | Integrated. Owner visual acceptance was pending at merge. |
| #137 | Commercial role clarity | Integrated. |
| #138 | Start focus and operational flow | Integrated. |
| #139 | Assembly supervision coherence | Integrated. |
| #140 | V8 G1–G3 correction | Integrated. |
| #141 | Commercial continuity V2, migration 054 | Integrated. |
| #142 | Commercial assembly continuity | Integrated. |
| #143 | Commercial coherence | Integrated. `HEAD` of verified `main`. |

`ADMIN_TOOLING_DEBT` stays recorded and unimplemented: organization provisioning and the first owner CLI, adding a user outside invitation, scoped-role activation by `WORKOS_ORG_ROLES_V1`, product templates in domain code, the process catalog, the role-capability matrix, owner-review scripts, and inventory API without a stock UI. None of these become UI in this wave.

Held for a later investigation, not changed here: issued-variant `confirmationValid`, historical formula provenance, mathematical explanation parentheses, constant units, approval trace inside a frozen quote, `FrozenResourceDemand` type, and the start of a QC attempt. Snapshots are not rewritten. Issued quotes are not recalculated with current rules.

Scoped roles remain off unless `WORKOS_ORG_ROLES_V1` is explicitly on. Turning that flag on for a hosted organization needs a separate Owner GO. Synthetic tests may set it on an isolated database.

## Previous status (2026-11-16)

Last verified `main` on that date: `68a2ef9fbcff61946d4d0ce2187773b7262cbe45` (PR #135 merge, 2026-11-16). This block was current on that date. The 2026-11-28 block above replaces it. Integration is not Owner acceptance; acceptance is recorded per PR.

```text
MAIN = 68a2ef9fbcff61946d4d0ce2187773b7262cbe45
ORGANIZATION_ACCESS_V1 = INTEGRATED_ON_MAIN (PR #134) / OFF_BY_DEFAULT (WORKOS_ORG_ROLES_V1 != on)
ORGANIZATION_ACCESS_V1_REAL_ENABLEMENT = HOLD / OWNER_GO_REQUIRED
V4_ASSEMBLY_PRODUCTION_EIC = INTEGRATED_ON_MAIN (PR #76, bdf6904, 2026-10-14)
ASSEMBLY_QUOTE_PDF = INTEGRATED_ON_MAIN (PR #71)
SCHEMA_CONTROL_PLANE_LAST = 003_organization_access_v1
SCHEMA_ORGANIZATION_PLANE_LAST = 052_execution_issue_lifecycle (52 migrations)
MIGRATIONS_041_052_AND_CONTROL_003_REAL_APPLICATION = HOLD / SEPARATE_APPROVED_PROCEDURE_REQUIRED
PILOT_READINESS_E2E_V1 = INTEGRATED_ON_MAIN (PR #135, 68a2ef9) / OWNER_ACCEPTANCE_NOT_RECORDED
COMMERCIAL_FINANCIAL_CONTROL_V1 = IMPLEMENTED_LOCAL_IN_REVIEW (feat/commercial-financial-control-v1, migration 053) / OWNER_VISUAL_ACCEPTANCE_PENDING / NOT_INTEGRATED
SCHEMA_ORGANIZATION_PLANE_CANDIDATE = 053_commercial_financial_control (branch only; real application HOLD)
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
CUTOVER = HOLD
REAL_CLOUD_WRITE = HOLD
REAL_DB_WRITE = HOLD
FIRST_REAL_BUSINESS_OPERATION = HOLD / NOT_AUTHORIZED
```

Integrated on `main` since R-005 (first-parent merges):

| PR | Scope | Merge commit |
| --- | --- | --- |
| #113 | WorkOS-N UI/UX governance alignment | `5466191` |
| #114 | N-010 job sheet UX correction | `5ccb7d7` |
| #97 | N-019 synthetic demo atelier recovery | `bb44f3c` |
| #115 | GitHub-primary traceability, Notion optional | `f3db23f` |
| #116 | WorkOS Verify actions pinned to commit SHAs | `49ad98f` |
| #117 | Unified accepted-offer production journey | `3e1ad1f` |
| #123 | W3 commercial closure E2E (migration 051) | `d00447d` |
| #124 | Commercial journey clarity V1 | `f484c99` |
| #125 | Operational Issue Visibility V1 (migration 052) | `84fe236` |
| #126 | Catalog V2 unified dossier | `bbf139c` |
| #127 | Requests focus restoration test sync | `4a1ea3a` |
| #128 | Catalog V2 concept C inspector | `ee33746` |
| #129 | Configurator continuity V1 | `54ca652` |
| #130 | Configurator mobile action bar fix | `01d1a78` |
| #131 | SaaS completion | `6fbadee` |
| #132 | Product configuration cost usability V1 | `98b8616` |
| #133 | Administration variant B and safe draft flows | `0b8a511` |
| #134 | Organization Access V1 (roles, invitations, account security; control migration 003) | `bc5c778` |
| #135 | Pilot Readiness E2E V1 (synthetic N-029, browser journey, CI job) | `68a2ef9` |

### Commercial & Financial Control V1 — IMPLEMENTED_LOCAL_IN_REVIEW (2026-11-16)

Owner GO for one consolidated wave on `feat/commercial-financial-control-v1` from `68a2ef9`:
- organization offering policy (Owner-only by default, autonomous Comercial, or approval rules entered by the Owner);
- price exception approvals bound to the exact configuration and price;
- the Comercial decides the request outcome;
- AUD-PRICING-002 acceptance with an explicit Owner exception;
- versioned, validated company identity, with the real identifiers removed from code;
- Owner-only planned vs operational view on the job sheet.

One additive organization-plane migration, 053 (synthetic only). No formula change. Contract: [Commercial & Financial Control V1](architecture/COMMERCIAL_FINANCIAL_CONTROL_V1.md). Design dependency: WorkOS-N frames not yet drawn; Owner visual acceptance pending. Not authorized: merge, deploy, real data, real migration.

### Pilot Readiness E2E V1 — INTEGRATED_ON_MAIN (PR #135, 2026-11-16)

Owner GO for one synthetic implementation wave on branch `feat/pilot-readiness-e2e-v1` from `bc5c778`. Persistent synthetic environment N-029 (`%LOCALAPPDATA%\WorkOS\N-029_PILOT_READINESS_E2E`, outside Git), launcher with location/ownership guards, a browser journey from a new company to a finished job with the four roles, a multi-organization user, isolation, sessions, modularity, restart and backup/restore into a separate root, and a CI job running the same chain on a fresh temporary root. No business formula, pricing, permission or schema change. Details: [gate](PILOT_READINESS_GATE_V1.md#pilot-readiness-e2e-v1-synthetic-2026-11-16), [runbook](PILOT_SYNTHETIC_RUNBOOK_V1.md). Not authorized: merge, deploy, real data. Owner acceptance: PENDING.

## PILOT-0 truth and readiness (2026-10-14 record)

Living status as of 2026-10-14. Verified `main` on that date is `162e98a5470211dc62cce6198e8cc58593fae158` (PR #75 merge); WorkOS Verify succeeded on that push. Later sections are historical records unless they say otherwise. Merge alone is never Owner acceptance. Current `main` after the R-005 integration is the 2026-11-01 note below.

### UI/UX design workspace — Owner update (2026-10-31)

Owner designated **WorkOS-N**, Figma file `rM71g74Ph0mkAjAtWuLahy`, as the single active UI/UX design workspace for WorkOS. Design-first for substantial UI/UX changes; reuse existing Figma pages, frames and components rather than starting new files or pages. Individual frames require scoped Owner acceptance; all previous visual prescriptions remain retired. The engine remains Product Truth and the root frontend remains the implementation. See `docs/architecture/WORKOS_UIUX_AUTHORITY_CURRENT.md` and [Owner decision](https://app.notion.com/p/40a8ea98e40f8165b7d7e7df523d805a). This policy decision does not change pilot/production readiness or authorize a new implementation wave.

### R-005 client work memory — integrated on main (PR #112, 2026-11-01)

PR #112 is integrated. Merge commit `094ad65405c24738b223925c741ed6a91bcb7721` brings `main` forward from `76adc8c068c6c4a1811d0fbcc22f3a0d68f1af8b` with published UX-FINAL `afff315fb4fda98c8f7d062e3538fb31fd3b3970`. WorkOS Verify passed on that UX-FINAL commit. N-028 browser evidence is `E2E_PARTIAL`, not `NOT_YET_RUN`. Parallel revisions have no compatible browser fixture. Organization isolation was not demonstrated end to end. Production deployment stays unauthorized. The 2026-10-14 status block remains that date's record.

### UI/UX authority (2026-10-16; historical, superseded in its no-Figma-workspace aspect)

Owner decision: Figma is not the current UI/UX authority. Product Truth stays in the engine. Experience work starts from the operator's task, explicit Owner direction, and verification in the running application. Policy: `docs/architecture/WORKOS_UIUX_AUTHORITY_CURRENT.md`.

`docs/FIGMA_AUTHORITY.md` and `docs/architecture/WORKOS_VISUAL_LANGUAGE_CANON_V1.md` remain historical provenance. Modular CSS ownership stays in `docs/architecture/WORKOS_UI_STYLE_ARCHITECTURE_V1.md`.

N-009 (PR #85, integrated on 2026-10-22) keeps a missing-material check as an advisory warning while Material Readiness is disabled. A replenishment signal does not require a purchase quantity. This note does not rewrite the milestone history below.

```text
CURRENT_MILESTONE = PILOT-0_TRUTH_AND_READINESS
MAIN = 162e98a5470211dc62cce6198e8cc58593fae158
SYNTHETIC_OPERATOR_RECOVERY_DRILL = EXECUTED / PASS / OWNER_ACCEPTANCE_PENDING
DEPLOY_ROLLBACK_INCIDENT_RUNBOOK = TEMPLATE / NOT_EXECUTED / NOT_ACCEPTED
REAL_ENVIRONMENT_PREFLIGHT = NOT_RUN / TARGET_NOT_IDENTIFIED
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
CUTOVER = HOLD
REAL_CLOUD_WRITE = HOLD
REAL_DB_WRITE = HOLD
FIRST_REAL_BUSINESS_OPERATION = HOLD / NOT_AUTHORIZED
ASSEMBLY_PRODUCTION_EIC = PARTIAL on main; V4 candidate below / NOT_MERGED
ASSEMBLY_QUOTE_PDF = INTEGRATED (PR #71) / OWNER_ACCEPTANCE_NOT_RECORDED
ASSEMBLY_COMMERCIAL_ACCEPTANCE_V2 = INTEGRATED (PR #74) / OWNER_ACCEPTANCE_NOT_RECORDED
V3_REQUEST_QUOTE_CUSTOMER_COHERENCE = INTEGRATED (PR #75) / OWNER_ACCEPTANCE_NOT_RECORDED
V4_ASSEMBLY_PRODUCTION_EIC = CANDIDATE / NOT_MERGED / OWNER_ACCEPTANCE_NOT_RECORDED
MIGRATION_041_REAL_APPLICATION = HOLD / SEPARATE_APPROVED_PROCEDURE_REQUIRED
PILOT_GATE_A = HOLD
PILOT_GATE_B = HOLD
```

### Integrated chain #85 → #95 (2026-10-22)

Owner GO for the whole chain ([N-014](https://app.notion.com/p/4018ea98e40f815c8fe6cef6778ef632)). Merge commits only, in order; each PR was retargeted to `main` after its predecessor, and WorkOS Verify passed on the PR against the current `main` and again on `main` after the merge. Source branches are kept. Integration is not Owner acceptance: N-012 and N-013 were accepted earlier; the other records stay PENDING.

| PR | Record | Merge commit |
| --- | --- | --- |
| #85 | N-009 | `0ec579d8f40317645fb85f3ff7867ab44fc4d497` |
| #87 | N-015 | `cda58300a6d755b210d4007ccc3559fff70db900` |
| #89 | N-010 | `a1e946628f87b22d3cd940b8eebc660f4f1a9d19` |
| #90 | R-002 | `f5053c3995b65ec05bc44dada54ede49a40e1d6b` |
| #91 | N-016 | `37597fe4a5338cc63f8f6b22294df383cec772d9` |
| #92 | N-017 | `3b1e00293a023f3ace843e44273ee754f6abc498` |
| #93 | N-011 | `f9093e26a5925f1033869a9dfc94d7948da5e0e7` |
| #94 | N-012 | `a54599abbde47f7751ba94efd6f4c8260a423de6` |
| #95 | N-013 | `67c02b3a0cd1a86ebe70cb01775a25b7d3a0d71b` |

The tree at `67c02b3` equals the audited result: `60d1ab2` plus the reviewed migration 043 fix. Migration 043 compatibility (N-014): an earlier 042 draft stored `requested_quantity` without a ceiling, so 043 now admits every stored quantity (NULL stays unspecified, zero is rejected) and two triggers keep the 1000000000 ceiling for new or changed quantities; the runner is unchanged. Migrations 042–046 have run only on synthetic databases.

```text
MIGRATIONS_042_046_REAL_APPLICATION = HOLD / SEPARATE_APPROVED_PROCEDURE_REQUIRED
DEPLOY_PRODUCTION = HOLD / NOT_AUTHORIZED
```

### Sigla clientului — follow-up vizual N-024 — IMPLEMENTED_LOCAL_IN_REVIEW (2026-10-27)

Owner GO for a local, frontend-only correction ([N-024](https://app.notion.com/p/4068ea98e40f810ea8cac9c7a97827e3)) on branch `feat/customer-logo-visual-followup` from `origin/main` `deee749` (N-023 merged by PR #102). The `ClientMark` plate is now one warm mid-neutral (`#8c8780`) in Lumină and Noapte, with an edge and a faint inner ring, so white logos on a transparent background stay visible (about 3.6:1) as well as black ones (about 5:1); the light plate hid white logos. One treatment for the register, card, header, compact band and the logo dialog. The image is never recoloured, inverted, cropped or processed; `object-fit: contain` and the monogram fallback are unchanged; logos whose colours sit near the plate's tone can still read weakly. On the phone (< 768 px) the header now shows the 44 px mark beside the name; the sticky "Secțiunea · Schimbă" bar stays without it. No API, schema, migration or dependency change. Not authorized: commit, push, PR, merge, deploy. Owner acceptance: PENDING.

### Sigla clientului V1 N-023 — IMPLEMENTED_LOCAL_IN_REVIEW (2026-10-27)

Owner GO for a local implementation ([N-023](https://app.notion.com/p/4068ea98e40f81009f27f216af919eb1)), on branch `feat/customer-logo` from `origin/main` `d65bef1`. An authorized user opens the client page, „Alte acțiuni” → „Sigla clientului”, chooses a PNG, JPEG or WebP file (≤ 2 MB, ≤ 4096 px per side), sees it as the product will show it and confirms; can replace it, go back to the monogram, cancel an unsaved choice, retry after an error and resolve a revision conflict without losing the chosen file. The logo is optional, belongs to one customer of one organization, is never a PHOTO, a dossier document, a Catalog product or a production artwork, and never changes quotes, orders or accepted snapshots. Additive migration `049_customer_logo.sql` (table `customer_logo_revisions`) keeps every revision (going back to the monogram is a revision without a file); files reuse the customer's document storage (`writeScopedDocumentBytes`, `documents/customers/<id>/logo`). Changes are a revision compare-and-swap (`409 stale_revision`), logged as `CUSTOMER_LOGO_SET` / `CUSTOMER_LOGO_CLEARED`; new permission `editLogo` (owner, member). One reusable `ClientMark` shows the logo or the monogram in the Clienți register, the card, the header and the compact band; the register reads every logo in one query. Contract: `docs/architecture/CUSTOMER_DOSSIER_N020.md` § N-023. Automatic import from a website: NOT IMPLEMENTED (separate future stage). Migration 049 ran only on isolated synthetic databases. Not authorized: real data, real migration, Figma, new dependencies, commit, push, PR, merge, deploy.

### Calendar pentru „Termen” N-022 — IMPLEMENTED_LOCAL_IN_REVIEW (2026-10-27)

Owner GO for a local implementation ([N-022](https://app.notion.com/p/4058ea98e40f8127a94eea0b3401bd96)), on branch `feat/job-deadline-calendar` from `origin/main` `a59db68`. In the job sheet (Date lucrare › Prioritatea și termenul), „Termen” is now the browser's own date control (`input type="date"`) with a „Calendar” button that opens its picker (also by keyboard) and „Fără termen”. A hint names the chosen day in Romanian („Termen ales: sâmbătă, 5 decembrie 2026.”). The value stays `YYYY-MM-DD` or `null`; choosing a day only changes the draft, saving stays explicit through `patchJobPlanning`, and the N-018 unsaved-changes guard covers it. A half-typed date is reported as incomplete and cannot be saved, so it is never taken for "no deadline". Frontend only: no API, schema, engine, overdue rule, dependency or Admin setting change; a finished job still has no editor. Not authorized: commit, push, PR, merge, deploy.

### Fotografia reprezentativă a lucrării N-021 — IMPLEMENTED_LOCAL_IN_REVIEW (2026-10-26)

Owner GO for a local implementation ([N-021](https://app.notion.com/p/4058ea98e40f81338e9cfd7e0fc3c92b)), on branch `feat/representative-work-photo` from `origin/main` `520529a`. An authorized user chooses the photo that represents one work (a WorkOS job or a historical work), changes the choice, or goes back to the automatic rule (after → simulation → before). The choice is stored in the organization's plane (additive migration `048_work_representative_photos.sql`) and every authorized user sees it. Only a PHOTO linked explicitly to that work can be chosen. The write is a revision compare-and-swap; a stale revision gets `409 stale_revision`. Unlinking the photo, or changing it to another document kind, sets the choice aside in the same transaction and records an event. Contract: `docs/architecture/CUSTOMER_DOSSIER_N020.md` § N-021. Migration 048 ran only on isolated synthetic databases. Not authorized: real data, real migration, Figma, new dependencies, commit, push, PR, merge, deploy.

### Dosarul clientului N-020 · sites, documents and photos, commercial terms, historical works, searchable history — IMPLEMENTED_LOCAL_IN_REVIEW (2026-10-23)

Owner GO for implementation, tests, migrations on isolated synthetic copies, a persistent seed and documentation ([N-020](https://app.notion.com/p/4028ea98e40f81d39351e3d4fc7887e8)). Branch `feat/n020-dosar-client` from the N-018 head `f383da6` (PR #98, still draft); the N-019 mechanism (PR #97) is not merged into it and was used only from its own checkout to restore the demo copy. Contract and limits: `docs/architecture/CUSTOMER_DOSSIER_N020.md`. Migration `047_customer_dossier.sql` is additive. The client page gains Istoric, Documente, Fotografii, Sedii and Date comerciale as working sections; the final vertical-history design is a later step and this is not a visual acceptance. Not authorized: real data, the original N-019 demo, credential changes, Figma, QC/welding, P1/P2, commit, push, merge, deploy.

Independent review corrections (2026-10-23, same GO record): the history state follows the canonical job stage (order created, released, plan prepared, execution in progress, finished) instead of one "in execution" bucket; a request shows each quote → order → job branch exactly once with its own state, so a finished branch no longer hides an active branch or a pending quote; the Istoric search, filters and page live in the URL and in the per-client register memory, so a change of section, Back/Forward and refresh keep them. Regressions were run first against the audited candidate (all failing) and pass after the fix.

Owner decision on the client's Lucrări (2026-10-23, same record): the client tab lists every work of the client — each WorkOS job and each historical record, once — with provenance, filters (Toate · În WorkOS · Istorice, year, site, state), "X rezultate din Y lucrări" and its context kept; the tab, card and Clienți register show the same total (`workCount`), with `jobCount` kept explicitly as WorkOS production only. Historical records open their own detail; the global Lucrări production register is unchanged.

Owner GO 8 · vertical history (2026-10-24, same record): implementation of Figma page 10 v2.1 (`rM71g74Ph0mkAjAtWuLahy`, `422:190`), still IMPLEMENTED_LOCAL_IN_REVIEW, uncommitted, from v3 `bc80c73c` (the candidate tree is recorded in the handoff manifest and in Notion). Istoric is the client page's default view and carries the former Relație summary; tabs Istoric · Lucrări · Documente · Fotografii · Sedii · Date comerciale with server counts; Cereri și oferte (every request and offer, with preview) opens from the header and the summary; former `?sectiune=prezentare` / `?cerere=` links open their equivalent. The header folds into one sticky line while scrolling. History: rail (jump to year, sites, state, provenance with counts), search, active-filter chips, year axis, collapsed cards (thumbnail with stage and "Ilustrativ" marks, state or mixed branches, relation line, offers/files/photos) and expanded entries (`?deschis=`) with photos in work order, one request node and each offer → job branch once ("Nicio lucrare — oferta nu este acceptată" when no work). Fotografii: cards per project in date order, stages before → simulation → after, rail filters (`etapa`, site, year); viewer with stage switch, arrows, Esc, focus return. Sedii show the latest documented photo with its date. New server filter `provenance=WORKOS|HISTORICAL_RECORD|UPLOAD` with facet counts (each facet excludes its own dimension; filters combine with AND; uploads have no state). Modular stylesheet `client-history.css`; no dependency, schema or seed change. Illustrative Figma images were not uploaded: every one depicts a subject already present as a schematic fixture and documents cannot be replaced or deleted, so an upload would duplicate it (Owner decision). Route 8 (add a document through the app) was proved on an isolated copy (`demo-dosar-client-n020-ruta8-izolat`, 8897), so the reviewed Alpha set on 8895 keeps Istoric 8 · Lucrări 5 · Documente 9 · Fotografii 10 · Sedii 3.

Owner GO 9 · UI/UX fidelity to Figma page 10 (2026-10-24, same record), still IMPLEMENTED_LOCAL_IN_REVIEW, uncommitted, from the audited tree `5b991856`. The client header, summary, search bar and scroll layers now follow the responsive composition of the design:
- **Desktop:** one 68 px client row plus the tabs, folding to a 56 px line; the WorkOS bar is sticky on the client page only.
- **Tablet:** "CUI · Contacte ▾", "⋯" and the fixed search bar with years and "Filtre".
- **Phone:** "Contacte ▾" holds the contacts, the way back and the secondary actions; "Cerere" sits at the top with no duplicate at the bottom; the summary is a row of chips.
- **Photos:** repeated actions in a per-photo menu.
- **First project, measured (Figma → app):** 1280×720 375 → 373 px (2 complete); 768×1024 345 → 341 (4); 390×844 330 → 328 (2); 360×800 330 → 328 (2).
- **Visual copy:** `demo-dosar-client-n020-vizual` (8899) was restored with the N-019 tool and seeded with `--illustrative-images`. The 10 Figma crops replace the schematic photos one for one, with the same documents, stages, dates and links. The reference copy on 8895 is unchanged.

Owner GO 10 · targeted corrections on GO 9 (2026-10-24, same record), still IMPLEMENTED_LOCAL_IN_REVIEW, uncommitted, from the audited tree `b1cfd86f`:
- **Filter reset.** A manual change in Istoric, Lucrări or Fotografii is now written to the list memory before the URL changes, so a reset to "no filters" is no longer taken for a return that restores the previous filters. Regressions were written first: 8 of 9 failed on the audited tree and all 9 pass after the fix. The defect was also reproduced in the browser on the audited build. Session isolation is asserted.
- **Phone menus.** "Contacte" holds only contacts; the way back is a visible 44 px "←"; the secondary actions are a separate "Acțiuni" menu.
- **Night fidelity** against the v2.1 exports n01–n05: filled monogram, dark stage chips, unframed viewer, list-style filter sheet, outlined phone pills, rail width per frame.

Owner GO 11 · coherent refinement of every client hub view (2026-10-24, same record), still IMPLEMENTED_LOCAL_IN_REVIEW, uncommitted, from the audited tree `ff120c41`. The GO 10 fixes and the vertical history structure are kept.
- **Common language.** Links read by colour, icon and place; they are underlined on hover and keyboard focus only, fixed per component. The historical cards lost their dashed border: the Owner's black dashes came from `.dwork[data-provenance=HISTORICAL_RECORD]` (`border-style: dashed`, medium width, `currentColor`), not from focus.
- **Header.** The name wraps in full on the phone. The contact line reads the address together with the locality, and keeps "Toate contactele" below 1600 px.
- **Cereri și oferte.** One view with the selection in the URL (`selectie=cereri|oferte`, `q`): every request, including those without an offer, and every offer, including those without an order or a work. Each row shows its amount and currency, request, work (`orderSnapshotId`), state and server action. "Toate cererile" and "Toate ofertele" lead to their own selection.
- **Lucrări.** One card family for WorkOS and historical works, with a rail and year groups. Provenance is shown once. A historical work opens its record next to the same rail.
- **Documente.** Year groups and a rail by type, year, attachment and site. "Previzualizează" is kept apart from "Descarcă". Associate and edit sit in a menu, by permission.
- **Sedii.** A simulation is never the documented photo. The card links to the site's history, photos and documents.
- **Date comerciale.** The view opens to read; "Modifică" opens the guarded form, by permission. A separate list shows the contract documents.
- **Financial summary.** Proposal only, kept outside the repository (handoff package). No module was built.

Owner GO 12 · header and summary refinement plus the GO 11 remainders (2026-10-24, same record), still IMPLEMENTED_LOCAL_IN_REVIEW, uncommitted, from the audited tree `3787feae`. This is a local refinement of page 10 authorized by the Owner; Figma was not changed.
- **Header.**
  - The name is the main landmark, wraps at every width and carries its status beside it.
  - One secondary line holds the CUI and the contact values. Their labels stay for screen readers.
  - "Contacte ▾" and "Acțiuni" stay separate, and the vertical rule is gone.
  - On the phone, a long name folds "Cerere nouă" to its "+".
- **Summary.** Five landmarks replace the table cells:
  - open requests, offers ("N cu comandă"), attention (the only warm accent), works ("N în WorkOS · N istorice");
  - the dossier is a group of three links: documents, photos, sites.
  - Each landmark is one named link, with no nested links. The summary now sits above the search, next to the list.
  - The attention leads to Cereri și oferte with `atentie=1` and shows every row it counts, a waiting job included. Its wording is specific only when the kind and reason are known (`attentionModel.ts`; superseded in the N-020 design final stage 1 by „De urmărit”, `history/watchModel.ts`, and removed with `HubSummary.tsx`).
- **List context.** `listContext.ts` now also covers Documente (`q`, `tip`, `an`, `legat`, `sediu`) and Cereri și oferte (`selectie`, `q`, `atentie`).
  - It is restored per client and session, and a reset stays a reset.
  - A request preview (`cerere=`) neither restores nor overwrites the context.
- **Works projection (domain).**
  - `facets.yearCounts`, site counts and state counts are computed under the other active filters.
  - `requestPhotos` gives a job without its own photo its request photos as context, with `shared` when the request has several jobs.
  - The UI marks the thumbnail "Din cerere · nu e fotografia lucrării", or shows a precise note with access to the project photos.
- **Widths.** Sedii and Date comerciale no longer add a second gutter, and the site cards fill the row (`auto-fit`).
- **Financial summary.** Proposal v2 only (cumulative indicators, balances, partial invoicing, advances, currencies, reversals), kept outside the repository.

Owner GO · R1 presentation of the client dossier (2026-10-26, same record). It implemented the consolidated R1 direction (Figma `rM71g74Ph0mkAjAtWuLahy`, page 12, section `842:31657`) over stages 1–8:
- the header and contact card;
- short-label navigation, with a dot only where the server flags attention;
- one result bar in every list ("X din Y", removable chips, "Arată toate cele Y");
- the compact "De urmărit";
- Documente actions with a "⋯" menu, by permission;
- the photo grid by year;
- three equal Sedii cards;
- equal Date comerciale cards;
- one corner and control height.

Two corrections followed the independent review:
- At 1280 the contact card leaves the e-mail to the contacts panel and meets the 86 px action stack.
- At 1100–1379 the Documente table uses `table-layout: auto`. Its year rows span six columns while Tip and Sediu are hidden, so the fixed layout had left two empty columns.

Verdict `R1_LOCAL_READY_FOR_OWNER_ACCEPTANCE`; the Owner accepted the direction locally and authorized a Draft PR for independent review, stacked on N-018 (PR #98). No merge, no deploy. Non-blocking advisories are recorded in N-020: Sedii composition variations, the Date comerciale revision position, the inactive client without a browser proof, and the missing "casete/dungă" reference. Future work needs separate GOs: the representative photo, upload with progress or cancel, the "Termen" calendar, logo import and financial statistics.

### Continuitate N-018 · navigation, registers, client relation, job sheet — draft PR for independent review (2026-10-23)

Publication status: the whole N-018 candidate (continuity and its review corrections, the client page refinement and its finishing pass) is published as one commit on `feat/n018-continuitate` in a draft PR to `main`, for independent review. This is an intermediate publication, not a visual acceptance: the client page is an intermediate implementation and the Owner has not accepted its result as final. The next direction is the complete client dossier with a vertical history, once the functions and data it needs exist; that extension is not in this PR. P1 (the request's next action), P2 (dedicated PDF viewer), destination-label uniformization, QC and welding stay separate; the sections under "Mai multe · în pregătire" and the relation journal are placeholders, not delivered functions. Merge and deploy are not authorized.

Verified independently: the continuity candidate (review correction below) and the first client page candidate (its review led to the finishing pass). Verified only in the implementing session: the finishing pass (Relație width, "Acum" on phone, separate tab counts) and the final checks of the published commit. Evidence packages stay outside Git (`workos-audit-evidence/2026-10-23-n018-client-hub-compact` and `-r2`).

Owner accepted the N-018 frames visually, including the restricted compact Clienți variant for phone, and gave GO for local implementation and browser verification only ([N-018](https://app.notion.com/p/4018ea98e40f81cebde3e6366a79ccd2)). Branch `feat/n018-continuitate` from `origin/main` `9f0b178`, uncommitted at handover. Commit, push, PR, merge and deploy are outside this GO. Frontend only; no engine, API, schema, dependency or data change. P1 (the request's next action) and P2 (dedicated PDF viewer) stay separate. A scope-to-result matrix (frame → file → implemented / kept / not implemented / blocked → evidence) is part of the review package.

- Navigation (`routing/navigationMemory.ts`, `navigate.ts`, `App.tsx`): every entry carries a key and a position; window and `data-scroll-memory` areas are restored on Back/Forward and refresh; a new page starts at the top with focus on its `h1`; a section change does not inherit scroll. Previews follow one rule (`routing/usePreviewHistory.ts`): the first open pushes, another document replaces, closing goes back only from the entry the preview pushed, otherwise it replaces.
- Unsaved changes (`routing/useUnsavedChangesGuard.tsx`, `routing/destination.ts`): one question that names the destination. Job planning (now in Date lucrare, with "Modificări nesalvate", Salvează, Renunță la modificări) offers "Salvează și continuă" (leaves only after the server accepted; a failure keeps the values and offers a retry); Cerere nouă and Client nou ask only Rămân / Pleacă (Client nou inside its dialog: "Renunți la clientul nou?"). A held Back/Forward is undone with `history.go` and repeated on release, so the history stack and Forward stay intact; "Pleacă fără salvare" drops the values.
- Clienți: compact phone agenda (chips with the active one kept in view, A–Z toggle), grouped missing contacts, tablet dossier header, header band at <1440; client page Relație ("Acum" from server attention and next step, threads by request, request preview); "Clientul a fost înregistrat." once after creation.
- Cereri: Cerere nouă returns to the client page it came from ("← Fișa clientului", Anulează), title "Ce dorește clientul?", summary beside the form (desktop) or a save bar at the bottom (phone); offers of a request open in the offer dossier over the request page (`?oferta=&foaie=`).
- Oferte: after "Da, confirm comanda" the offer stays open with "Rezultatul acceptării" (offer accepted, order created) and, apart, the job as the server reports it ("Lucrarea" right after, "Lucrarea acum" later: stage and next step), with "Fișa lucrării →"; the product confirmation says "Renunță"; a failed offer read offers "Reîncearcă"; product text on two lines at 1280.
- Lucrări: dossier order identity → attention → in progress → progress once → route; "Fișa lucrării" label. Operation bench: an open operation replaces the register with a compact switcher (operation n of N, previous/next by name, "Toate operațiile" grouped by component with state); "Deschide lucrarea în Atelier" (header) gives way to "Deschide operația 02 în Atelier"; Atelier returns to the same section and operation. Viewer (`jobRecord/JobFileViewer.tsx`, `?fisier=`): the file beside the operation at desktop and full width below 1152, versions with "asociată/ulterioară", "Consulți v2 … asocierea și utilizarea declarată nu se schimbă" with "Revino la v1", Extinde/Restrânge, Închide back to the same operation; the Fișiere detail is in the URL too. The document uses the existing native viewer.

Verification: typecheck clean; lint 0 errors (13 pre-existing warnings, none in changed files); full frontend suite 787/787 in three consecutive standalone runs (one earlier run under extra load had timing failures in long App journeys, which now have a 15 s budget; the log is kept); build passed; engine:lint and engine:typecheck passed with no engine file changed. Browser on an own synthetic runtime (API `127.0.0.1:8797` serving this branch's build, own root provisioned and seeded with `cloud:owner-review provision|seed`, two synthetic PDF files uploaded through the app API for the viewer; the reference runtime on 8787 untouched): registers, client page and preview, Cerere nouă and Client nou questions, planning Back → Rămân / Pleacă / Salvează și continuă → Forward, operation bench, viewer (1440, 390, 768 Noapte, direct link, refresh), acceptance immediate and later, request offer preview; 1440, 1280×720, 768, 390, 360, Lumină and Noapte.

Also in Lucrări: operation sub-tabs (Pe scurt / Fișiere · n / Oameni · n / Istoric) that only show or hide parts, so drafts survive; a context trail (client › request › offer › job › operation) from the job's own links, with a way back that names the real origin and returns to that exact entry; files grouped per file ("n fișiere · m versiuni", v1/v2). Oferte: the N-012 "Acceptată" stamp on the decision table, only when the server confirmed the order.

Not implemented or blocked (detail in the matrix): request thread with one "Continuă aici" (P1); relation journal (no events contract); "Fire în lucru" filter (no per-thread rule); own PDF page/zoom bar and thumbnails (P2); compact field list of Cerere nouă at 390 (would hide existing functions; Owner decision); server labels whose wording does not name their destination, such as "Deschide comanda" leading to the job sheet (a separate label-to-destination inventory; P1 is only the computation of the request's next action).

Review correction (2026-10-23), still IMPLEMENTED_LOCAL_IN_REVIEW: the independent review rebuilt the candidate (787/787, typecheck PASS) and reproduced two defects not covered by tests. Regressions were written first and shown failing on the delivered candidate, then fixed. Viewer: Esc closes only the viewer (not the operation, not while another dialog is open), focus returns to the file that opened it (also after another version, Extinde/Restrânge and browser Back) or, after a direct link or refresh, to the operation title; the same iframe is kept through Extinde/Restrânge; one download action (`JobArtifactPreview` gains an explicit `embedded` option, default unchanged). Job sheet: the section bar stays at the top while scrolling, with the identity on the same row once the header is out of view (45 px at 1280×720, one scrollable row on phone; the section anchor sits outside the bar). Request page: the existing sections are organised in four steps (Brief · Ce se realizează · Oferta · Lucrarea) from existing data and links; the server action is marked on the step its destination leads to; choosing a different "Continuă aici" or step states stays with P1. Cerere nouă on phone keeps all sections and functions (Owner decision). Also fixed: a false "Planul de execuție nu există încă." with an operation open; the unsaved-changes guard now registers in a layout effect; two earlier tests (request offer preview, offer read retry) had been placed inside a helper and never ran: moved and running. Native viewport captures come from headless Edge through the DevTools protocol (no dependency). Test runs: with default parallelism on this loaded machine both the clean origin/main and the candidate fail 2–10 timing-bound tests per run; with --maxWorkers=2 the candidate passed 803/803 twice and origin/main 758/758 twice; no timeout or check was changed.

Client page refinement (2026-10-23), still IMPLEMENTED_LOCAL_IN_REVIEW, after the read-only Clienți audit and its independent review (GO in [N-018](https://app.notion.com/p/4018ea98e40f81cebde3e6366a79ccd2); review note `docs/review/N018_CLIENT_HUB_COMPACT.md`). Frontend only; registry and card unchanged in layout.
- Client page (`ClientDetailPage.tsx`, `client-hub.css`, V2.2 183:4345 · 183:4546 · 244:7033): compact agenda header (monogram, name, CUI, the contacts that exist with tel/mailto links, missing fields in one line, open requests next to "Cerere nouă", which stays gated by `canCreateRequest`); sections Relație · Cereri n · Oferte n · Lucrări n, the four sections without a source listed under "Mai multe · în pregătire" (not links; direct links to them still render their "În pregătire" panel). First content at 304 px instead of 561 at 1440×900, 327 instead of 521 at 1280×720, 380 instead of 691 at 360. Phone: one sideways-scrolling section row, "Cerere nouă" fixed at the bottom. Relație: the identity panel is removed (its facts are in the header). Cereri și oferte keeps its two tables.
- Continuity (`navigationMemory.ts`, `originBack.ts`): a section change replaces the history entry and starts at the section; Back/Forward restore focus to the control that led away (row by id, link by href); after a push the page brings `data-arrival-target` into view; return contexts accept internal paths only. "← Clienți" returns to the exact registry entry (selection, search, filters, scroll, focus) or, from elsewhere or a direct link, opens the registry on the client's row. A request opened from the client page offers "← Fișa clientului" to the same tab; the job sheet uses the same helper.
- Registry keyboard: arrows select, Enter moves focus into the card (Escape returns to the row), the full page stays on "Deschide clientul"/"Fișa clientului"; hints say so for Clienți only. Chromium's computed accessibility tree shows names for the nav links, filters, row links, rows and "Denumire": no accessibility change was needed there.
- Labels (destination-label uniformization, not P1): on the client page a frontend label that leads to the job sheet reads "Fișa lucrării"; server labels ("Deschide comanda", "Lucrare finalizată", "Urmărește producția") and request states are unchanged. P1 remains the computation of the request's next action, outside this stage.
- Finishing pass after the independent review (same day): Relație has no reserved journal column (138:748 shows a populated journal; without a source the threads use the width up to a 64rem reading measure and the journal is one quiet note after them); on phone the "Acum" action has its own full-width row (44 px, whole label); the section tab counts requests and offers apart ("Cereri 3 · Oferte 3", accessible name "Cereri 3, Oferte 3"; "Lucrări 2").
- Fișiere: no contract lists files per client (files exist per job, `/api/jobs/:jobId/files`, and per request, `/api/requests/:requestId/attachments`; the customer workspace carries neither files nor counts). Fișiere stays "În pregătire" and points to the job sheets; no per-job cascade, API or schema was added.

### Familia WorkOS · Clienți, Cereri, Lucrări aligned with Oferte — locally accepted candidate N-013 (2026-10-22)

Owner accepted the Figma direction N-013 v2 ("un registru, patru documente", page `05 · Familia WorkOS — rafinare N-013 v2`) and then the local implementation, including the pagination correction ([N-013](https://app.notion.com/p/4018ea98e40f81d1a491d8a20ba71dbe)). Published from `feat/n013-familia-workos` as PR #95 and integrated on main on 2026-10-22 (merge commit `67c02b3`). Deployment is not authorized. Frontend only; no engine, API, schema, dependency or permission change.

Verification: independent review PASS — typecheck clean and 761/761 tests, i.e. the 758 tests in this branch plus 3 independent probes that are not part of the repository. Local Windows runs: typecheck, lint (0 errors, 13 pre-existing warnings), build, engine:typecheck and engine:lint passed; the full suite reported 756/758, the two failures being timing waits in untouched `App.cloudAuth` and `App.jobSheet` under heavy host load, reproduced identically on the clean N-012 base and passing in isolation. Browser proof on an isolated synthetic runtime: 49 checks plus 13 for the pagination correction, all passing.

- Shared registry desk (`src/surfaces/desk/`, `styles/layout/registry-desk.css`): page bar with signal board, page instrument, register with docked dossier (≥1152px), sliding dossier (768–1151px) or full screen (<768px), selection in the URL (`/clienti?client=…`, `/cereri?cerere=…`, `/lucrari?lucrare=…`: direct links, refresh, Back/Forward), keyboard, Esc and focus return, search and filters remembered per tab. Oferte keeps its N-012 implementation and uses the same breakpoints.
- Clienți: agenda with A–Z index (phone: present letters only, wrapping), letter groups, presentation-only monograms; open requests (`openRequestCount`) shown apart from totals (`quoteCount`, `jobCount`). The client card reads the client workspace independently (loading, error with retry, stale notice), shows contact fields or "necompletat", and lists "Necesită acțiune" (server `needsAttention`) and "Ultimele documente" (latest `createdAt`). "Cerere nouă" only when the workspace allows it.
- Cereri: preparation trays per request `status`, counted from `overview.summary` (the frontend adapter now exposes it; "—" when absent), entries grouped by local day on a time axis, request state and `commercialProgress` kept apart. The intake slip reads the request detail independently for linked offers. Pagination, sort and density kept.
- Lucrări: production line with one station per stage code (count and tokens of the whole overview; a station filters), rows with stage, route nodes and operation progress from `completedCount`/`taskCount` (now exposed by the adapter; the server label otherwise, never parsed), actions from `presentJobWorklistAction` (no Atelier default), traveler in the dossier. The workload view stays under "Pe utilaje și zone".
- Oferte: the dossier stamp now reads "Acceptată" and appears only for `QUOTE_ACCEPTED`/`ORDER_CREATED`; the creation date is no longer shown as if it were the acceptance date. Stamps are not used on client, request or job.
- Retired with the old pages: `jobs.css`, `requests.css`, `requests-hero.css` and the intake/traveler photo assets.
- Review correction (P2, Cereri pagination context): the page is remembered with the filters and clamped only after the list is read; a URL selection (direct link, refresh, Back/Forward, previous/next) turns the register to the page that holds it once, so a manual page change stays free; closing the dossier on tablet or phone turns back to the opener's page before focus returns to it, with a fallback (last selected row, first row, search) when the opener left the data. Filter, sort and page-size changes still reset to page 1.

Limits: station counts group the full list by stage code (the server summary has no per-stage counts); "Necesită acțiune" on Lucrări keeps the existing rule that finished jobs are excluded; the acceptance date is not in the quote list, so the stamp carries no date; Oferte still has its own N-012 stylesheet (convergence on the shared desk is a later step).

### Oferte · Masa de ofertare — locally accepted candidate N-012 (2026-10-22)

Owner accepted Figma direction 2 and, after independent review of the correction, accepted the local implementation ([N-012](https://app.notion.com/p/4008ea98e40f8164b0aae793f248e6ff)). Published from `feat/oferte-masa-de-ofertare` as PR #94 and integrated on main on 2026-10-22 (merge commit `a54599a`). Deployment is not authorized. Frontend only: 15 modified (including this roadmap) and 10 new files; no engine, API, schema, dependency or data change.

- Shared header band: numbered module plates grouped from `GLOBAL_NAV`, one context plate (live channel, organization, role, account), and a module switcher on tablet and phone.
- Oferte: signal board whose counters are filters (stage tiles come from server labels), register rows (desktop) or cards with Oferta / Comanda doors (tablet, phone), and a dossier docked (≥1152px), sliding over (768–1151px) or full screen (<768px). Sheets: Ofertă (commercial document) and Comandă · lucrare (order from confirmation; job sheet progress). Acceptance stays on the offer page.
- Selection and sheet live in `/oferte?oferta=…&foaie=comanda` (direct access, refresh, Back/Forward). The offer detail and the job are read separately through existing loaders; the job only when an order exists. A late answer for another offer is never shown.
- Review correction: a PDF download rejected on the network now ends with a message and a working retry, and a late answer after the offer, dossier or session changed is dropped. A failed refresh after a successful read keeps the last read and says so, with a retry for that part only (offer and job independent). The global resource cache is unchanged.

Verified on an isolated synthetic runtime (preview `localhost:5233`, API `127.0.0.1:8833`, own root under `%TEMP%`); reference runtimes untouched. Limits: job progress is the server label only (no per-operation ticks); phone cards do not show job progress because the quote list does not carry it; dossier action bars wrap to three rows at 1280 and 390; Clienți / Cereri / Lucrări alignment is the next stage, designed in Figma first. Owner accepted the local candidate: typecheck and 56/56 relevant tests passed in independent review; the full local run recorded 738/738 tests and the AGENTS checks passing.

### Job record and measured participation candidate (2026-10-21)

Owner-approved scoped Figma direction, then explicit GO for implementation in the existing `office952/workos-po` PR #92. The existing sheet becomes a visible file-first record with exact revision/use evidence, all operation results and hours, per-person contributions and unified chronology. Eligible workers can join/leave independently; the canonical server and new additive migration 046 enforce one active personal interval per worker across jobs. First executor/start, legacy declared durations and old history remain intact; unknown labor is not backfilled or zero-filled. This supersedes the earlier “future participation” limitation only for the new source candidate, not for earlier runtime evidence. Contract and limits: [Production flow canon](architecture/PRODUCTION_FLOW_CANON.md#owner-approved-job-record-and-participation-2026-10-21).

The Owner stopped further development of the optional resource view. Local responsive/keyboard/worker/file-use review of the exact new candidate remains pending. Session exception continues without Notion edits or a `NOTION_GATE=PASS` claim. No merge, deployment, real organization migration or business-data changes are authorized by this source wave.

### Job record UI organization candidate (2026-10-21)

Superseded for sheet organization by the exclusive-section decision the same day. The following paragraph remains the record of the earlier request.

Owner requested organization before another preview. The existing job record stays one continuous page with five visible landmarks: files/use evidence, operations/hours, results/materials/control, people, and dated chronology. The selected operation dossier lives beside its hours ledger rather than at the end of the whole record. Whole-job loading/retry does not remount its unsaved dossier. Labor, calendar duration and machine time keep separate server-provided totals and incomplete evidence stays explicit.

Atelier keeps job/operator identity, one compact operation selector and the existing command permissions. For an explicit operation, files/instructions sit beside personal work controls on desktop; narrow layouts stack them with a direct jump to controls. The full plan is no longer repeated beside that selected operation. Consumption inputs precede closing actions. Existing inbox/operation mounting, drafts, file revisions, eligibility, participation and machine exclusivity remain unchanged. No extra route, business calculation, schema or database write belongs to this UI wave.

Source candidate only, in existing draft PR #92. Earlier synthetic runtime checks at `a19f991` do not validate this layout. The connected browser could not attach in this session; actual responsive/keyboard/visual inspection of the new candidate remains pending. The session exception continues without Notion edits or `NOTION_GATE=PASS`; merge, deployment and real business-data operations remain unauthorized.

### People evidence signals and integrated Oameni section (2026-10-21)

Owner GO on draft PR #93: the hours projection separates open sessions, canonical evidence gaps and in-progress operations without active people ([contract](architecture/PRODUCTION_FLOW_CANON.md#separate-evidence-signals-2026-10-21)). Oameni shows them as distinct badges with reasons on demand, groups live work by operation and stops attributing gaps to people. The people etalon (`apps/api/tests/people-etalon/`) adds, in state A, an untracked start followed by live sessions on the same operation, and checks that the tracked, interrupted operation in state B is not undocumented. Owner acceptance pending; no merge or deployment.

### Exclusive job-sheet sections (2026-10-21)

The Owner replaced the continuous page and its anchors with six sections on the same job route: Situație, Operații, Fișiere, Oameni, Istoric and Date lucrare. One operations register holds hours and results; the separate results renderer is retired. A finished job stays a consultation record. Contract: [Production flow canon](architecture/PRODUCTION_FLOW_CANON.md#owner-decision-exclusive-job-sheet-sections-2026-10-21). No merge, deployment or business-data change.

Owner-requested follow-up in draft PR #93: use the designated Figma frames for composition and density, not only navigation. Candidate changes compact the header, session tables, operations register and history, while preserving server totals and existing production semantics. No new route or PDF work. Frontend typecheck, lint and all 712 tests pass locally; visual/browser acceptance remains pending because browser access is unavailable in the review environment.

### Production flow simplification candidate (2026-10-20)

Owner-authorized source candidate on top of `184619c` / draft PR #91: offer confirmation opens the job, a single **Trimite în producție** command prepares release and plan, and operations/dossier stay in the job sheet and Atelier. Canonical responsibilities and retired URL mapping: [Production flow canon](architecture/PRODUCTION_FLOW_CANON.md). Candidate only; merge, real-data changes, deployment and visual acceptance remain pending. This note does not change the historical main baseline above.

Cursor reported synthetic UI E2E PASS at `0dbb6b9` on the same audit assembly after member commercial-price persistence was corrected: one order, 17/17 production operations completed and retained after reload. The Owner then authorized targeted execution reliability corrections: current-activity wording, eligibility refresh after operator/People changes, and exclusive active machine runs across jobs. Cursor later reported A/B/C PASS at `868d617` for those reliability corrections, without screenshots. Session expiry remains an observation to isolate. Multi-worker participation, interrupted work timing, delivery/installation and visual acceptance are not covered by these checks.

### Owner planning simplification decision (2026-10-20)

Direction accepted; source candidate implemented on PR #92, runtime/visual validation pending. The Owner rejects repetitive manual estimates and coordinator release of individual tasks. One job-level production command remains the entry; operators record actual work starts. Planning becomes an optional **Pe utilaje și zone** view inside Lucrări instead of a primary workflow page. Keep the workload engine, optional estimates, existing data, eligibility/dependency gates and compatible historical links. Reconcile unique-provider auto-binding with misleading unassigned/allocation prompts. The separate Planning page and navigation entry are retired; `/planificare` redirects to `/lucrari?vedere=utilaje`. Existing estimates remain accessible through optional disclosure. Unique-provider queue placement is read-only and uses the domain binding resolver; genuine resource gaps/choices and manual-only work stay visible. No schema or history rewrite. Contract: [Production flow canon](architecture/PRODUCTION_FLOW_CANON.md#owner-decision-planning-without-repetitive-administration-2026-10-20).

### Work integrated since PR #54

| Work | PR / merge | Evidence class | Owner acceptance |
| --- | --- | --- | --- |
| Request/Catalog configuration coherence and assembly execution | #54 `af15729` | Integrated; functional baseline synthetic-tested at `4a100f3` | Not recorded; visual acceptance was pending (historical section below) |
| Controlled pilot readiness gates | #56 `181b274` | Integrated (documentation) | Not recorded |
| Production origin security regression coverage | #57 `bd2d7ef` | Integrated; synthetic-tested | Not recorded |
| Second organization plane readiness fail-closed | #58 `954fddf` | Integrated; synthetic-tested | Not recorded |
| Synthetic recovery drill runbook | #59 `bcdf32d` | Integrated; executed once on synthetic roots in PILOT-0 | Not recorded |
| Organization setup and operator acceptance | #60 `d79881b` | Integrated (documentation); not operationally tested | Not recorded |
| CI synthetic backup/restore proof | #61 `9af96ba` | Integrated; the workflow runs only on manual dispatch or PRs touching recovery files (last run 2026-10-09) | Not recorded |
| ACM and letters product invariants | #64 `88c53ea` | Integrated; automated tests | Not recorded |
| Integrated assembly quote remediation, including the PR #65 EIC reconciliation `6efbbe0` | #66 `0fb380c` | Integrated; synthetic E2E per [its record](INTEGRATED_ASSEMBLY_QUOTE_REMEDIATION_V1.md) | Not recorded; its Owner checklist stayed open (standalone letters unchanged, Forex/ACM separation, visual sign-off) |
| Unified Quotes Registry V1 | #67 `d65c049` | Integrated | Not recorded |
| Commercial UX coherence V1 | #68 `08809b9` | Integrated; presentation only ([report](review/commercial-ux-coherence-v1/REPORT.md)) | Not recorded |
| Commercial Total Consistency V1 | #69 `eb3f3c4` | Integrated | Not recorded |
| PILOT-0 truth and readiness reconciliation | #70 `5e5b505` | Integrated (documentation) | Not recorded |
| Assembly quote PDF with frozen commercial identity | #71 `328a339` | Integrated; automated tests | Not recorded |
| Unconfirmed rate acknowledgement before quote freeze V1 | #72 `96e2707` | Integrated; automated tests | Not recorded |
| V1 operational safety and assembly VAT clarity (F04) | #73 `474ce5d` | Integrated | Not recorded |
| V2 assembly commercial flow: acceptance on the exact frozen quote, P1 stale-configuration refusal | #74 `498f3ca` | Integrated | Not recorded |
| V3 unified request, quote and customer commercial history | #75 `162e98a` | Integrated | Not recorded |

Not integrated: draft #62 (synthetic staging gate), draft #63 (flat BACK; #66 kept its BACK rules and discarded the separate SKU) and open #65 (superseded by #66). PILOT-0 does not close or change them.

### Incomplete

- Assembly production costing stays `PARTIAL` on `main`: mounting, final assembly inspection and assembly packaging have no cost evidence, and `reconcileAssemblyEic` cannot price assembly operations yet. Assemblies are excluded from cost-complete pilot claims. The V4 candidate below prices them from organization evidence; it is not merged.
- Migration 041 (V4 candidate) runs automatically the first time a database is opened by a build that contains it. Applying it to any real database needs a separate Owner-approved procedure (backup, target identification, verification); merging V4 does not authorize it.
- Real-environment preflight not run; target environment and operator not identified.
- Production deployment not authorized; deploy artifact form and host stop mechanism not decided.
- First real job not authorized; no pilot organization provisioned or configured with Owner-confirmed rates.
- Owner acceptance of the PR #54–#75 work above is not recorded.

### PILOT-0 evidence

- [Pilot readiness gate and Gate A / Gate B matrix](PILOT_READINESS_GATE_V1.md)
- [Synthetic recovery drill evidence](PILOT_0_SYNTHETIC_RECOVERY_DRILL_EVIDENCE_V1.md) — PASS on new synthetic roots at `eb3f3c4`; four runbook findings
- [Deploy, rollback and incident STOP runbook template](PILOT_DEPLOY_ROLLBACK_INCIDENT_RUNBOOK_V1.md) — not executed

## Historical: request and Catalog coherence candidate (2026-10-07/08)

Integrated on `main` through PR #54 (`af15729`, 2026-10-09). The text below is the candidate record of that time. Its "one active candidate" and authorization statements are historical; visual acceptance was pending then and no later Owner acceptance is recorded.

Owner direction of 2026-10-07 is recorded in [Request, Catalog and configuration](architecture/REQUEST_CATALOG_CONFIGURATION_CANON.md). Cursor's withdrawn implementation is preserved at `checkpoint/cursor-handoff-20261007-2037`, `3046aa700fcd8cb8384ed63497fad62f83b79aaa`, from UI base `b5071b6acb59025edbdf82338c5c3613dcd7a5d3`.

One active source candidate: `feat/product-system-request-coherence` in `office952/workos-po`. Scope: definition-only Catalog, central request/CUI intake, in-request product selection, existing assembly continuity, removal of retired code and contradictory active documentation. Source implementation, commit and push are authorized by the current Owner session. Merge/deploy, real Cloud/business-data operations, schema/migrations/seeds remain unauthorized.

The functional coherence baseline and its automated checks are complete. The server action mismatch found at `836cc9e` was corrected at `4a100f38bb75111a5a6f491aec2c5c829357aed0`. Cursor's isolated synthetic runtime reports complete that baseline's scoped A–F journey, including confirming/reopening ACM + letters, stale-price protection, light at measured 1440/768/390 viewports and core keyboard navigation. Codex reviewed supplied dark intake captures and decisive source contracts; final light/assembly media is referenced in the Windows report and was not independently inspected. The baseline's functional recovery gate is closed on that attributed evidence; visual acceptance and integration remain pending. Full arbitrary definition authoring and durable cross-device draft persistence remain open; do not relabel the projection as a complete editor. Evidence and open limits are recorded in [REPORT.md](review/request-catalog-coherence/REPORT.md). These earlier runtime results apply to `4a100f3`, not automatically to later UI changes.

Current UX stage, 2026-10-08: the full-width new-request intake was published at `e62c1ad9da558347af554356e3a290a80c87072a`. The Owner responded positively after the run handoff and asked to continue; imagery is deferred. The Cereri de oferta register remains the accepted visual reference. Cursor's current task is load/build/run only; manual inspection belongs to the Owner, with no requested Cursor audit or evidence loop.

The Configurator workspace and component-navigation refinement were published at `e6e8eccfe8978dfae3071c23004b96809afca4fc` and `c75dac74c0d337033de4446a0dc30f45c3203a03`. The current stage on the same branch follows the Owner-supplied `WORKOS_UI_DESIGN_AUTHORITY_V14_BACK_VARIANT_FIXED_POLISH.html#configurator`: left outline, central vertical construction/technical context, right focused inspector, and compact selector with editor first on tablet/phone. Configurație / Verificare / Pregătire ofertă remain separate work areas. Every actual component remains individually accessible; server identifiers bind identity facts and source-field navigation.

Live read-only technical details now come from the existing domain evaluator, including BACK's mapped FACE area, electrical settings with organization/platform version provenance, module/power/supply quantities and frame dependencies. The browser formats no calculations and invents no manufacturing values. Draft edits hide prior measured/calculated results immediately while preview refreshes; settings and formulas remain organization administration. Calculation rules, readiness, API operations and persistence are unchanged. Support-dependent grooved/flat BACK machining, its dimensions/side closure/process evidence, complete definition authoring, arbitrary group overrides and CAD graphics remain open domain/design work. The prototype's machining toggle is not an implemented product field.

Automated checks and reference provenance are recorded in REPORT.md. Current geometry/theme/keyboard acceptance remains pending Owner inspection; older baseline media is not proof of this layout. Cursor loads/builds/runs only, including the updated candidate API; no Cursor audit/evidence loop. Source commit/push is authorized; merge/deploy and real data operations remain outside this stage.

## Historical accepted baseline before the coherence candidate

All milestone/current/next/authorization flags below describe prior decisions at their recorded commits. They are historical evidence, not a second live status or authorization for this candidate. Domain/production invariants remain binding unless explicitly changed; old Catalog-first navigation is superseded by the active flow contract.


```text
FRONTEND_PRESERVATION_SEED = COMPLETE
ENGINE_CONSOLIDATION_V1 = COMPLETE
AUTHORITY_HANDOFF = COMPLETE
INTEGRATED_ON_MAIN = YES

WORKOS_PO_CLOUD_RUNTIME_AND_RECOVERY_V1 = COMPLETE
BACKUP_MODE = QUIESCED_OFFLINE_V1
CLOUD_RUNTIME_RECOVERY_SYNTHETIC_PROOF = COMPLETE

PRODUCT_MODEL = SAAS_ONLY
PRIMARY_PRODUCT_DIRECTION = SAAS
PRIMARY_PRESENTATION = UI20
PRIMARY_ACCESS = BROWSER
PRIMARY_AUTH = EMAIL_PASSWORD
PRIMARY_SESSION = SERVER_SIDE_CLOUD_SESSION
PRIMARY_TENANCY = ORGANIZATION
PRIMARY_RUNTIME = CLOUD
PRIMARY_PRODUCTION_TOPOLOGY = SAME_ORIGIN_HTTPS
ONE_WORKOS_CODEBASE = YES
ONE_BUSINESS_ENGINE = YES
ONE_PRODUCT_TRUTH = YES
NO_CLIENT_CODE_FORK = YES
CUSTOMER_OPERABLE_WITHOUT_CURSOR = YES
ALTERNATIVE_PRODUCT_DELIVERY = NO

PRIMARY_USER_JOURNEY = COMPLETE
PRIMARY_USER_JOURNEY_PROOF = SYNTHETIC_SAAS_E2E
PRIMARY_USER_JOURNEY_PROOF_DATE = 2026-09-20

PEOPLE_AND_MACHINE_ADMIN_V1 = COMPLETE
EXECUTION_EXPANSION_V1_IMPLEMENTATION = COMPLETE / INTEGRATED
EXECUTION_EXPANSION_V1_OWNER_ACCEPTED = YES
EXECUTION_EXPANSION_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
EXE1_EXECUTION_READINESS = COMPLETE
EXE1_INTEGRATED_ON_MAIN = YES
EXE1_MERGE_COMMIT = 18d5506f062ad0725f0fa3a8b204e5b121bd45b1
PR_25 = MERGED
EXE2_PROVIDER_OPERATOR_INTERACTION = COMPLETE
EXE2_INTEGRATED_ON_MAIN = YES
EXE2_MERGE_COMMIT = 0919f217dfb0efe1600fde659f8cad66c252b88a
PR_26 = MERGED
EXE3_WHOLE_PLAN_COMPREHENSION = COMPLETE
EXE3_INTEGRATED_ON_MAIN = YES
EXE3_MERGE_COMMIT = 54d91e11d06b4deb567f601118147182c863dbf5
PR_27 = MERGED
EXE4 = COMPLETE / MERGED
EXE4_INTEGRATED_ON_MAIN = YES
EXE4_MERGE_COMMIT = e0ddbdac7de5896d683e05782a21f0e55a984b9b
PR_28 = MERGED
CURRENT_PROGRAM = WORKOS_PRODUCT_COMPLETION_V1
CURRENT_PROGRAM_STATUS = COMPLETE / OWNER_ACCEPTED
WORKOS_PRODUCT_COMPLETION_V1 = COMPLETE / OWNER_ACCEPTED
WORKOS_PRODUCT_COMPLETION_V1_REAL_V1_BLOCKERS = NONE
WORKOS_PRODUCT_COMPLETION_V1_P0 = 0
WORKOS_PRODUCT_COMPLETION_V1_P1 = 0
PRODUCT_V1_IMPLEMENTATION = CLOSED
CONTROLLED_ORGANIZATION_PROVISIONING_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
CONTROLLED_ORGANIZATION_PROVISIONING_V1_INTEGRATED_ON_MAIN = YES
CONTROLLED_ORGANIZATION_PROVISIONING_V1_COMMIT = 6ad2f4b78b3dbd72dbb286107c6ac04e8dafcc9c
ADDITIONAL_USER_OPERATOR_TOOLING_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
ADDITIONAL_USER_OPERATOR_TOOLING_V1_INTEGRATED_ON_MAIN = YES
ADDITIONAL_USER_OPERATOR_TOOLING_V1_COMMIT = 47d18c3134e1239c3934a995541a9ca352587084
PRODUCTION_PILOT_READINESS_V1 = COMPLETE / OWNER_ACCEPTED
MATERIAL_READINESS_V5B = COMPLETE / OWNER_ACCEPTED / INTEGRATED
MATERIAL_READINESS_V5B_PR = 37
MATERIAL_READINESS_V5B_MERGE_COMMIT = 6f53c58e1d96ab692236953abadf02f5e41ee5f9
EXTERNAL_PRODUCTION_HANDOFF_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
EXTERNAL_PRODUCTION_HANDOFF_V1_PR = 38
EXTERNAL_PRODUCTION_HANDOFF_V1_MERGE_COMMIT = 488e99c0fc35edb6f271bb9f286340bd1a1ac05e
QC_REWORK_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
QC_REWORK_V1_INTEGRATED_ON_MAIN = YES
QC_REWORK_V1_COMMIT = 259b804ae2506b6ca1d2b19054f40f7993985537
OWNER_ACCEPTED_PRODUCTION_PILOT_READINESS_V1 = YES
PREFLIGHT_ENGINE = SYNTHETICALLY_PROVEN
REAL_ENVIRONMENT_PREFLIGHT = NOT_RUN
DEPLOY_PRODUCTION = HOLD
CUTOVER = HOLD
FIRST_REAL_BUSINESS_OPERATION = HOLD
NEXT_PROGRAM = REAL_ENVIRONMENT_PREFLIGHT / PRODUCTION_PILOT
NEXT_PROGRAM_STATUS = NOT_STARTED / OWNER_GO_REQUIRED
PREVIOUS_CAP0 = SUPERSEDED_IN_PART_BY_OWNER_WORKLOAD_CORRECTION
PLANNING_CAPACITY_V1_PREFLIGHT = COMPLETE
PLANNING_CAPACITY_V1_OWNER_DECISIONS = SUPERSEDED_IN_PART
CAP0 = SUPERSEDED_IN_PART
CAP0_MERGE_COMMIT = a841399eda433fba4d7b95b5824fe1ffdd88fbed
CAP1 = SUPERSEDED_BY_PLN1
CAP2 = CANCELLED
CAP3 = SUPERSEDED_BY_PLN1_PROJECTION
PLN0 = COMPLETE
PLN1 = COMPLETE / OWNER_ACCEPTED
PLN2 = COMPLETE / OWNER_ACCEPTED
OPERATIONS_CONTROL_V1 = COMPLETE / OWNER_ACCEPTED
PRODUCT_ASSEMBLY_FIRST_CLASS_JOB = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_OPERATIONS_CONTROL_V1 = YES
OPERATIONS_CONTROL_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PLN3 = NOT_STARTED
EXECUTION_REALITY_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_EXECUTION_REALITY_V1 = YES
ACTUAL_DURATION_V1 = COMPLETE / OWNER_ACCEPTED
MACHINE_RUN_V1 = COMPLETE / OWNER_ACCEPTED
PLANNED_VS_ACTUAL_TIME_V1 = COMPLETE / OWNER_ACCEPTED
EXECUTION_REALITY_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PLANNING_IMPLEMENTATION = OWNER_ACCEPTED
OWNER_ACCEPTED_PLANNING_IMPLEMENTATION = YES
PLN1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
CAPACITY_IMPLEMENTATION = CANCELLED_WEEKLY_SUPPLY
SCHEDULING = NOT_STARTED / OUT_OF_SCOPE_V1
MEMBER_DAG_COMPOSITION_CORRECTIONS = DEFERRED / NOT_CAPACITY_BLOCKER
PLANNING_CAPACITY_CANON = docs/architecture/PLANNING_CAPACITY_V1_CANON.md
CONFIGURATION_FIRST_CANON = docs/architecture/WORKOS_CONFIGURATION_FIRST_CANON.md
VISUAL_LANGUAGE_CANON = docs/architecture/WORKOS_VISUAL_LANGUAGE_CANON_V1.md
UI_STYLE_ARCHITECTURE_CANON = docs/architecture/WORKOS_UI_STYLE_ARCHITECTURE_V1.md
POST_LOGIN_UI_DIRECTION = INDUSTRIAL_HARDWARE_FUTURE_INTELLIGENCE
NEXT_POST_LOGIN_UI_SURFACE = CERERI_DE_OFERTA
REQUESTS_UI_PILOT = OWNER_DIRECTED / NOT_STARTED
PRODUCT_ASSEMBLY_CONTRACT_V1 = OWNER_ACCEPTED_DIRECTION
PRODUCT_ASSEMBLY_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_PRODUCT_ASSEMBLY_V1 = YES
PRODUCT_ASSEMBLY_IMPLEMENTATION = COMPLETE / INTEGRATED
PRODUCT_ASSEMBLY_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
VOLUMETRIC_LOGO_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_VOLUMETRIC_LOGO_V1 = YES
PRODUCT_ASSEMBLY_V2 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_PRODUCT_ASSEMBLY_V2 = YES
VOLUMETRIC_LOGO_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PRODUCT_ASSEMBLY_V2_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
HOST_CONTEXT_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_HOST_CONTEXT_V1 = YES
MOUNTING_INTERFACE_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_MOUNTING_INTERFACE_V1 = YES
SITE_INSTALLATION_VERTICAL_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_SITE_INSTALLATION_VERTICAL_V1 = YES
HOST_CONTEXT_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
MOUNTING_INTERFACE_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
SITE_INSTALLATION_VERTICAL_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
LOGO_DEFAULT_ENABLEMENT = DISABLED
PRODUCT_ASSEMBLY_CANON = docs/architecture/WORKOS_PRODUCT_ASSEMBLY_CONTRACT_V1.md
CONFIGURATION_FIRST_IMPLEMENTATION = CF1_COMPLETE_AND_CF2_CF3_COMPLETE_AND_CF4_COMPLETE
CF1_COMMERCIAL_VERTICAL_V1 = COMPLETE
CF1_OWNER_ACCEPTED_IMPLEMENTATION = YES
CF1_INTEGRATED_ON_MAIN = YES
CF1_MERGE = COMPLETE
MERGE_COMMIT = ec899ba294f37e614617256260727bd9eb61d6e3
PR_8 = MERGED
CF2_CF3_TECHNICAL_CONFIGURATION_V1 = COMPLETE
CF2 = COMPLETE
CF3 = COMPLETE
CF2_CF3_OWNER_ACCEPTED_IMPLEMENTATION = YES
CF2_CF3_INTEGRATED_ON_MAIN = YES
CF2_CF3_MERGE = COMPLETE
CF2_CF3_MERGE_COMMIT = 8e573617d0db8378961cce3dc6b3cbb74691511a
PR_10 = MERGED
CF4 = COMPLETE
CF4_NARROW_CONFIGURABLE_FORMULA_FOUNDATION_V1 = COMPLETE
CF4_OWNER_ACCEPTED_IMPLEMENTATION = YES
CF4_INTEGRATED_ON_MAIN = YES
CF4_MERGE = COMPLETE
CF4_MERGE_COMMIT = 1c91f9fd7f7d57bc91b16d1baed90eabee4581bb
PR_12 = MERGED
CF5 = NOT_STARTED
STANDALONE_CF5_REQUIRED_BEFORE_LETTERS = NO
REMAINING_CONFIGURATION_FIRST_WORK = DOMAIN_BY_DOMAIN_WHEN_REQUIRED
LETTERS_PRODUCT_TRUTH_V1 = COMPLETE
LETTERS_PRODUCT_TRUTH_V1_OWNER_ACCEPTED_IMPLEMENTATION = YES
LETTERS_PRODUCT_TRUTH_V1_INTEGRATED_ON_MAIN = YES
LETTERS_PRODUCT_TRUTH_V1_MERGE = COMPLETE
LETTERS_PRODUCT_TRUTH_V1_MERGE_COMMIT = bb3c80b7f500b8b71c15106140ca55af1faf70d9
PR_15 = MERGED
ACM_PRODUCT_TRUTH_V1 = COMPLETE
ACM_PRODUCT_TRUTH_V1_OWNER_ACCEPTED_IMPLEMENTATION = YES
ACM_PRODUCT_TRUTH_V1_INTEGRATED_ON_MAIN = YES
ACM_PRODUCT_TRUTH_V1_MERGE = COMPLETE
ACM_PRODUCT_TRUTH_V1_MERGE_COMMIT = 1583c458fd4c6e3d06d48629b954afabcb23b149
PR_17 = MERGED
PRODUCT_ENABLEMENT_ADMIN_V1 = COMPLETE
PRODUCT_ENABLEMENT_ADMIN_V1_OWNER_ACCEPTED_IMPLEMENTATION = YES
PRODUCT_ENABLEMENT_ADMIN_V1_INTEGRATED_ON_MAIN = YES
PRODUCT_ENABLEMENT_ADMIN_V1_MERGE = COMPLETE
PRODUCT_ENABLEMENT_ADMIN_V1_MERGE_COMMIT = b082b1a8a9288aac59ae0d3a34915415500107e1
PR_19 = MERGED
PEOPLE_AND_MACHINE_ADMIN_V1 = COMPLETE
PEOPLE_AND_MACHINE_ADMIN_V1_INTEGRATED_ON_MAIN = YES
PEOPLE_ADMIN_V1 = COMPLETE
PEOPLE_ADMIN_V1_INTEGRATED_ON_MAIN = YES
PEOPLE_ADMIN_V1_MERGE_COMMIT = a82a8046c884a09c42944068e98616a9712dc630
PR_21 = MERGED
MACHINE_WORKCENTER_ADMIN_V1 = COMPLETE
MACHINE_WORKCENTER_ADMIN_V1_INTEGRATED_ON_MAIN = YES
MACHINE_WORKCENTER_ADMIN_V1_MERGE_COMMIT = 27fb3f3bd57423f72daffc6e4989ddc990bf8d29
PR_22 = MERGED
PEOPLE_ELIGIBILITY_CAPABILITY_COVERAGE_CLOSURE = COMPLETE
PEOPLE_ELIGIBILITY_CAPABILITY_COVERAGE_INTEGRATED_ON_MAIN = YES
PEOPLE_ELIGIBILITY_CAPABILITY_COVERAGE_MERGE_COMMIT = ab3313199b7d278d364f3497e4e2c918dbd6354d
PR_23 = MERGED
CURRENT_SUPPORTED_PRODUCT_UNMAPPED_PEOPLE_CAPABILITIES = []
PRODUCT_ENABLEMENT = ORGANIZATION_SCOPED
CONFIGURATION_SURFACE = /admin/products
CURRENT_TWO_PRODUCTS_DEFAULT = ENABLED
DEFAULT_DERIVED_FROM_ALL_REGISTRY_TEMPLATES = NO
FUTURE_UNCONFIGURED_PRODUCT = FAIL_CLOSED
HISTORICAL_LIFECYCLE = PRESERVED
ACM_PRODUCT_CODE = PRD-ACM-CASSETTE-NONE
ACM_TEMPLATE_VERSION = 2
CLIENT_PRODUCT_DEFINITION_AUTHORITY = REMOVED
VALUES_CRV1_AUTHORITY = REQUIRED
GENERIC_ACCEPTANCE_BOUNDARY = CLOSED
CURRENT_FIRST_LETTERS_SKU = PRD-LETTERS-FRONTLIT-PLEXI-AL06
CURRENT_SKU_MODEL = SPECIFIC_PRODUCT_TEMPLATE_SKU
NEXT_WAVE_AUTHORIZED = NO
FORMULA_CONFIGURABILITY_FULLY_DELIVERED = NO

REAL_CLOUD_WRITE = HOLD
REAL_DB_WRITE = HOLD
DEPLOY = HOLD
CUTOVER = HOLD
FIRST_REAL_BUSINESS_OPERATION = HOLD
REAL_HUB_MEDIA_CLOUD_ROOT_ACCESS = HOLD
```

`WORKOS_PO_CLOUD_RUNTIME_AND_RECOVERY_V1` is complete as isolated synthetic proof. It did not access or cut over the real HUB MEDIA Cloud root. See `docs/PRODUCTION_RUNTIME.md`.

Normal WorkOS product startup is SaaS/Cloud-only and fail-closed. `WORKOS_LOCAL_ROOT` is not a product mode. Explicit single-plane helpers remain for isolated tests only. Local loopback runtimes and synthetic Cloud roots are engineering infrastructure, not a customer product variant.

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
SEPARATE_LOCAL_PRODUCT_CODE = NO
SEPARATE_CLOUD_PRODUCT_CODE = NO
CLIENT_SPECIFIC_FORKS = NO
ORGANIZATION_TENANCY = PRESERVED
HUB_MEDIA = VALIDATION_ORGANIZATION_NOT_CODE_FORK
NORMAL_CUSTOMER_REQUIRES_CURSOR = NO
NORMAL_CUSTOMER_REQUIRES_SOURCE_ACCESS = NO
NORMAL_CUSTOMER_REQUIRES_DIRECT_SQLITE_EDIT = NO
```

Shared: frontend, API, domain, business logic, migrations, Product Truth.

The living product journey remains:

```text
AUTH → CLIENT → CERERE → CONFIGURATOR → OFERTA → ACCEPTANCE → LUCRARE → PRODUCTION RELEASE → ATELIER → EXECUTION → COMPLETE → PLANNED VS ACTUAL
```

```text
CONTROLLED_PLATFORM_OPERATOR_PROVISIONING = IMPLEMENTED
CUSTOMER_SELF_SERVICE_PROVISIONING_UX = DEFERRED
PRODUCTION_ORG_PROVISIONING_UX = DEFERRED / ADMIN_TOOLING_DEBT / NONBLOCKING
ADMIN_TOOLING_DEBT = RECORDED_NOT_IMPLEMENTED
```

Controlled platform operator provisioning (`pnpm cloud:provision-organization`) and additional Cloud users (`pnpm cloud:add-organization-user`) are implemented. Recorded deferred admin debt remains nonblocking: self-service signup, email verification, password recovery, MFA, billing/subscriptions, production organization provisioning UX, commercial onboarding automation. People Admin V1 and Machine/Workcenter Admin V1 are complete. Do not build remaining admin debt without a later Owner GO.

## Authority after engine consolidation

```text
PRESENTATION_AUTHORITY = workos-po root frontend
BUSINESS_ENGINE_AUTHORITY = workos-po/apps/api + workos-po/packages/domain
PERSISTENCE_IMPLEMENTATION_AUTHORITY = workos-po/apps/api
REAL_BUSINESS_DATA = external persistent WorkOS data root / Operational Planes
```

Source code lives in this repository. Real business data must not live in Git. `WORKOS_CLOUD_ROOT` remains external persistent storage. Copying the engine did not copy or migrate real customer data.

`office952/workos-final` and `office952/workos-ui20` are historical provenance. They are not continuing development authorities.

## Tooling advisory

```text
ENGINE_LINT_COVERAGE = REQUIRED
```

Engine lint is active for `apps/api` and `packages/domain`. Root `pnpm lint` remains frontend-only.

## Historical UI20 presentation phases

These phases record the accepted presentation program. They are not the living product-program stop.

| Phase | Scope | Status |
| --- | --- | --- |
| PHASE 0 | Repository isolation bootstrap | COMPLETE |
| PHASE 1 | API boundary audit | COMPLETE |
| PHASE 2 | WorkOS UI20 Foundation implementation | OWNER_ACCEPTED |
| PHASE 3 | Golden Spine / integrated presentation implementation | OWNER_ACCEPTED |
| PHASE 4 | Owner runtime + visual review | COMPLETE / OWNER_ACCEPTED |
| PHASE 5 | Coverage expansion | SUPERSEDED_AS_LIVING_STOP |
| PHASE 6 | Cutover planning | SUPERSEDED_AS_LIVING_STOP |

```text
OWNER_ACCEPTED_FOUNDATION = YES
OWNER_ACCEPTED_REFERENCE_SLICE = YES
OWNER_ACCEPTED_GOLDEN_SPINE = YES
OWNER_ACCEPTED_HIGH_FIDELITY_FIGMA_V1 = YES
OWNER_ACCEPTED_IMPLEMENTATION = YES
OWNER_ACCEPTED_IMPLEMENTATION_HEAD = fcd84c9c1ed6e4a5e55f66a466592fde919d0e00
OWNER_ACCEPTED_IMPLEMENTATION_DATE = 2026-09-17
TRANSPORT_CONTRACT_ID = workos-ui-contract-v1
```

Owner acceptance of UI20 covers Foundation, Reference Slice, Golden Spine, UI/UX Final Closure, Cloud Auth + organization/user shell, the final auth visual correction, and Owner runtime / visual review.

`docs/GOLDEN_SPINE_COMPLETION_V1.md` is a historical UI20 execution artifact. It is not living repository or engine authority.

## Accepted UX advisories

These remain accepted V1 presentation facts. Do not reopen them without a later Owner GO.

```text
LOGIN_GATE = INTENTIONALLY_MINIMAL
ACCOUNT_CLUSTER_1920 = RIGHT_EDGE_ANCHORED
EMAIL_768 = MAY_ELLIPSIZE_AS_SECONDARY_METADATA
```

## Known product follow-up

Investigated and runtime-proven on isolated synthetic SaaS (same Client Nord / Cerere litere Nord / LETTERS / NORD job). Do not work around engine truth in the UI.

```text
QUOTE_SNAPSHOT_CUSTOMER_REQUEST = FIXED
JOB_TO_ATELIER_JOB_CONTEXT = FIXED
CONFIGURATOR_FREEZE_RUNTIME = FIXED

UI20_ACCEPTANCE_BLOCKER = NO
PRODUCT_FOLLOW_UP = NO
```

`QUOTE_SNAPSHOT_CUSTOMER_REQUEST`: scoped quote GET now carries the customer snapshot plus the request sibling from commercial-request links. Frozen quote UI showed Client Nord and Deschide cererea.

`JOB_TO_ATELIER_JOB_CONTEXT`: inbox/plan carry `jobId`; job opens `/atelier?job=`; execution honors `?task=` / `?job=` and advances off a completed task query. Atelier listed the same NORD plan (12 tasks).

`CONFIGURATOR_FREEZE_RUNTIME`: owner seller setup is in the configurator; freeze surfaces API reasons. The historical synthetic proof happened to freeze after owner-confirmed cost evidence (existing EIC, supported owner resource PATCH — not a schema change). That was the old proof state, not the current product requirement: numeric `NEEDS_VERIFICATION` evidence may participate in calculations.

```text
COST_CALCULABILITY != COST_VERIFICATION
NUMERIC_CONFIRMED = CALCULABLE
NUMERIC_NEEDS_VERIFICATION = CALCULABLE
NUMERIC_NEEDS_VERIFICATION = NON_BLOCKING
NUMERIC_NEEDS_VERIFICATION = VISIBLE_WARNING
MISSING_NUMERIC_VALUE = NO_ZERO
MISSING_NUMERIC_VALUE = NO_INVENTION
MISSING_NUMERIC_VALUE = BLOCK_DEPENDENT_CALCULATION_ONLY
```

Owner confirmation is not required merely for a calculation to run or for calculated pricing to be available. Operator skills and machines are explicit organization truth: they are not invented in Atelier or Execution. The journey consumes configured providers and People qualifications. People Admin V1 and Machine/Workcenter Admin V1 are complete.

## Configuration-First Foundation V1

Primary User Journey is complete. Configuration-First remains canonical: changeable business values must not permanently require source-code edits, and they must not remain silent in source. Not every source constant is organization configuration.

Architecture ownership: `docs/architecture/WORKOS_CONFIGURATION_FIRST_CANON.md`.

Product Enablement Admin V1 is complete after Owner acceptance and merge of PR #19. Letters Product Truth V1 and ACM Product Truth V1 remain complete. People and Machine Admin V1 is complete. Standalone CF5 is not required first. Remaining Configuration-First work is domain-by-domain when actual product work requires it. Execution Expansion V1 is Owner-accepted and integrated. Planning Workload V1 remains Owner-accepted; the living global program is owned by the Current program section of this roadmap. PLN1 is Owner-accepted. PLN2 and Operations Control V1 are Owner-accepted. PLN3 is not started. Next wave is unauthorized.

```text
WORKOS = CONFIGURATION-FIRST BUSINESS ENGINE
NO_SILENT_BUSINESS_TRUTH = CANONICAL
CHANGEABLE_BUSINESS_VALUES_IN_SOURCE = MIGRATION_TARGET_NOT_DESIRED_END_STATE
GENERIC_MEGA_SETTINGS_BLOB = REJECTED
UNBOUNDED_NO_CODE_ERP_BUILDER = NO
NO_UNIVERSAL_SCOPE_PRECEDENCE = YES
HISTORICAL_REWRITE = NO
CUSTOMER_WITHOUT_CURSOR = REQUIRED
IMPLEMENTATION_AUTHORIZED = CF1_COMPLETE_AND_CF2_CF3_COMPLETE_AND_CF4_COMPLETE
DB_IMPLEMENTATION_AUTHORIZED = COMMERCIAL_POLICY_VERSIONS_AND_TECHNICAL_SETTING_VERSIONS_AND_FORMULA_VERSIONS
CF1_OWNER_ACCEPTED_IMPLEMENTATION = YES
CF2_CF3_TECHNICAL_CONFIGURATION_V1 = COMPLETE
CF2_CF3_OWNER_ACCEPTED_IMPLEMENTATION = YES
CF2_CF3_INTEGRATED_ON_MAIN = YES
CF2_CF3_MERGE = COMPLETE
CF2_CF3_MERGE_COMMIT = 8e573617d0db8378961cce3dc6b3cbb74691511a
PR_10 = MERGED
NEXT_WAVE_AUTHORIZED = NO
```

| Wave | Scope | Status | Authorization |
| --- | --- | --- | --- |
| CF0 | Configuration-First canon / documentation | COMPLETE | documentation wave |
| CF1 | CF1_COMMERCIAL_VERTICAL_V1: organization commercial defaults, quote-specific commercial terms, explicit pricing method, one additive `commercial_policy_versions` table, narrow resolver, `/admin/commercial`, engine consumption, snapshot provenance, manual product pricing | COMPLETE | Owner-accepted and merged on main (`ec899ba`, PR #8) |
| CF2 | Narrow technical resolver / audit / snapshot provenance for three LIGHTING_FRONT_LED settings | COMPLETE | Owner-accepted and merged on main (`8e57361`, PR #10) |
| CF3 | `/admin/technical` for the same three LIGHTING_FRONT_LED settings | COMPLETE | Owner-accepted and merged on main (`8e57361`, PR #10) |
| CF4 | Narrow configurable formula foundation + `/admin/formulas` for three LIGHTING_FRONT_LED derived results | COMPLETE | Owner-accepted and merged on main (`1c91f9f`, PR #12) |
| CF5 | Remaining Configuration-First migrations, only as domain-owned work when later product work requires them. Not a standalone mandatory gate before Letters. | NOT_STARTED | later domain-owned Owner GO |

```text
ORGANIZATION_COMMERCIAL_POLICY = DEFAULTS
QUOTE_COMMERCIAL_TERMS = JOB_INPUT
NEGOTIATED_QUOTE_OVERRIDE = SUPPORTED
MANUAL_FIXED_PRODUCT = SUPPORTED
CUSTOMER_COMMERCIAL_DEFAULT = FUTURE_OPTIONAL_LAYER
ADMIN_CONFIGURATION_NAVIGATION = one L1 Administration entry + domain-owned L2
ORGANIZATION_COMMERCIAL_DEFAULT → QUOTE DRAFT TERMS → FROZEN QUOTE
NEGOTIATION_AFTER_FREEZE → NEW QUOTE REVISION
FROZEN_QUOTE_MUTATION = NO
ACCEPTANCE_TARGETS_EXACT_SNAPSHOT = YES
```

CF1 was previously recorded as `IMPLEMENTED_IN_REVIEW` while on the review branch. That marker was branch-local evidence, not Owner acceptance. Owner acceptance and merge are now complete.

CF2+CF3 technical configuration V1 is complete: organization-local versions for `ledPitchMm`, `ledModulePowerW`, and `psuReservePercent` only. Owner acceptance and merge on main are complete (`8e57361`, PR #10).

CF4 narrow configurable formula foundation V1 is complete, Owner-accepted, and integrated on main through PR #12 / merge commit `1c91f9f`. It contains only the three LIGHTING_FRONT_LED derived formulas (`ledModuleQuantity`, `totalLedLoadW`, `requiredPsuCapacityW`), with one domain evaluator, typed structured AST, semantic save validation, organization-local versioning, migration `031_formula_versions.sql`, `/admin/formulas`, and frozen Quote → Order → Production formula provenance. `selectPsuUnits` remains code-owned. CF5 remains NOT_STARTED and is not a standalone mandatory gate before Letters.

CF1 does not migrate technical settings. CF2+CF3 migrates only the three LIGHTING_FRONT_LED settings. CF4 does not migrate PSU selection, ACM, Letters Product Truth, or remaining source-held values. Real Cloud/DB access remains unauthorized.

## Letters Product Truth V1

```text
LETTERS_PRODUCT_TRUTH_V1 = COMPLETE
OWNER_ACCEPTED_IMPLEMENTATION = YES
INTEGRATED_ON_MAIN = YES
PR_15 = MERGED
MERGE_COMMIT = bb3c80b7f500b8b71c15106140ca55af1faf70d9
CLIENT_PRODUCT_DEFINITION_AUTHORITY = REMOVED
VALUES_CRV1_AUTHORITY = REQUIRED
GENERIC_ACCEPTANCE_BOUNDARY = CLOSED
STANDALONE_CF5_REQUIRED_BEFORE_LETTERS = NO
REMAINING_CONFIGURATION_FIRST_WORK = DOMAIN_BY_DOMAIN_WHEN_REQUIRED
CURRENT_FIRST_LETTERS_SKU = PRD-LETTERS-FRONTLIT-PLEXI-AL06
MODEL = SPECIFIC_PRODUCT_TEMPLATE_SKU
CUSTOMER_OPERABLE_WITHOUT_CURSOR = YES_FOR_EXISTING_SKU
NO_CLIENT_CODE_FORK = YES
PRODUCT_ENABLEMENT = ORGANIZATION_SCOPED
NEXT_PROGRAM_PRIORITY = EXECUTION_EXPANSION_V1
NEXT_PROGRAM_STATUS = PREFLIGHT_REQUIRED
NEXT_WAVE_AUTHORIZED = NO
```

Accepted product mutation authority is server ProductTemplate + FormSchema + DraftValues + resolved organization technical settings + resolved organization formulas + crv1, reconstructed on the server. A client-submitted ProductDefinition is not accepted mutation authority. `/compile` remains a diagnostic/compile contract. Definition-only confirm, quote freeze, and accepted production fail closed.

Organizations can enable or disable shared ProductTemplates for new work through `/admin/products`.

Current first Letters SKU is a specific product template. Fixed construction remains product identity, not organization-wide technical settings:

```text
face.materialFamily = plexiglas
face.thicknessMm = 3
face.opticalType = opal
volume.materialFamily = aluminium
volume.thicknessMm = 0.6
back.materialFamily = forex
back.thicknessMm = 10
lighting.mode = front_lit
```

Current order/job options remain product option truth: volume depth 30 / 60 / 80 / 100 mm; face finish none / vinyl; volume finish none / vinyl / painted. Confirmed face area and confirmed perimeter remain job/operator inputs.

These values describe this current SKU. They are not universal HUB MEDIA platform law. A later Owner Product Truth decision may change this SKU or add another.

Different constructions such as other Plexiglas / aluminium / Forex thicknesses, halo or reverse illumination, or full aluminium should normally become additional product templates / SKUs / resource identities, not organization technical-setting overrides of this SKU. Do not implement those products now.

After CF4, preferred living sequence:

1. Letters Product Truth V1
2. domain-owned Configuration-First migrations only when required by actual product work
3. ACM Product Truth
4. People and Machine Admin V1
5. execution expansion
6. planning / workload

Letters Product Truth V1, ACM Product Truth V1, Product Enablement Admin V1, and People and Machine Admin V1 are complete. Execution Expansion V1 is Owner-accepted and integrated. Planning Workload V1 is Owner-accepted. The living global program is owned by the Current program section of this roadmap. PLN1, PLN2, and Operations Control V1 are Owner-accepted. The previous CAP0 weekly-capacity contract is superseded in part. PLN0 is canon correction only. Weekly provider `availableMinutes` is cancelled. Member DAG / composition corrections remain deferred and are not a Planning blocker. CF5 remains NOT_STARTED and is not selected.

## ACM Product Truth V1

```text
ACM_PRODUCT_TRUTH_V1 = COMPLETE
OWNER_ACCEPTED_IMPLEMENTATION = YES
INTEGRATED_ON_MAIN = YES
PR_17 = MERGED
MERGE_COMMIT = 1583c458fd4c6e3d06d48629b954afabcb23b149
ACM_PRODUCT_CODE = PRD-ACM-CASSETTE-NONE
ACM_TEMPLATE_VERSION = 2
ACM_FORM_SCHEMA_VERSION = prd-acm-cassette-none-form-v2
MODEL = SPECIFIC_PRODUCT_TEMPLATE_SKU
DEPTH = FREE_NUMERIC_MM
SECOND_RETURN = OPTIONAL_NUMERIC_MM
FOLD_COUNT = REMOVED
MOUNTING_SYSTEM = REMOVED
FRAME_CLEARANCE = ORGANIZATION_CONFIGURABLE_VERSIONED
FRAME_CLEARANCE_DEFINITION_ID = STEEL_INTERNAL_FRAME.frameClearanceMm
FRAME_CLEARANCE_SCOPE = ORGANIZATION
FRAME_CLEARANCE_STARTER = 2 mm
PRODUCT_SCOPED_TECHNICAL_SETTING_RESOLUTION = YES
CLIENT_PRODUCT_DEFINITION_AUTHORITY = REMOVED
VALUES_CRV1_AUTHORITY = REQUIRED
GENERIC_ACCEPTANCE_BOUNDARY = CLOSED
CUSTOMER_OPERABLE_WITHOUT_CURSOR = YES_FOR_EXISTING_SKU
NO_CLIENT_CODE_FORK = YES
PRODUCT_ENABLEMENT = ORGANIZATION_SCOPED
DB_MIGRATION_REQUIRED = NO
NEXT_PROGRAM_PRIORITY = EXECUTION_EXPANSION_V1
NEXT_PROGRAM_STATUS = PREFLIGHT_REQUIRED
NEXT_WAVE_AUTHORIZED = NO
```

Current ACM SKU identity is a specific product template, not universal ACM law:

```text
face.materialFamily = acm
face.thicknessMm = 3
face.finish = none
back.materialFamily = steel
lighting = none
```

Current order/job geometry is numeric Product Truth: `face.widthMm`, `face.heightMm`, free positive `face.cassetteDepthMm` (prima întoarcere / adâncime / perete casetă), and optional `face.backReturnMm` (a doua întoarcere / buză spate). Missing or 0 backReturn means no second return. `root.mountingSystem` and `face.foldCount` are not current V2 Product Truth.

Developed blank is the current rectangular numeric basis, not nesting, DXF, SVG, CAM, or production-graphics parsing:

```text
blankWidth = width + 2 * (depth + backReturn)
blankHeight = height + 2 * (depth + backReturn)
```

Accepted proof: 3000 × 500, depth 80, backReturn 25 → blank 3210 × 710 → 2.2791 m².

Frame outer dimension = panel dimension − 2 × ACM thickness − organization `frameClearanceMm`. The 2 mm starter is organization-versioned technical-setting default, not immutable platform law. Owner may edit it on `/admin/technical`. Members are read-only. Later setting changes do not rewrite frozen snapshots.

Product-scoped technical-setting resolution: ACM requires `STEEL_INTERNAL_FRAME.frameClearanceMm`. Letters requires only its own lighting settings. An ACM clearance change invalidates ACM crv1 and does not invalidate a Letters crv1. Missing ACM clearance blocks ACM only. Starter upgrade is additive and idempotent. `ADOPT_EXISTING` does not silently seed ACM truth.

Accepted mutation authority remains server ProductTemplate + FormSchema + DraftValues + applicable organization technical settings + applicable formulas + crv1. Client ProductDefinition has zero authority.

Organizations can enable or disable shared ProductTemplates for new work through `/admin/products`. Do not treat Product Enablement as CF5 complete. Weekly capacity supply remains cancelled. Living program status is the Current program section.

## Product Assembly Contract V1

Cross-cutting architecture direction so Configurator design does not invent a mega-template or absorb ACM into Letters BACK. Narrow V1 is Owner-accepted and integrated. It is not the current program and it does not authorize the next wave.

```text
PRODUCT_ASSEMBLY_CONTRACT_V1 = OWNER_ACCEPTED_DIRECTION
PRODUCT_ASSEMBLY_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_PRODUCT_ASSEMBLY_V1 = YES
PRODUCT_ASSEMBLY_IMPLEMENTATION = COMPLETE / INTEGRATED
PRODUCT_ASSEMBLY_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PRODUCT_ASSEMBLY_V1_INTEGRATED_COMMIT = 006e60b593a0f522d96b4bcc3c4b317e06a8f75d
PRODUCT_ASSEMBLY_CANON = docs/architecture/WORKOS_PRODUCT_ASSEMBLY_CONTRACT_V1.md
ASSEMBLY_KIND = SIGN_ASSEMBLY_ACM_LETTERS_V1
SUPPORT_PANEL = PRD-ACM-CASSETTE-NONE
SIGNAGE_LETTERS = PRD-LETTERS-FRONTLIT-PLEXI-AL06
RELATION = LETTERS_ON_ACM_PANEL
ONE_PRODUCT_TRUTH = YES
CHILD_PRODUCT_TRUTH = INDEPENDENT
NO_ABSORPTION = YES
TECHNICAL_COMPOSITION_COMMERCIAL_LINES_COUPLED = NO
```

Accepted V1 is ACM plus Letters: typed AssemblyDefinition, AssemblyTruth, AssemblyAggregate, `LETTERS_ON_ACM_PANEL`, a grouped assembly quote, an immutable order, production release, and one combined Execution Plan with mount, assembly QC, and final packing. PLN1 compatibility and organization enablement behavior remain. AssemblyTruth references child ProductTruth identity and hash, child ProductAggregate hash, member roles, and relations. AssemblyQuote owns child quote snapshot identity and commercial values. Repricing a child quote is not a technical Assembly change.

Volumetric Logo V1 and Product Assembly V2 are Owner-accepted. They do not replace V1 and they do not change the Planning program.

```text
VOLUMETRIC_LOGO_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_VOLUMETRIC_LOGO_V1 = YES
LOGO_PRODUCT = PRD-LOGO-FRONTLIT-PLEXI-AL06
LOGO_MODEL = ONE_HOMOGENEOUS_SET
LOGO_DEFAULT_ENABLEMENT = DISABLED
PRODUCT_ASSEMBLY_V2 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_PRODUCT_ASSEMBLY_V2 = YES
ASSEMBLY_V2_KIND = SIGN_ASSEMBLY_ACM_SIGNAGE_V2
ASSEMBLY_V2_CARDINALITY = 1 ACM + 1 Logo + optional 0..1 Letters
VOLUMETRIC_LOGO_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PRODUCT_ASSEMBLY_V2_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
LEGACY_NAMING_DEBT = ProductAggregate.inscription is a generic display designation for some products
LEGACY_PROCESS_NAMING = some shared process IDs retain LETTER naming
LEGACY_DISPLAY_DESIGNATION = ProductAggregate.inscription also transports generic product designation
GLOBAL_MOBILE_NAV_CLIPPING = existing shell debt around narrow viewport
```

Logo V1 reuses the front-lit Letters fabrication stack as this SKU's identity: Plexiglas 3 mm opal, aluminium 0.6 mm, Forex 10 mm, front-lit LED, depths 30/60/80/100. Confirmed area and perimeter are operator totals for the whole set. There is no piece collection. Logo stays disabled until the organization enables it. Assembly V2 adds `LOGO_ON_ACM_PANEL` and, when Letters is present, a separate `MOUNT_LETTERS_ON_PANEL`. `MOUNT_LOGO_ON_PANEL` waits for the panel and the logo, not for Letters.

Still not implemented: ACM segmentation, generic graph editor, recursive assemblies, CAD positioning, mounting hardware BOM, PLN3, and Scheduling.

Product Assembly V1 acceptance advisories, not a correction wave:

- The accepted ACM + Letters sale is one first-class job on `/lucrari`. That row is Owner-accepted with Operations Control V1.
- repeated "Rezumat ansamblu" heading
- quote section order could be improved
- existing narrow navigation clipping
- execution metadata spacing / "Nealocat" density

Logo V1 and Assembly V2 acceptance advisories, not a correction wave:

- some shared process IDs retain LETTER naming
- `ProductAggregate.inscription` also transports a generic product designation; the Logo operator label remains Denumire logo
- existing shell navigation clipping on a narrow viewport

## Host Context, Mounting Interface, and Site Installation V1

Owner-accepted and integrated on main. This does not replace Planning Workload V1 and it does not authorize the next wave.

```text
HOST_CONTEXT_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_HOST_CONTEXT_V1 = YES
MOUNTING_INTERFACE_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_MOUNTING_INTERFACE_V1 = YES
SITE_INSTALLATION_VERTICAL_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_SITE_INSTALLATION_VERTICAL_V1 = YES
HOST_CONTEXT_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
MOUNTING_INTERFACE_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
SITE_INSTALLATION_VERTICAL_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
NEXT_WAVE_AUTHORIZED = NO
```

Host Context is the existing external site, facade, or customer support. It is not a ProductDefinition, ProductTruth, ProductAggregate, or commercial product line, and it must not be fabricated as a WorkOS product. Mutable authority is SiteInstallationFacts. Frozen authority is FrozenHostContextV1.

Mounting Interface is the technical connection between WorkOS work and that existing host, including V1 fixing semantics. Frozen authority is FrozenMountingInterfaceV1. It is not a product component, an assembly child, a commercial price, a hardware BOM, CAD placement, or structural engineering.

Site installation is an optional organization-configurable operational service. Provider modes are INTERNAL and SUBCONTRACTED. Organization modes remain SERVICE_DISABLED, INTERNAL, SUBCONTRACTED, and BOTH. The client price is MANUAL_FIXED_PER_REQUEST. Internal cost stays separate from that price. There is no automatic installation markup, no relation price, and no installation line on each assembly child.

Accepted lifecycle: Request, SiteInstallationFacts, provider mode, internal or subcontract cost evidence, manual client installation price, Quote, Acceptance, Order, Production Release, Execution, INSTALL_AT_SITE. Frozen downstream truth does not reread mutable request facts. ProductTruth and AssemblyTruth stay unaffected.

A standalone product with installation is the product plus one SITE_INSTALLATION service line. An assembly with installation keeps its child product sections plus exactly one SITE_INSTALLATION service line. Assembly execution remains fabrication, internal assembly mounting, assembly QC, pack, then INSTALL_AT_SITE. MOUNT_LETTERS_ON_PANEL and MOUNT_LOGO_ON_PANEL are not INSTALL_AT_SITE.

SERVICE_DISABLED leaves unrelated product and assembly work unchanged. INTERNAL and SUBCONTRACTED select that provider. BOTH requires an explicit provider-mode choice. A later organization configuration change does not rewrite frozen historical records.

```text
CUSTOMER_OPERABLE_WITHOUT_CURSOR = YES
NO_CLIENT_CODE_FORK = YES
INDEPENDENT_CODE_REVIEW = PASS
DETERMINISTIC_REGRESSION = PASS
VERIFY_ALL = PASS
SYNTHETIC_RUNTIME_PROOF = PASS
INDEPENDENT_VISUAL_REVIEW = PASS
P0 = 0
P1 = 0
UX-S0 = 0
UX-S1 = 0
REAL_DATA_USED = NO
```

Acceptance advisories, not a correction wave:

- UX-S2-01. Request / Montaj la locație is vertically long on desktop. Later global UI work may move it to the semantic two-column page model.
- UX-S2-02. Operational installation context at 390px is readable and has no horizontal overflow, and it remains visually dense in two columns. Later responsive work may stack it to one column.

Still out of scope: site electrical INCLUDED or SUBCONTRACTED pricing, mounting hardware BOM, transport and travel pricing, PLN3, Scheduling, CF5, CAD or site positioning, and crew Pontaj or GPS.

## Product Enablement Admin V1

```text
PRODUCT_ENABLEMENT_ADMIN_V1 = COMPLETE
OWNER_ACCEPTED_IMPLEMENTATION = YES
INTEGRATED_ON_MAIN = YES
PR_19 = MERGED
MERGE_COMMIT = b082b1a8a9288aac59ae0d3a34915415500107e1
PRODUCT_ENABLEMENT = ORGANIZATION_SCOPED
CONFIGURATION_SURFACE = /admin/products
AVAILABLE_MODES = ENABLED / DISABLED
OWNER_WRITE = YES
MEMBER_READ = YES
MEMBER_WRITE = NO
NEW_WORK_GATE = SERVER_AUTHORITATIVE
CURRENT_TWO_PRODUCTS_DEFAULT = ENABLED
DEFAULT_DERIVED_FROM_ALL_REGISTRY_TEMPLATES = NO
PLATFORM_DEFAULT_ENABLED_TEMPLATE_CODES_V1 = PRD-LETTERS-FRONTLIT-PLEXI-AL06; PRD-ACM-CASSETTE-NONE
FUTURE_UNCONFIGURED_PRODUCT = FAIL_CLOSED
PRODUCT_ENABLEMENT_SCOPE = NEW_WORK_ONLY
HISTORICAL_LIFECYCLE = PRESERVED
HISTORICAL_REWRITE = NO
MIGRATION = 032_organization_product_enablement_versions.sql
PRODUCT_ENABLEMENT_VERSIONED = YES
SAME_VALUE_SAVE = IDEMPOTENT
VERSION_INCREMENT = ON_CHANGE
ORG_ISOLATION = YES
PRODUCT_ENABLEMENT_IS_PRODUCT_TRUTH = NO
PRODUCT_TRUTH_CHANGED = NO
SNAPSHOT_SCHEMA_CHANGED = NO
CLIENT_PRODUCT_DEFINITION_AUTHORITY = REMOVED
VALUES_CRV1_AUTHORITY = REQUIRED
PRODUCT_ENABLEMENT_CONFIGURATION = DOMAIN_OWNED
CF5 = NOT_STARTED
CUSTOMER_OPERABLE_WITHOUT_CURSOR = YES
NO_CLIENT_CODE_FORK = YES
NEXT_PROGRAM_PRIORITY = EXECUTION_EXPANSION_V1
NEXT_PROGRAM_STATUS = PREFLIGHT_REQUIRED
NEXT_WAVE_AUTHORIZED = NO
```

Owner writes, member reads. ENABLED products appear for new work. DISABLED known products are hidden from the new-work catalog and refused by server Product routes with `product_not_enabled`. An unknown ProductTemplate remains `404`.

The current Letters and ACM templates remain available by an explicit V1 compatibility default. A future ProductTemplate does not become available merely because it exists in the shared registry. It must be explicitly enabled.

Disabling a product does not rewrite or block already-frozen Quote → Acceptance → Order → Production Release → Execution Plan → Execution records.

Product enablement is an organization-level new-work availability rule. It is not persisted inside ProductDefinition, ProductTruth, crv1, QuoteSnapshot, OrderSnapshot, or AcceptedProductionSnapshot. This capability does not complete CF5.

## People and Machine Admin V1

```text
PEOPLE_AND_MACHINE_ADMIN_V1 = COMPLETE
PEOPLE_AND_MACHINE_ADMIN_V1_INTEGRATED_ON_MAIN = YES
PEOPLE_ADMIN_V1 = COMPLETE
PEOPLE_ADMIN_V1_INTEGRATED_ON_MAIN = YES
PR_21 = MERGED
PEOPLE_ADMIN_FEATURE_HEAD = 92871d42896e37a7f068a89558927ef082f01ab2
PEOPLE_ADMIN_V1_MERGE_COMMIT = a82a8046c884a09c42944068e98616a9712dc630
PEOPLE_ADMIN_MERGED_AT = 2026-09-21T11:08:20Z
MACHINE_WORKCENTER_ADMIN_V1 = COMPLETE
MACHINE_WORKCENTER_ADMIN_V1_INTEGRATED_ON_MAIN = YES
PR_22 = MERGED
MACHINE_ADMIN_FEATURE_HEAD = 6f6794b69b2a1a9ed9c0ae0cd1583f0102678949
MACHINE_WORKCENTER_ADMIN_V1_MERGE_COMMIT = 27fb3f3bd57423f72daffc6e4989ddc990bf8d29
MACHINE_ADMIN_MERGED_AT = 2026-09-21T12:19:45Z
PEOPLE_ELIGIBILITY_CAPABILITY_COVERAGE_CLOSURE = COMPLETE
PEOPLE_ELIGIBILITY_CAPABILITY_COVERAGE_INTEGRATED_ON_MAIN = YES
PR_23 = MERGED
PEOPLE_COVERAGE_FEATURE_HEAD = 78ba693612a36a5ec3c8e3cbf8e4fa2699c572ce
PEOPLE_ELIGIBILITY_CAPABILITY_COVERAGE_MERGE_COMMIT = ab3313199b7d278d364f3497e4e2c918dbd6354d
PEOPLE_COVERAGE_MERGED_AT = 2026-09-21T12:49:26Z
CURRENT_SUPPORTED_PRODUCT_UNMAPPED_PEOPLE_CAPABILITIES = []
PROVIDER_ELIGIBILITY != EXECUTOR_ELIGIBILITY
NEXT_PROGRAM_PRIORITY = EXECUTION_EXPANSION_V1
NEXT_PROGRAM_STATUS = PREFLIGHT_REQUIRED
NEXT_PROGRAM_STARTED = NO
NEXT_WAVE_AUTHORIZED = NO
```

People Admin V1 lets an organization owner create people, assign and retire active skills, and read current eligibility. Machine/Workcenter Admin V1 lets an owner incrementally configure organization machines and workcenters. A provider capability never grants a Person qualification. A Person qualification never replaces a required provider.

Current supported-product People capability coverage after PR #23:

```text
CNC_ROUTING = MAPPED
PROFILE_FORMING = MAPPED
MANUAL_ASSEMBLY = MAPPED
VINYL_APPLICATION = MAPPED
ELECTRICAL_ASSEMBLY = MAPPED
PAINTING = MAPPED
QUALITY_CONTROL = MAPPED
PACKAGING = MAPPED
METAL_CUTTING = MAPPED
```

Locked current mappings for the three closed capabilities:

```text
VINYL_APPLICATION → SK_VINYL_APPLICATOR → Aplicare autocolant
PAINTING → SK_PAINTING → Vopsire spray / pistol
METAL_CUTTING → SK_METAL_CUTTING_OPERATOR → Operator debitare metale
```

These three mappings are current product/process truth, not universal HR policy. Unused future catalog capabilities may remain unmapped. Shared-foundation reconciliation is idempotent. Existing V1 marker is preserved and no longer blocks later shared-skill reconcile. `ADOPT_EXISTING` receives shared skill foundation only, not trusted workforce. Employee qualifications are not invented automatically.

## Unified Quotes Registry V1

```text
UNIFIED_QUOTES_REGISTRY_V1 = INTEGRATED / OWNER_ACCEPTANCE_NOT_RECORDED
PR_67 = MERGED
MERGE_COMMIT = d65c049bf76ee35e43d7613ec6cbdec14153ffea
BASE = 0fb380cb383674745686e2fc0af30270e5f56b62
SECOND_QUOTE_ENGINE = NO
SCHEMA_MIGRATION = NO
```

Oferte lists standalone product quotes and assembly quotes from one read model (`listQuoteOverview`) with an explicit `kind`. Assembly quotes remain one record in `assembly_quote_snapshots`; child member quotes are not persisted separately and cannot be double-counted. `/api/quotes/:id` resolves either kind; the assembly view is read-only, shows member sections, totals, superseded state and links to request, assembly and order. Internal cost is owner-only and never summed into the selling price.

Assembly production cost stays `PARTIAL` until the organization configures the assembly-level operations. Minimal configuration proposal, not implemented and with no invented rates:

- `MOUNT_LETTERS_ON_PANEL` / `MOUNT_LOGO_ON_PANEL`: a LABOR CostRecipe, an Owner-decided quantity basis at assembly level (for example per member or per letter) and an Owner-confirmed rate.
- `INSPECT_FINISHED_ASSEMBLY`: same three inputs.
- `PACK_PRODUCT`: `RCP_PACK_PRODUCT` and its rate already exist; only the assembly-level area basis (which member face or envelope area) needs an Owner decision.

PILOT-0 correction: configuration alone is not enough. `reconcileAssemblyEic` treats every assembly-level production operation as unpriced, so a domain change is also required. The `RCP_PACK_PRODUCT` rate reaches a new organization only as an unconfirmed platform default; whether a per-m² packing rate applies to a panel assembly is itself an Owner decision. See the assembly scope in [the pilot readiness gate](PILOT_READINESS_GATE_V1.md).

Open at the time of PR #67: customer hub and request linked-offer lists remain product-only; no assembly quote document/PDF yet. Later status: the assembly quote PDF was integrated by PR #71; the customer/request lists are addressed by the V3 candidate below.

## Assembly Commercial Acceptance V2

Recorded as a candidate; integrated by PR #74 (`498f3ca`, 2026-10-14), together with the P1 refusal of quotes whose confirmed configuration became stale. Owner acceptance is not recorded.

```text
ASSEMBLY_COMMERCIAL_ACCEPTANCE_V2 = CANDIDATE / NOT_MERGED / OWNER_ACCEPTANCE_NOT_RECORDED (historical flag; see PR #74)
ACCEPTANCE_LOCATION = ASSEMBLY_QUOTE_PAGE
SECOND_QUOTE_ENGINE = NO
SCHEMA_MIGRATION = NO
DOMAIN_CHANGE = NO
```

Owner decision: commercial acceptance happens on the frozen assembly quote (`/oferte/ansamblu/:quoteSnapshotId`), not on the assembly page. The assembly page owns composition, confirmation, rate acknowledgement and quote freezing (`Îngheață oferta`), then links to the exact frozen quote and its PDF; the confirmation action is rendered only while the assembly is `DRAFT`.

`POST /api/assemblies/:assemblyId/accept` now requires `{ quoteSnapshotId }`. The server accepts only when it equals the assembly's current snapshot and no order exists; otherwise it refuses before writing (`400 quote_identity_required`, `409 assembly_quote_superseded` with `currentQuoteSnapshotId`, `409 assembly_quote_already_accepted`). The assembly quote envelope projects `acceptance: { canAccept, reason }` from the same check (Owner only, never for superseded or ordered quotes); the assembly detail projects `quoteSnapshotId` and `quoteFreezable`. Domain acceptance (`acceptAssemblyQuote`) is unchanged.

## Commercial Total Consistency V1

```text
COMMERCIAL_TOTAL_CONSISTENCY_V1 = INTEGRATED / OWNER_ACCEPTANCE_NOT_RECORDED
PR_69 = MERGED
MERGE_COMMIT = eb3f3c4915e6c18cad91ac613af55fdde934459c
BASE = 08809b9c33e6ab104c4375c3b530fb040a66f842
SCHEMA_MIGRATION = NO
```

A standalone quote with on-site installation shows the same total in Oferte, request/customer linked-offer lists, the quote detail, the PDF and the order. `quoteSnapshotCustomerTotal` (`packages/domain/src/commercial/quoteDocument.ts`) is the single read of that total: the frozen `jobCommercial` when present, otherwise the frozen product `commercial`. It reads frozen values only; nothing is recalculated with current rates, installation is not added a second time, and production EIC is unchanged. Historical product-only (schema v1) snapshots keep their product total.

## V3 Request, Quote and Customer commercial coherence

Integrated by PR #75 (`162e98a`, 2026-10-14). Owner acceptance is not recorded.

```text
V3_REQUEST_QUOTE_CUSTOMER_COHERENCE = CANDIDATE / NOT_MERGED / OWNER_ACCEPTANCE_NOT_RECORDED (historical flag; see PR #75)
BRANCH = feat/v3-request-quote-customer-coherence
BASE = 498f3caabccba7eafeb2696d0a65ceb790f2f8cb
SECOND_QUOTE_ENGINE = NO
SCHEMA_MIGRATION = NO
DOMAIN_CHANGE = NO
PRICING_VAT_ACCEPTANCE_CHANGE = NO
```

The customer registry, customer workspace and request detail read the same composition as Oferte (`commercialQuoteOverview` in the API runtime): every frozen product and assembly snapshot once, with its existing stage, superseded flag and order. An assembly quote belongs to a customer only through its persisted `requestId` and that request's customer (the request customer is locked once a quote is linked); a quote without a request is never attached to a customer or request. Request linked offers keep product links first, then every assembly snapshot of that request, so historical versions stay separately traceable and the request's `OPEN_QUOTE` target is unchanged. The request list (Cereri) projection is unchanged. Client and request rows open product quotes on the product route and assembly quotes on `/oferte/ansamblu/:id`; superseded versions without an order show the server's superseded label instead of an acceptance stage.

## V4 Assembly Production EIC

```text
V4_ASSEMBLY_PRODUCTION_EIC = INTEGRATED_ON_MAIN (PR #76, bdf6904) / OWNER_ACCEPTANCE_NOT_RECORDED
BRANCH = feat/v4-assembly-production-eic-041
BASE = 162e98a5470211dc62cce6198e8cc58593fae158
SCHEMA_MIGRATION = 041_assembly_operation_cost_policy (organization plane, append-only)
MIGRATION_041_REAL_APPLICATION = HOLD / SEPARATE_APPROVED_PROCEDURE_REQUIRED
SECOND_PRICING_OR_COST_ENGINE = NO
COMMERCIAL_PRICE_CHANGE = NO
QUOTE_IDENTITY_ACCEPTANCE_RELEASE_CHANGE = NO
EVIDENCE = AUTOMATED_TESTS + SYNTHETIC_BROWSER_E2E (no real data)
```

Assembly-level operations (mounting letters/logo on the panel, final assembly inspection, final packaging) get an internal cost when a quote is frozen. The domain (`packages/domain/src/assembly/operationCost*.ts`) evaluates each operation to one typed outcome: `COSTED` (confirmed rate), `UNCONFIRMED_RATE` (calculable, marked as needing verification and disclosed through the existing rate acknowledgement), `INCLUDED` (organization policy says final inspection is part of other operations, cost 0), or a gap (`MISSING_POLICY`, `MISSING_QUANTITY`, `MISSING_RATE`, `INCOMPATIBLE_UNIT`). Gaps are never zero: the known total is marked `PARTIAL`. Costed lines record quantity, unit, rate, the cost-evidence row and the quantity provenance (operator person-hour estimate, or the support panel face area with its production input hash and recipe).

- Organization policy lives in `assembly_operation_cost_policy_versions` (migration 041): numbered versions, the next version only, no update or delete. Final inspection is `NOT_CONFIGURED`, `INCLUDED_IN_OTHER_OPERATIONS` or `SEPARATE_LABOR`; final packaging is `NOT_CONFIGURED` or `PANEL_FACE_AREA`. No policy reads as not configured; nothing is backfilled.
- The workshop labor rate is the cost-evidence resource `LAB-WORKSHOP-LABOR` (EUR per person-hour), created and superseded through the existing cost-evidence routes.
- Person-hour estimates are edited on the assembly (`PUT /api/assemblies/:id/operation-estimates`) until the current quote is frozen or an order exists. The frozen result is sealed into the quote snapshot with an evidence hash; `reconcileAssemblyEic` reads only that frozen evidence, so later rate or policy changes never alter a frozen quote, order or release.
- Owner administration: `GET /api/admin/assembly-operation-cost`, `POST /api/admin/assembly-operation-cost-policy` (stale versions refused). Members see modes but no amounts and cannot edit; other organizations get nothing.
- UI: section `Cost intern ansamblare` on the assembly page (Owner only) and in Administrare → Dovezi de cost. Customer prices and quote totals are unchanged.
- Typed recipe trace correction: when a production snapshot is frozen, each operation's recipe is resolved with the composition node's type id, so the frozen trace names the same recipe EIC charged (for example the sheet-panel CNC recipe for the ACM cassette face) instead of the generic process/scope recipe. Monetary EIC is unchanged; letters and logo traces are unchanged. This changes the pinned hash of the legacy identity-free fixture and the production input hash of new ACM freezes. Existing frozen snapshots are not rewritten.

Migration 041 runs automatically the first time any database is opened by a build that contains it. The runner applies each file and then records it, without one enclosing transaction; the DDL uses `IF NOT EXISTS`, and the tests prove recovery after an interruption between table creation and registration. Applying 041 to a real database still requires a separate Owner-approved procedure. Merging this candidate does not authorize opening a real database with it.

## Previous program

```text
PREVIOUS_PROGRAM = EXECUTION_EXPANSION_V1
EXECUTION_EXPANSION_V1_IMPLEMENTATION = COMPLETE / INTEGRATED
EXECUTION_EXPANSION_V1_OWNER_ACCEPTED = YES
EXECUTION_EXPANSION_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
EXE1_EXECUTION_READINESS = COMPLETE / MERGED
EXE1_MERGE_COMMIT = 18d5506f062ad0725f0fa3a8b204e5b121bd45b1
PR_25 = MERGED
EXE2_PROVIDER_OPERATOR_INTERACTION = COMPLETE / MERGED
EXE2_MERGE_COMMIT = 0919f217dfb0efe1600fde659f8cad66c252b88a
PR_26 = MERGED
EXE3_WHOLE_PLAN_COMPREHENSION = COMPLETE / MERGED
EXE3_MERGE_COMMIT = 54d91e11d06b4deb567f601118147182c863dbf5
PR_27 = MERGED
EXE4 = COMPLETE / MERGED
EXE4_MERGE_COMMIT = e0ddbdac7de5896d683e05782a21f0e55a984b9b
PR_28 = MERGED
```

Execution Expansion V1 is Owner-accepted and integrated on main. EXE1 replaced hardcoded `executionReadiness = NOT_IMPLEMENTED` with topology-derived READY|BLOCKED. EXE2 made provider assignment explicit and projected Owner-only `canAssignProvider`. EXE3 made the whole plan comprehensible from existing server facts. EXE4 records operator actual consumption through the existing complete contract. At that EXE4 acceptance, scheduling and MachineRun were still unimplemented.

Accepted execution contract, unchanged by this acceptance:

```text
CapabilityProvider != Person != Operator identity
Eligibility != Assignment
Assignment != Execution Reality
EXECUTION_ACTUAL_CONSUMPTION -> MAY_CREATE_INVENTORY_OUT
INVENTORY_GATES_TASK_START = NO
INVENTORY_GATES_TASK_COMPLETION = NO
FROZEN_PRODUCTION_SNAPSHOT = EXECUTION_SOURCE_TRUTH
LATER_PRODUCT_PRICING_CONFIGURATION_CHANGES_REWRITE_RELEASED_EXECUTION = NO
```

Execution acceptance advisories, not a correction wave:

- inventory may become negative from real actual consumption; that remains visible status, not an execution blocker
- composition READY|BLOCKED is not repeated verbatim on `/executie`; task-level block reasons are shown
- the execution task list can become visually dense
- Atelier empty-state wording contains minor implementation-oriented language

## Historical product-completion program

```text
CURRENT_PROGRAM = WORKOS_PRODUCT_COMPLETION_V1
CURRENT_PROGRAM_STATUS = COMPLETE / OWNER_ACCEPTED
WORKOS_PRODUCT_COMPLETION_V1 = COMPLETE / OWNER_ACCEPTED
WORKOS_PRODUCT_COMPLETION_V1_REAL_V1_BLOCKERS = NONE
WORKOS_PRODUCT_COMPLETION_V1_P0 = 0
WORKOS_PRODUCT_COMPLETION_V1_P1 = 0
PRODUCT_V1_IMPLEMENTATION = CLOSED
PRIMARY_USER_JOURNEY = COMPLETE
CUSTOMER_OPERABLE_WITHOUT_CURSOR = YES
NO_CLIENT_CODE_FORK = YES
CONTROLLED_ORGANIZATION_PROVISIONING_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
CONTROLLED_ORGANIZATION_PROVISIONING_V1_INTEGRATED_ON_MAIN = YES
CONTROLLED_ORGANIZATION_PROVISIONING_V1_COMMIT = 6ad2f4b78b3dbd72dbb286107c6ac04e8dafcc9c
ADDITIONAL_USER_OPERATOR_TOOLING_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
ADDITIONAL_USER_OPERATOR_TOOLING_V1_INTEGRATED_ON_MAIN = YES
ADDITIONAL_USER_OPERATOR_TOOLING_V1_COMMIT = 47d18c3134e1239c3934a995541a9ca352587084
PRODUCTION_PILOT_READINESS_V1 = COMPLETE / OWNER_ACCEPTED
MATERIAL_READINESS_V5B = COMPLETE / OWNER_ACCEPTED / INTEGRATED
MATERIAL_READINESS_V5B_PR = 37
MATERIAL_READINESS_V5B_MERGE_COMMIT = 6f53c58e1d96ab692236953abadf02f5e41ee5f9
EXTERNAL_PRODUCTION_HANDOFF_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
EXTERNAL_PRODUCTION_HANDOFF_V1_PR = 38
EXTERNAL_PRODUCTION_HANDOFF_V1_MERGE_COMMIT = 488e99c0fc35edb6f271bb9f286340bd1a1ac05e
QC_REWORK_V1 = COMPLETE / OWNER_ACCEPTED / INTEGRATED
OWNER_ACCEPTED_PRODUCTION_PILOT_READINESS_V1 = YES
PREFLIGHT_ENGINE = SYNTHETICALLY_PROVEN
REAL_ENVIRONMENT_PREFLIGHT = NOT_RUN
DEPLOY_PRODUCTION = HOLD
CUTOVER = HOLD
FIRST_REAL_BUSINESS_OPERATION = HOLD
NEXT_PROGRAM = REAL_ENVIRONMENT_PREFLIGHT / PRODUCTION_PILOT
NEXT_PROGRAM_STATUS = NOT_STARTED / OWNER_GO_REQUIRED
PREVIOUS_CAP0 = SUPERSEDED_IN_PART_BY_OWNER_WORKLOAD_CORRECTION
PLANNING_CAPACITY_V1_PREFLIGHT = COMPLETE
PLANNING_CAPACITY_V1_OWNER_DECISIONS = SUPERSEDED_IN_PART
CAP0 = SUPERSEDED_IN_PART
CAP0_MERGE_COMMIT = a841399eda433fba4d7b95b5824fe1ffdd88fbed
CAP1 = SUPERSEDED_BY_PLN1
CAP2 = CANCELLED
CAP3 = SUPERSEDED_BY_PLN1_PROJECTION
PLN0 = COMPLETE
PLN1 = COMPLETE / OWNER_ACCEPTED
PLN2 = COMPLETE / OWNER_ACCEPTED
OPERATIONS_CONTROL_V1 = COMPLETE / OWNER_ACCEPTED
PRODUCT_ASSEMBLY_FIRST_CLASS_JOB = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_OPERATIONS_CONTROL_V1 = YES
OPERATIONS_CONTROL_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PLN3 = NOT_STARTED
EXECUTION_REALITY_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_EXECUTION_REALITY_V1 = YES
ACTUAL_DURATION_V1 = COMPLETE / OWNER_ACCEPTED
MACHINE_RUN_V1 = COMPLETE / OWNER_ACCEPTED
PLANNED_VS_ACTUAL_TIME_V1 = COMPLETE / OWNER_ACCEPTED
EXECUTION_REALITY_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PLANNING_IMPLEMENTATION = OWNER_ACCEPTED
OWNER_ACCEPTED_PLANNING_IMPLEMENTATION = YES
PLN1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
CAPACITY_IMPLEMENTATION = CANCELLED_WEEKLY_SUPPLY
SCHEDULING = NOT_STARTED / OUT_OF_SCOPE_V1
MEMBER_DAG_COMPOSITION_CORRECTIONS = DEFERRED / NOT_CAPACITY_BLOCKER
HOST_CONTEXT_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_HOST_CONTEXT_V1 = YES
MOUNTING_INTERFACE_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_MOUNTING_INTERFACE_V1 = YES
SITE_INSTALLATION_VERTICAL_V1 = COMPLETE / OWNER_ACCEPTED
OWNER_ACCEPTED_SITE_INSTALLATION_VERTICAL_V1 = YES
HOST_CONTEXT_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
MOUNTING_INTERFACE_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
SITE_INSTALLATION_VERTICAL_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
PLANNING_CAPACITY_CANON = docs/architecture/PLANNING_CAPACITY_V1_CANON.md
PRODUCTION_PILOT_READINESS_V1_ACCEPTANCE_ADVISORIES = RECORDED / NOT_A_CORRECTION_WAVE
```

WorkOS Product Completion V1 is Owner-accepted and closed. Product V1 implementation is closed. Real V1 blockers are none. Production Pilot Readiness V1 remains Owner-accepted as the read-only preflight engine. Synthetic proof passed. A real environment preflight has not been run. This closure does not authorize deployment, cutover, real Cloud access, real Cloud writes, or production organization creation. Controlled platform operator provisioning (`pnpm cloud:provision-organization`) and additional Cloud users (`pnpm cloud:add-organization-user`) are implemented. Customer self-service / production organization provisioning UX remains deferred nonblocking admin debt. Self-service signup, email verification, password recovery, MFA, billing, commercial onboarding automation, cutover, and first real business operation remain deferred and nonblocking. Next program direction is Real Environment Preflight / Production Pilot; it is not started and requires a later Owner GO.

```text
INDEPENDENT_REVIEW = PASS
P0 = 0
P1 = 0
TARGETED_TESTS = PASS
VERIFY_ALL = PASS
SYNTHETIC_PREFLIGHT_PROOF = PASS
READ_ONLY = YES
OUTPUT_SANITIZATION = PASS
REAL_DATA_USED = NO
REAL_ENVIRONMENT_PREFLIGHT = NOT_RUN
```

Accepted advisories, not a correction wave:

- `GET /api/ready` can be weaker than pilot preflight when an active organization has no operational plane; pilot preflight still blocks that case
- `api_production_build` proves the supported build contract; deployment packaging remains a future deployment concern

Execution Reality V1 is Owner-accepted and integrated on main. It records optional operator-confirmed task `actualDurationMinutes` and explicit MachineRun segments. Planned effort, lifecycle timestamps, task actual duration, and machine-run duration stay independent. Null actual duration means unknown, not zero. A new machine run requires the assigned operator to be active, available, and currently eligible. Stopping an already-open run stays with that assigned operator and does not re-check later availability or skill. It does not replace Planning. PLN0 workload-first canon is complete. PLN1 is Owner-accepted: `plannedEffortMinutes`, derived provider workload, `/planificare`, and the synthetic Owner reference runtime at `http://127.0.0.1:8787`. `planningWeek` and weekly `availableMinutes` remain cancelled. PLN2 and Operations Control V1 are Owner-accepted. PLN3 is not started. Scheduling is out of V1. Member DAG / composition corrections remain deferred and are not a Planning blocker. Host Context V1, Mounting Interface V1, and the site-installation vertical are Owner-accepted. Next wave is unauthorized.

```text
INTEGRATED_ON_MAIN = YES
INDEPENDENT_REVIEW = PASS
DETERMINISTIC_REGRESSION = PASS
VERIFY_ALL = PASS
SYNTHETIC_RUNTIME_PROOF = PASS
INDEPENDENT_VISUAL_REVIEW = PASS
P0 = 0
P1 = 0
UX-S0 = 0
UX-S1 = 0
REAL_DATA_USED = NO
```

Execution Reality V1 acceptance advisories, not a correction wave:

- ExecutionPage and JobDetailPage are large components; decomposition is maintenance work, not a V1 blocker.
- Compact execution task lists can be visually dense; global UI/UX redesign is separate.
- existing mobile navigation debt is outside Execution Reality V1.

PLN1 acceptance advisories, not a correction wave:

- unassigned task effort editing — closed and Owner-accepted with Operations Control V1
- duplicate-looking planning rows / task differentiation
- empty-state density
- narrow mobile navigation clipping
- minor PLN1 test/doc cleanup

Operations Control V1 and PLN2 acceptance advisories, not a correction wave:

- Assembly Job Detail title may show joined inscriptions, such as `PANOU ACM · NORD`. The preferred later title is `Panou ACM + litere volumetrice`, with inscriptions as secondary context.
- Overdue comparison uses the UTC calendar day. Organization-local midnight can differ. `OPERATIONAL_DATE_TIMEZONE_SEMANTICS = FOLLOW_UP_REQUIRED_BEFORE_ADVANCED_CALENDAR_AUTOMATION`. Do not add timezone or calendar infrastructure for this residual.
- `Alocă furnizorul în execuție` uses a separate planning row. Density can improve later.
- Narrow mobile navigation clipping around 390px predates this wave.
