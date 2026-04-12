# British OHS Compliance MCP

UK occupational health and safety compliance MCP server providing statutes, regulations, HSE guidance, and offshore safety requirements.

## Coverage

- 11 key UK OHS instruments (statutes, regulations)
- 6 HSE Approved Codes of Practice and guidance (metadata stubs)
- 3 ISO standards (metadata stubs)
- EU directive transposition traceability
- Offshore wind and oil/gas applicability analysis

## Tools

| Tool | Type | Description |
|------|------|-------------|
| about | meta | Server identity and capabilities |
| list_sources | meta | Data sources with freshness and licensing |
| check_data_freshness | meta | Per-source age and staleness |
| get_regulation_guide | meta | Usage guide for this MCP |
| search_ohs | domain | Full-text search across OHS instruments |
| get_ohs_instrument | domain | Retrieve a single instrument with sections |
| list_duties | domain | Instruments by duty holder |
| list_hazard_controls | domain | Instruments by hazard type |
| get_hse_guidance | domain | HSE ACOP/guidance retrieval |
| get_eu_basis | domain | EU directive basis for UK instruments |
| check_offshore_applicability | domain | Offshore project applicability analysis |

## Quick Start

```bash
npm install
npm run seed    # Creates data/database.db
npm run dev     # Starts on port 3000
```

## Docker

```bash
docker build -t british-ohs-compliance-mcp .
docker run -p 3000:3000 british-ohs-compliance-mcp
```
