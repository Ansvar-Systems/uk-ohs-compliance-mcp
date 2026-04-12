/**
 * get_regulation_guide — Structured usage guide for this MCP.
 * Meta-tool: no _citation.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';

export function handleGetRegulationGuide(db: DB, version: string) {
  return {
    mcp_id: 'british-ohs-compliance',
    version,
    schema_version: '1.0',
    guide: [
      {
        section: 'overview',
        title: 'Overview',
        content:
          'This MCP provides UK occupational health and safety legislation, HSE guidance, and offshore safety requirements. It covers the Health and Safety at Work etc. Act 1974, major statutory instruments (PUWER, LOLER, COSHH, DSEAR, Work at Height, Confined Spaces, Noise, Diving, Safety Case), HSE Approved Codes of Practice, and ISO management system standards. Offshore wind construction and operations safety is a particular strength.',
        applies_to_tools: ['about', 'list_sources'],
      },
      {
        section: 'data_sources',
        title: 'Data Sources & Licensing',
        content:
          'Primary and secondary legislation is sourced from legislation.gov.uk under the Open Government Licence v3.0 (full text ingested). HSE ACOPs and guidance are referenced as metadata stubs under OGL v3.0. ISO standards are metadata-only references — no ISO content is reproduced. Use list_sources to see all sources and their licensing.',
        applies_to_tools: ['list_sources', 'check_data_freshness'],
      },
      {
        section: 'tool_usage',
        title: 'Tool Usage Patterns',
        content:
          'Start with search_ohs for broad queries. Use get_ohs_instrument for full instrument text. Use list_duties to find obligations by duty holder role (employer, operator, contractor, etc.). Use list_hazard_controls for hazard-specific requirements. Use check_offshore_applicability with a project profile to determine which instruments apply to offshore wind or oil/gas projects — this tool handles scope expansion automatically (offshore_wind queries also return offshore_general and general_ohs instruments). Use get_eu_basis to trace UK instruments back to their EU directive origins.',
        applies_to_tools: [
          'search_ohs',
          'get_ohs_instrument',
          'list_duties',
          'list_hazard_controls',
          'get_hse_guidance',
          'get_eu_basis',
          'check_offshore_applicability',
        ],
      },
      {
        section: 'known_gaps',
        title: 'Known Gaps & Deferred Features',
        content:
          'HSE ACOPs and guidance are metadata stubs — the server does not contain their full text. ISO standards are metadata-only. Some newer amendments to regulations may not yet be reflected. The server does not cover Northern Ireland-specific variations. Offshore-specific guidance notes (e.g., SPC/TECH series) are not yet included.',
        applies_to_tools: ['get_hse_guidance', 'search_ohs'],
      },
    ],
    last_updated: new Date().toISOString(),
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
