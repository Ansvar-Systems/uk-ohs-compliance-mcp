# Tools — UK OHS Compliance MCP

> 11 tools: 4 meta, 7 domain

---

## Meta Tools

### `about`

Returns server identity, capabilities, coverage summary, and the list of available tools.

**Parameters:** None

**Returns:**

```json
{
  "mcp_id": "uk-ohs-compliance",
  "name": "UK OHS Compliance MCP",
  "version": "0.1.0",
  "description": "...",
  "jurisdiction": "GB",
  "coverage": {
    "instruments_total": 19,
    "instruments_full_text": 12,
    "instruments_metadata_stub": 7,
    "sections_total": 44,
    "document_types": ["statute", "regulation", "acop", "guidance", "standard", "safety_bulletin"],
    "applicability_scopes": ["general_ohs", "offshore_general", "offshore_oil_gas_specific", "offshore_wind_specific", "marine_construction", "diving", "atex", "lifting_and_work_at_height"]
  },
  "database": { "fingerprint": "...", "built_at": "..." },
  "tools": ["about", "list_sources", "..."],
  "_meta": { "disclaimer": "...", "data_age": "...", "copyright": "...", "source_url": "...", "license_basis": "ogl_v3" }
}
```

**Example call:**

```json
{ "name": "about", "arguments": {} }
```

**Limitations:** None. Always returns a response.

---

### `list_sources`

Lists all data sources with freshness, authority, license information, and instrument counts.

**Parameters:** None

**Returns:**

```json
{
  "sources": [
    {
      "id": "legislation_gov_uk",
      "name": "legislation.gov.uk",
      "authority": "The National Archives",
      "url": "https://www.legislation.gov.uk/",
      "license": "Open Government Licence v3.0",
      "license_id": "ogl_v3",
      "content_type": "Primary and secondary legislation (full text)",
      "instruments_count": 12
    }
  ],
  "summary": {
    "total_instruments": 19,
    "by_document_type": { "statute": 1, "regulation": 11, "acop": 3, "guidance": 2, "standard": 2 },
    "by_license": { "ogl_v3": 17, "metadata_stub": 2 },
    "by_ingestion_mode": { "full_text": 12, "metadata_stub": 7 }
  },
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "list_sources", "arguments": {} }
```

**Limitations:** None.

---

### `check_data_freshness`

Returns per-source data age and staleness status. Staleness thresholds: <30 days = fresh, 30-90 = aging, >90 = stale.

**Parameters:** None

**Returns:**

```json
{
  "database": {
    "built_at": "2026-04-12T...",
    "version": "0.1.0",
    "age_days": 0,
    "staleness": "fresh"
  },
  "sources": [
    { "id": "legislation_gov_uk", "name": "legislation.gov.uk", "last_checked": "...", "age_days": 0, "staleness": "fresh", "notes": "..." },
    { "id": "hse_gov_uk", "name": "HSE Publications", "last_checked": "...", "age_days": 0, "staleness": "fresh", "notes": "..." },
    { "id": "iso_org", "name": "ISO Standards", "last_checked": "...", "age_days": 0, "staleness": "fresh", "notes": "..." }
  ],
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "check_data_freshness", "arguments": {} }
```

**Limitations:** Staleness is computed from the database build date, not from upstream source publication dates.

---

### `get_regulation_guide`

Returns a structured usage guide with sections on Overview, Data Sources, Tool Usage Patterns, and Known Gaps.

**Parameters:** None

**Returns:**

```json
{
  "mcp_id": "uk-ohs-compliance",
  "version": "0.1.0",
  "schema_version": "1.0",
  "guide": [
    { "section": "overview", "title": "Overview", "content": "...", "applies_to_tools": ["about", "list_sources"] },
    { "section": "data_sources", "title": "Data Sources & Licensing", "content": "...", "applies_to_tools": ["list_sources", "check_data_freshness"] },
    { "section": "tool_usage", "title": "Tool Usage Patterns", "content": "...", "applies_to_tools": ["search_ohs", "..."] },
    { "section": "known_gaps", "title": "Known Gaps & Deferred Features", "content": "...", "applies_to_tools": ["get_hse_guidance", "search_ohs"] }
  ],
  "last_updated": "...",
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "get_regulation_guide", "arguments": {} }
```

**Limitations:** None.

---

## Domain Tools

### `search_ohs`

Full-text search across UK OHS instruments (statutes, regulations, ACOPs, guidance). Supports scope expansion: passing `applicability_scope="offshore_wind_specific"` also returns offshore_general and general_ohs results, sorted by specificity. Pass `applicability_scope_exact=true` to disable expansion.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `query` | string | Yes | Search query text |
| `applicability_scope` | string | No | Filter by scope. Enum: `general_ohs`, `offshore_general`, `offshore_oil_gas_specific`, `offshore_wind_specific`, `marine_construction`, `diving`, `atex`, `lifting_and_work_at_height` |
| `applicability_scope_exact` | boolean | No | If true, disable scope expansion and match only the exact scope. Default: false |
| `document_type` | string | No | Filter by document type. Enum: `statute`, `regulation`, `acop`, `guidance`, `standard`, `safety_bulletin` |
| `hazard_type` | string | No | Filter by hazard type. Enum: `confined_space`, `work_at_height`, `diving`, `atex`, `lifting`, `noise`, `manual_handling`, `hazardous_substance`, `marine_collision` |
| `limit` | number | No | Maximum results (default 20, max 50) |

**Returns:**

```json
{
  "results": [
    {
      "instrument_id": "uksi/2005/735",
      "instrument_title": "The Work at Height Regulations 2005",
      "short_title": "Work at Height Regulations 2005",
      "document_type": "regulation",
      "legal_weight": "statutory_instrument",
      "section_ref": "reg.6",
      "section_title": "Avoidance of risks from work at height",
      "snippet": "...",
      "relevance_rank": -3.5,
      "specificity": 2,
      "_citation": { "canonical_ref": "UK:work-at-height-regulations-2005:reg.6", "display_text": "Regulation 6, The Work at Height Regulations 2005", "..." }
    }
  ],
  "total": 5,
  "query": "work at height",
  "filters": { "applicability_scope": null, "applicability_scope_exact": false, "document_type": null, "hazard_type": null },
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "search_ohs", "arguments": { "query": "work at height", "applicability_scope": "offshore_wind_specific" } }
```

**Limitations:**
- FTS5 search. Complex boolean queries may not work as expected; terms are joined with OR.
- Results capped at 50 even if more matches exist.
- HSE and ISO metadata stubs have limited searchable text.

---

### `get_ohs_instrument`

Retrieves a single OHS instrument by ID with all its sections. For full_text instruments, returns complete text. For metadata_stub instruments, returns metadata with a `_meta.warning`.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `instrument_id` | string | Yes | Instrument identifier (e.g., `ukpga/1974/37` for HSWA 1974, `uksi/2005/735` for Work at Height Regs, `hse/l113` for LOLER ACOP, `iso/45001-2018` for ISO 45001) |

**Returns:**

```json
{
  "instrument_id": "ukpga/1974/37",
  "title": "Health and Safety at Work etc. Act 1974",
  "short_title": "HSWA 1974",
  "document_type": "statute",
  "legal_weight": "primary_legislation",
  "jurisdiction": "GB",
  "ingestion_mode": "full_text",
  "year": 1974,
  "source_url": "https://www.legislation.gov.uk/ukpga/1974/37",
  "publication_date": "1974-07-31",
  "applicability_scopes": ["general_ohs"],
  "duty_holders": ["employer", "employee"],
  "hazard_types": [],
  "sections": [
    { "section_ref": "s.2", "title": "General duties of employers to their employees", "body": "..." }
  ],
  "section_count": 8,
  "_citation": { "canonical_ref": "UK:hswa-1974", "display_text": "Health and Safety at Work etc. Act 1974", "..." },
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "get_ohs_instrument", "arguments": { "instrument_id": "ukpga/1974/37" } }
```

**Limitations:**
- Metadata stubs (HSE ACOPs, ISO standards) return no sections and include a warning.
- Returns an error object if the instrument_id is not found.

---

### `list_duties`

Lists instruments where a specified duty holder has legal obligations. Supports scope expansion and optional topic filtering via FTS.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `duty_holder` | string | Yes | Duty holder role. Enum: `employer`, `operator`, `contractor`, `employee`, `installation_manager`, `principal_contractor`, `designer` |
| `applicability_scope` | string | No | Filter by scope (with expansion by default). Same enum as `search_ohs`. |
| `applicability_scope_exact` | boolean | No | If true, disable scope expansion. Default: false |
| `topic` | string | No | Optional topic keyword to filter relevant sections within matched instruments |

**Returns:**

```json
{
  "duty_holder": "employer",
  "results": [
    {
      "instrument_id": "ukpga/1974/37",
      "title": "Health and Safety at Work etc. Act 1974",
      "short_title": "HSWA 1974",
      "document_type": "statute",
      "legal_weight": "primary_legislation",
      "duty_holder": "employer",
      "applicability_scopes": ["general_ohs"],
      "relevant_sections": [
        { "section_ref": "s.2", "title": "General duties of employers to their employees", "snippet": "..." }
      ],
      "_citation": { "..." }
    }
  ],
  "total": 8,
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "list_duties", "arguments": { "duty_holder": "operator", "applicability_scope": "offshore_wind_specific" } }
```

**Limitations:**
- Only returns instruments where the duty holder is explicitly tagged. Some instruments may apply to a duty holder by implication without being tagged.
- Topic filtering uses FTS and has the same query limitations as `search_ohs`.

---

### `list_hazard_controls`

Lists instruments and sections addressing a specified hazard type. Supports scope expansion.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `hazard_type` | string | Yes | Hazard type. Enum: `confined_space`, `work_at_height`, `diving`, `atex`, `lifting`, `noise`, `manual_handling`, `hazardous_substance`, `marine_collision` |
| `applicability_scope` | string | No | Filter by scope (with expansion by default). Same enum as `search_ohs`. |
| `applicability_scope_exact` | boolean | No | If true, disable scope expansion. Default: false |

**Returns:**

```json
{
  "hazard_type": "work_at_height",
  "results": [
    {
      "instrument_id": "uksi/2005/735",
      "title": "The Work at Height Regulations 2005",
      "short_title": "Work at Height Regulations 2005",
      "document_type": "regulation",
      "legal_weight": "statutory_instrument",
      "hazard_type": "work_at_height",
      "applicability_scopes": ["general_ohs", "lifting_and_work_at_height"],
      "sections": [
        { "section_ref": "reg.6", "title": "Avoidance of risks from work at height", "snippet": "..." }
      ],
      "_citation": { "..." }
    }
  ],
  "total": 3,
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "list_hazard_controls", "arguments": { "hazard_type": "confined_space", "applicability_scope": "offshore_general" } }
```

**Limitations:**
- Returns up to 5 sections per instrument (truncated).
- Hazard type tagging is manual; some instruments may address a hazard without being tagged for it.

---

### `get_hse_guidance`

Retrieves an HSE Approved Code of Practice (ACOP) or HSG guidance by ID. Returns metadata stub with source URL. Accepts IDs in multiple formats: `l113`, `L113`, `hse/l113`, `hsg/65`, `hse/hsg/65`.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `guidance_id` | string | Yes | HSE guidance identifier (e.g., `l113` for LOLER ACOP, `hsg/65` for Successful H&S Management) |

**Returns:**

```json
{
  "instrument_id": "hse/l113",
  "title": "Safe use of lifting equipment. LOLER ACOP and guidance",
  "short_title": "L113",
  "document_type": "acop",
  "legal_weight": "approved_code_of_practice",
  "source_url": "https://www.hse.gov.uk/pubns/priced/l113.pdf",
  "scope_statement": "...",
  "ingestion_mode": "metadata_stub",
  "_citation": { "..." },
  "_meta": { "disclaimer": "...", "warning": "This is a metadata stub. Full text of ... is not included in this database. Consult the HSE publication at ... for complete content." }
}
```

**Example call:**

```json
{ "name": "get_hse_guidance", "arguments": { "guidance_id": "l113" } }
```

**Limitations:**
- All HSE guidance is stored as metadata stubs. No full text is available.
- Returns an error if the guidance ID is not recognized.

---

### `get_eu_basis`

Returns the EU directive basis for a UK OHS instrument, including EUR-Lex URL and transposition relationship (direct, partial, or non_transposition).

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `uk_instrument_id` | string | Yes | UK instrument identifier (e.g., `uksi/2005/735` for Work at Height Regulations) |

**Returns:**

```json
{
  "uk_instrument_id": "uksi/2005/735",
  "eu_basis": [
    {
      "uk_instrument_id": "uksi/2005/735",
      "eu_directive_id": "2001/45/EC",
      "eu_directive_citation": "Directive 2001/45/EC (Temporary work at height)",
      "eurlex_url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32001L0045",
      "transposition_relationship": "direct",
      "notes": null,
      "_citation": { "canonical_ref": "EU:2001/45/EC", "display_text": "Directive 2001/45/EC (Temporary work at height)", "..." }
    }
  ],
  "_meta": { "..." }
}
```

**Example call:**

```json
{ "name": "get_eu_basis", "arguments": { "uk_instrument_id": "uksi/2005/735" } }
```

**Limitations:**
- Only 6 EU basis mappings are currently recorded. Many UK OHS instruments predate EU transposition or have no direct EU equivalent.
- Returns an empty `eu_basis` array (not an error) if the instrument exists but has no EU basis.
- Returns an error if the instrument_id itself is not found.

---

### `check_offshore_applicability`

Determines which OHS instruments apply to a specific offshore project profile. Returns `directly_applicable`, `may_apply_with_caveat`, and `not_applicable_but_commonly_confused` arrays. Oil-and-gas-specific instruments never appear in `directly_applicable` for offshore_wind projects.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `project_profile` | object | Yes | Project profile for applicability assessment |
| `project_profile.installation_type` | string | Yes | Enum: `offshore_wind`, `offshore_oil_gas`, `onshore` |
| `project_profile.crew_role` | string | No | Enum: `installation_crew`, `maintenance`, `diving`, `management` |
| `project_profile.operations` | string[] | No | Enum values: `lifting`, `diving`, `confined_space`, `hot_work`, `work_at_height`, `hazardous_substances`, `noise`, `manual_handling` |
| `project_profile.lifecycle_stage` | string | No | Enum: `design`, `installation`, `operations`, `decommissioning` |

**Returns:**

```json
{
  "project_profile": { "installation_type": "offshore_wind", "operations": ["lifting", "work_at_height"] },
  "directly_applicable": [
    {
      "instrument_id": "ukpga/1974/37",
      "title": "Health and Safety at Work etc. Act 1974",
      "short_title": "HSWA 1974",
      "document_type": "statute",
      "legal_weight": "primary_legislation",
      "scopes": ["general_ohs"],
      "hazard_types": [],
      "_citation": { "..." }
    }
  ],
  "may_apply_with_caveat": [
    {
      "instrument_id": "uksi/2005/3117",
      "title": "The Offshore Installations (Safety Case) Regulations 2005",
      "caveat": "This instrument is specific to offshore oil and gas installations. It does not directly apply to offshore wind, but its safety principles may be relevant where analogous risks exist.",
      "_citation": { "..." }
    }
  ],
  "not_applicable_but_commonly_confused": [],
  "confidence": "high",
  "_meta": { "..." }
}
```

**Example call:**

```json
{
  "name": "check_offshore_applicability",
  "arguments": {
    "project_profile": {
      "installation_type": "offshore_wind",
      "crew_role": "installation_crew",
      "operations": ["lifting", "work_at_height", "diving"],
      "lifecycle_stage": "installation"
    }
  }
}
```

**Limitations:**
- Only statutes and regulations are considered; ACOPs and guidance are excluded from applicability analysis.
- The analysis is scope-based, not section-level. A regulation may be listed as directly applicable even if only some of its provisions apply.
- Confidence is `high` when both `installation_type` and `operations` are provided, `medium` with `installation_type` only, `low` without `installation_type`.
