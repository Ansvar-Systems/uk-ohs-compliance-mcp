/**
 * about — Server identity, capabilities, and coverage summary.
 * Meta-tool: no _citation.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';

export interface AboutContext {
  version: string;
  fingerprint: string;
  dbBuilt: string;
}

export function handleAbout(db: DB, context: AboutContext) {
  const instrumentCount = (
    db.prepare('SELECT COUNT(*) as c FROM instruments').get() as { c: number }
  ).c;
  const sectionCount = (
    db.prepare('SELECT COUNT(*) as c FROM sections').get() as { c: number }
  ).c;
  const fullTextCount = (
    db.prepare("SELECT COUNT(*) as c FROM instruments WHERE ingestion_mode = 'full_text'").get() as { c: number }
  ).c;
  const stubCount = (
    db.prepare("SELECT COUNT(*) as c FROM instruments WHERE ingestion_mode != 'full_text'").get() as { c: number }
  ).c;

  return {
    mcp_id: 'british-ohs-compliance',
    name: 'British OHS Compliance MCP',
    version: context.version,
    description:
      'UK occupational health and safety legislation, regulations, HSE guidance, and offshore safety requirements. Covers HSWA 1974, major statutory instruments, HSE ACOPs, and ISO management system standards.',
    jurisdiction: 'GB',
    coverage: {
      instruments_total: instrumentCount,
      instruments_full_text: fullTextCount,
      instruments_metadata_stub: stubCount,
      sections_total: sectionCount,
      document_types: ['statute', 'regulation', 'acop', 'guidance', 'standard', 'safety_bulletin'],
      applicability_scopes: [
        'general_ohs',
        'offshore_general',
        'offshore_oil_gas_specific',
        'offshore_wind_specific',
        'marine_construction',
        'diving',
        'atex',
        'lifting_and_work_at_height',
      ],
    },
    database: {
      fingerprint: context.fingerprint,
      built_at: context.dbBuilt,
    },
    tools: [
      'about',
      'list_sources',
      'check_data_freshness',
      'get_regulation_guide',
      'search_ohs',
      'get_ohs_instrument',
      'list_duties',
      'list_hazard_controls',
      'get_hse_guidance',
      'get_eu_basis',
      'check_offshore_applicability',
    ],
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
