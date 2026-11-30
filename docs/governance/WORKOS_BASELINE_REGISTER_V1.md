# WorkOS baseline register V1

Findings and decisions for the accepted Master Product Baseline. Status here is not a fix.

## Findings

| ID | Status | Severity | Initiative | Remaining check |
|---|---|---|---|---|
| F-001 | RESOLVED_AND_VERIFIED | P1 functional | R01 | An occupied operator sees `waiting_operator`, not a resource choice. One eligible machine still binds at start. Several machines stay an explicit choice when the operator is free |
| F-002 | OPEN | P1 admin debt | R02 | First organization is still a CLI |
| F-003 | OPEN | P1 readiness | R04 | Scoped roles stay off unless the flag is on. Do not turn the flag on without a GO |
| F-004 | RESOLVED_AND_VERIFIED | P2 | R01 | A member `variant_issued` response no longer carries the issuer address. The stored issuer label remains. The Owner still receives it |
| F-005 | CLOSED_BY_R00 | documentation | R00 | Roadmap now records local acceptance. The 2026-11-28 block is kept as history |
| F-006 | CLOSED | accessibility sample | — | Job count `00`, class `jline__count`, 30px, weight 600, 4.43:1, large-text threshold 3:1, PASS. The rest of the app is not WCAG-certified |
| F-007 | CANDIDATE | P3 verification | R01 | Pilot journey clicks «Trimite în producție» and reopens the sheet. Verified when that candidate run passes |
| F-008 | OPEN | P2 missing capability | R07 | Inventory API, no stock screen. Not a universal blocker |
| F-009 | OPEN | opportunity | R07 | No approved time-based scheduling contract |
| F-010 | OPEN | scope limit | R07 | Delivery and installation are not production completed |
| F-011 | OPEN | P2 modularity | R03 | Empty skills hide work. Do not weaken the server refusal |
| F-012 | OPEN | P1 readiness | R04 | Real preflight and deploy remain HOLD |
| F-013 | RESOLVED_AND_VERIFIED | UX-S2 | R01 | At 390px the fixed bar is 61px, the step row is hidden, and the last line clears the bar. At 1280px the steps stay visible and the bar is sticky |
| F-014 | INDEX | — | — | Split into F-016, F-017, F-018 |
| F-015 | CLOSED_BY_R00 | documentation | R00 | Older roadmap blocks stay labeled as history |
| F-016 | OPEN | P2 | R06 | No self-service signup. Not required for an assisted pilot |
| F-017 | OPEN | P2 | R04 | No MFA |
| F-018 | OPEN | P1 for charging | R06 | No platform billing. Manual charging can be a later Owner choice |
| F-019 | OPEN | P1 admin debt | R02 | Enablement selects templates. It does not create a product family |
| F-020 | OPEN | P2 | R02 | Formula and cost screens exist and were not operated |
| F-021 | OPEN | P2 | R04 | Files are local. Hosted object storage is unverified |

## Decisions

D-001 through D-010 remain review recommendations. Accepting R00 does not approve a new business rule.

| ID | Class | Meaning |
|---|---|---|
| D-001 | PENDING | A request is not closed only because an order exists |
| D-002 | PENDING | Skill flexibility needs an Owner decision. The current refusal stays |
| D-003 | PENDING | A commercial-only company is a legitimate profile and is not a navigation mode today |
| D-004 | EXISTING_CONTRACT | One eligible machine binds at start. Several machines need an explicit choice |
| D-005 | PENDING | No Gantt until a scheduling contract exists |
| D-006 | EXISTING_CONTRACT | The Owner sets who may price |
| D-007 | EXISTING_CONTRACT | Internal cost is not the commercial price |
| D-008 | PENDING | Normal customer operation should not depend on a CLI |
| D-009 | PENDING | A disabled module must change behavior, not only a label |
| D-010 | EXISTING_CONTRACT | Production completed is not delivery or installation |

## Checks moved out of the general audit

R01: release click, multi-resource choice while the operator is free, unique-resource classification, affected commercial and operational regressions.

R02: new organization from the product, users and roles, product families beyond templates, formulas, costs.

R03: eight company profiles, skills, commercial-only navigation, progressive adoption.

R04: tenant isolation beyond the one customer proof, file authorization, storage, backup, restore, headers, rate limits, CSRF and CORS where they apply, dependency security, hosted runtime.

Transferring a check does not close it.
