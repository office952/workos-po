# Platform operator and organization product definitions

Local contract for the R02/R03 extension. This is not integrated on main and does not authorize production, billing, or public signup.

## Platform operator

A platform operator is a row in the control plane (`platform_operators`), granted only by `pnpm cloud:bootstrap-platform-operator`. The command requires `--confirm-platform-bootstrap`, reads the password from stdin, refuses `NODE_ENV=production`, and refuses an account that already belongs to an organization.

The same login accepts that account. The session has no organization and no commercial capability. Organization roles cannot grant it. An organization owner, a member, and an anonymous caller receive a refusal from the API, not only a hidden page.

`POST /api/platform/organizations` calls the existing in-process provision. It does not start a shell. Repeating the same organization name and owner email returns the existing organization. A different owner email for the same name is a conflict. A failed attempt is recorded and is not presented as finished. Production mode still refuses this route.

The operator can list organization name, status, the designated owner email, and the administrative event log. The session is refused on catalog, prices, costs, quotes, and jobs.

## Organization product definitions

A definition is stored per organization in `organization_product_definitions`. It is a `ProductTemplate` plus the form the existing compiler already reads. The catalog for new work appends published definitions for that organization only.

Publishing runs the existing compiler and component calculation. A definition the engine cannot calculate stays a draft. A later version is a new row. The previous row is marked superseded and its document is not rewritten. Issued quotes keep the snapshot they already stored.

The studio can select only the component types the engine already implements. It does not accept a new component type, a new technology, or a new formula. The flat Forex panel used as proof is created through this flow. It is not a source template. An organization family uses its own label in the compiled aggregate. Sheet cutting freezes the material requirement the component calculation already produced, so material readiness applies to that operation. The monetary total is unchanged by that extra demand. The snapshot content hash changes because the frozen operation now lists that material.

## Closure clarifications

The first synthetic Forex quote, inscription „Panou vitrina”, records an internal cost of 4 EUR. That figure is the sheet-material purchase line, not a full production cost. The confirmed area is 250000 mm², which the calculation presents as 0,25 m². The catalog rate for `forex_10mm` is 16 EUR per m², owner-confirmed purchase, with no markup and with waste kept out of the unit cost. 0,25 × 16 = 4. Labor, machine time and overhead are not inside that 4 EUR. The commercial net price of 480 EUR is the manual price entered for that quote. It is not derived from the material line. The same rate explains the other two material lines in the same organization: 180000 mm² gives 2,88 EUR, and 120000 mm² gives 1,92 EUR.

Debitare without a registered machine is the existing provider contract. `providersForCapability` treats an active workcenter that declares the capability as a provider, and a machine as a separate provider. Zero machines does not make the workcenter ineligible. The first start returned `missing_assignment` while the created workcenter was still `PLANNED`, the domain default. After that workcenter became `ACTIVE`, the same operation started. Two active workcenters for the same capability stay `CHOICE_REQUIRED` until one is chosen.

The canonical quote pins moved from `0dda835a76e32fe519ae3c2e8c17435d4233a2221f34f5fcb5d84c9993807604` to `d482e33f2b2b133084f22600d3e6ebf1e381e71e2b5ff1e29aa270c80da0fd68`, and the assembly identity-free pin from `5f4629f735cbfa7e6bc2f649e3dc47eb4f692f586cc7a96c693ac8510b5cabb1` to `f35219d52116c7d8d97cf2f6a8acc596c1e0283fb36a515a7290287497193cd2`. The hash covers the frozen operations, including the new sheet-material demand. The monetary totals stayed 382,5 EUR for letters, 72,644 EUR for the ACM cassette, and 260,76 EUR for the logo. The issued Forex quote `168a3af29da1e813d6b19ab004c4f12188b75f29f92c00565bcede086d804828` did not change when the definition moved to versions 2 and 3.

## Limits

Hosted signup, billing, organization deletion, and transport encryption for a public host are not part of this contract. Loopback HTTP in the local synthetic harness is not a substitute for that encryption.
