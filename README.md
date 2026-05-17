# UK OHS Compliance MCP

<!-- ANSVAR-CTA-BEGIN -->
> ### ▶ Try this MCP instantly via Ansvar Gateway
> **50 free queries/day · no card required · OAuth signup at [ansvar.eu/gateway](https://ansvar.eu/gateway)**
>
> One endpoint, one OAuth signup, access from any MCP-compatible client.

### Connect

**Claude Code** (one line):

```bash
claude mcp add ansvar --transport http https://gateway.ansvar.eu/mcp
```

**Claude Desktop / Cursor** — add to `claude_desktop_config.json` (or `mcp.json`):

```json
{
  "mcpServers": {
    "ansvar": {
      "type": "url",
      "url": "https://gateway.ansvar.eu/mcp"
    }
  }
}
```

**Claude.ai** — Settings → Connectors → Add custom connector → paste `https://gateway.ansvar.eu/mcp`

First request opens an OAuth flow at [ansvar.eu/gateway](https://ansvar.eu/gateway). After signup, your client is bound to your account; tier (free / premium / team / company) determines fan-out, quota, and which downstream MCPs are reachable.

---

## Self-host this MCP

You can also clone this repo and build the corpus yourself. The schema,
fetcher, and tool implementations all live here. What is not in the repo is
the pre-built database — TDM and standards-licensing constraints on the
upstream sources mean we host the corpus on Ansvar infrastructure rather
than redistribute it as a public artifact.

Build your own: run this repo's ingestion script (entry-point varies per
repo — typically `scripts/ingest.sh`, `npm run ingest`, or `make ingest`;
check the repo root).
<!-- ANSVAR-CTA-END -->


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
docker build -t uk-ohs-compliance-mcp .
docker run -p 3000:3000 uk-ohs-compliance-mcp
```
