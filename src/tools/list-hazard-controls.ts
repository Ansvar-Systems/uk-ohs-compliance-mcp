/**
 * list_hazard_controls — List instruments and sections addressing a specified hazard type.
 *
 * Supports scope expansion (same rules as search_ohs).
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';
import { buildInstrumentCitation } from '../citation.js';

const SCOPE_EXPANSION: Record<string, string[]> = {
  offshore_wind_specific: ['offshore_wind_specific', 'offshore_general', 'general_ohs'],
  offshore_oil_gas_specific: ['offshore_oil_gas_specific', 'offshore_general', 'general_ohs'],
  offshore_general: ['offshore_general', 'general_ohs'],
  marine_construction: ['marine_construction', 'offshore_general', 'general_ohs'],
  diving: ['diving', 'offshore_general', 'general_ohs'],
  atex: ['atex', 'general_ohs'],
  lifting_and_work_at_height: ['lifting_and_work_at_height', 'general_ohs'],
  general_ohs: ['general_ohs'],
};

interface InstrumentRow {
  instrument_id: string;
  title: string;
  short_title: string | null;
  document_type: string;
  legal_weight: string;
  source_url: string | null;
}

interface ScopeRow {
  applicability_scope: string;
}

export function handleListHazardControls(
  db: DB,
  args: {
    hazard_type: string;
    applicability_scope?: string;
    applicability_scope_exact?: boolean;
  },
) {
  const instruments = db
    .prepare(
      `SELECT DISTINCT i.instrument_id, i.title, i.short_title, i.document_type, i.legal_weight, i.source_url
       FROM instruments i
       JOIN instrument_hazard_types h ON i.instrument_id = h.instrument_id
       WHERE h.hazard_type = ?`,
    )
    .all(args.hazard_type) as InstrumentRow[];

  const results: Array<Record<string, unknown>> = [];

  for (const instrument of instruments) {
    // Filter by scope
    if (args.applicability_scope) {
      const scopes = db
        .prepare('SELECT applicability_scope FROM instrument_scopes WHERE instrument_id = ?')
        .all(instrument.instrument_id) as ScopeRow[];
      const scopeSet = new Set(scopes.map((s) => s.applicability_scope));

      if (args.applicability_scope_exact) {
        if (!scopeSet.has(args.applicability_scope)) continue;
      } else {
        const expanded = SCOPE_EXPANSION[args.applicability_scope] || [args.applicability_scope];
        if (!expanded.some((s) => scopeSet.has(s))) continue;
      }
    }

    // Get sections relevant to this hazard
    const sections = db
      .prepare(
        `SELECT section_ref, title, substr(body, 1, 300) as snippet
         FROM sections WHERE instrument_id = ? ORDER BY id`,
      )
      .all(instrument.instrument_id) as Array<{
      section_ref: string;
      title: string | null;
      snippet: string;
    }>;

    const scopes = db
      .prepare('SELECT applicability_scope FROM instrument_scopes WHERE instrument_id = ?')
      .all(instrument.instrument_id) as ScopeRow[];

    results.push({
      instrument_id: instrument.instrument_id,
      title: instrument.title,
      short_title: instrument.short_title,
      document_type: instrument.document_type,
      legal_weight: instrument.legal_weight,
      hazard_type: args.hazard_type,
      applicability_scopes: scopes.map((s) => s.applicability_scope),
      sections: sections.slice(0, 5),
      _citation: buildInstrumentCitation(
        instrument.instrument_id,
        instrument.short_title,
        instrument.title,
        null,
        instrument.document_type,
        instrument.source_url,
      ),
    });
  }

  return {
    hazard_type: args.hazard_type,
    results,
    total: results.length,
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
