# Coverage — UK OHS Compliance MCP

> Last verified: 2026-04-12 | Database version: 0.1.0

## What's Included

| Source | Items | Type | Completeness | Notes |
|--------|-------|------|-------------|-------|
| legislation.gov.uk | 12 | Statutes and statutory instruments (full text) | Seed | HSWA 1974 + 11 major SIs (PUWER, LOLER, COSHH, DSEAR, Work at Height, Confined Spaces, Noise, Diving, Safety Case, Management of H&S, Manual Handling) |
| HSE (hse.gov.uk) | 5 | ACOPs and guidance (metadata stubs) | Metadata only | L113 (LOLER), L8 (Legionella), HSG65 (Successful H&S Management), and 2 others. No full text. |
| ISO (iso.org) | 2 | Management system standards (metadata stubs) | Metadata only | ISO 45001:2018, ISO 45003:2021. Title, scope, and catalogue URL only. |

**Totals:** 11 tools, 19 instruments, 44 sections, 6 EU basis mappings, ~96 KB database

## What's NOT Included

| Gap | Reason | Planned |
|-----|--------|---------|
| Northern Ireland OHS variations | NI has separate statutory instruments for some OHS topics | No |
| HSE SPC/TECH series (offshore guidance notes) | Not yet ingested | Yes v0.2 |
| Full HSE ACOP/guidance text | HSE publications are Crown Copyright but lengthy; stored as metadata stubs only | Yes v0.2 |
| Full ISO standard text | ISO standards are copyrighted; only metadata references are included | No |
| Newer amendments to SIs | Some recent amendment SIs may not yet be reflected in section text | Yes v0.2 |
| Construction (Design and Management) Regulations 2015 | CDM is construction-specific, not yet in seed data | Yes v0.2 |
| Electricity at Work Regulations 1989 | Electrical safety not yet in seed data | Yes v0.2 |
| HSE Enforcement Notices database | Real-time enforcement data not included | No |

## Limitations

- **Seed data only, not a full corpus.** The 12 statutes/SIs are a curated selection of the most important UK OHS instruments, not an exhaustive list.
- **HSE and ISO entries are metadata stubs.** They contain titles, scope statements, and source URLs but no full text. Use the source URLs to access complete documents.
- **No real-time updates.** Data is a point-in-time snapshot built into the database at build time.
- **Scope expansion is heuristic.** The offshore applicability analysis uses tagged scopes, not legal interpretation. Always verify applicability with a qualified professional.
- **EU basis mappings are incomplete.** Only 6 of the 12 legislation instruments have recorded EU directive origins.

## Data Freshness

| Source | Refresh Schedule | Last Refresh | Next Expected |
|--------|-----------------|-------------|---------------|
| legislation.gov.uk | Manual (seed) | 2026-04-12 | On next release |
| HSE | Manual (seed) | 2026-04-12 | On next release |
| ISO | Manual (seed) | 2026-04-12 | On next release |

To check freshness programmatically, call the `check_data_freshness` tool.
