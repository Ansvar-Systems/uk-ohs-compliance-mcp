/**
 * search_ohs — Full-text search across OHS instruments.
 *
 * Supports scope expansion: passing applicability_scope='offshore_wind_specific'
 * returns documents scoped to {offshore_wind_specific, offshore_general, general_ohs},
 * sorted by specificity (most-specific first).
 * Pass applicability_scope_exact: true to disable expansion.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';
import { buildInstrumentCitation } from '../citation.js';

// Scope expansion hierarchy: more specific scopes include less specific ones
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

// Specificity order (lower = more specific, sorts first)
const SCOPE_SPECIFICITY: Record<string, number> = {
  offshore_wind_specific: 1,
  offshore_oil_gas_specific: 1,
  marine_construction: 2,
  diving: 2,
  atex: 2,
  lifting_and_work_at_height: 2,
  offshore_general: 3,
  general_ohs: 4,
};

interface FtsRow {
  id: number;
  section_ref: string;
  title: string;
  body: string;
  rank: number;
}

interface InstrumentRow {
  instrument_id: string;
  title: string;
  short_title: string | null;
  document_type: string;
  legal_weight: string;
  source_url: string | null;
  license_basis: string;
  ingestion_mode: string;
}

interface ScopeRow {
  applicability_scope: string;
}

export function handleSearchOhs(
  db: DB,
  args: {
    query: string;
    applicability_scope?: string;
    applicability_scope_exact?: boolean;
    document_type?: string;
    hazard_type?: string;
    limit?: number;
  },
) {
  const limit = Math.min(args.limit || 20, 50);

  // Sanitize FTS5 query: escape special characters
  const ftsQuery = args.query
    .replace(/['"]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => `"${term}"`)
    .join(' OR ');

  if (!ftsQuery) {
    return {
      results: [],
      total: 0,
      query: args.query,
      _meta: buildMeta(db, {
        source_url: 'https://www.legislation.gov.uk/',
        license_basis: 'ogl_v3',
      }),
    };
  }

  // FTS search
  const ftsResults = db
    .prepare(
      `SELECT s.id, s.section_ref, s.title, s.body, f.rank
       FROM sections_fts f
       JOIN sections s ON s.id = f.rowid
       WHERE sections_fts MATCH ?
       ORDER BY f.rank
       LIMIT 200`,
    )
    .all(ftsQuery) as FtsRow[];

  // Get instrument details for each result
  const results: Array<Record<string, unknown>> = [];

  for (const fts of ftsResults) {
    // Get the instrument_id from sections
    const section = db
      .prepare('SELECT instrument_id FROM sections WHERE id = ?')
      .get(fts.id) as { instrument_id: string } | undefined;
    if (!section) continue;

    const instrument = db
      .prepare(
        'SELECT instrument_id, title, short_title, document_type, legal_weight, source_url, license_basis, ingestion_mode FROM instruments WHERE instrument_id = ?',
      )
      .get(section.instrument_id) as InstrumentRow | undefined;
    if (!instrument) continue;

    // Filter by document_type
    if (args.document_type && instrument.document_type !== args.document_type) continue;

    // Filter by applicability_scope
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

    // Filter by hazard_type
    if (args.hazard_type) {
      const hazards = db
        .prepare('SELECT hazard_type FROM instrument_hazard_types WHERE instrument_id = ?')
        .all(instrument.instrument_id) as { hazard_type: string }[];
      if (!hazards.some((h) => h.hazard_type === args.hazard_type)) continue;
    }

    // Determine specificity for sorting
    const scopes = db
      .prepare('SELECT applicability_scope FROM instrument_scopes WHERE instrument_id = ?')
      .all(instrument.instrument_id) as ScopeRow[];
    const bestSpecificity = Math.min(
      ...scopes.map((s) => SCOPE_SPECIFICITY[s.applicability_scope] ?? 5),
    );

    // Snippet from body (first 300 chars)
    const snippet = fts.body.length > 300 ? fts.body.slice(0, 300) + '...' : fts.body;

    results.push({
      instrument_id: instrument.instrument_id,
      instrument_title: instrument.title,
      short_title: instrument.short_title,
      document_type: instrument.document_type,
      legal_weight: instrument.legal_weight,
      section_ref: fts.section_ref,
      section_title: fts.title,
      snippet,
      relevance_rank: fts.rank,
      specificity: bestSpecificity,
      _citation: buildInstrumentCitation(
        instrument.instrument_id,
        instrument.short_title,
        instrument.title,
        fts.section_ref,
        instrument.document_type,
        instrument.source_url,
      ),
    });

    if (results.length >= limit) break;
  }

  // Sort by specificity (most specific first), then by FTS rank
  if (args.applicability_scope && !args.applicability_scope_exact) {
    results.sort((a, b) => {
      const specDiff = (a.specificity as number) - (b.specificity as number);
      if (specDiff !== 0) return specDiff;
      return (a.relevance_rank as number) - (b.relevance_rank as number);
    });
  }

  return {
    results,
    total: results.length,
    query: args.query,
    filters: {
      applicability_scope: args.applicability_scope || null,
      applicability_scope_exact: args.applicability_scope_exact || false,
      document_type: args.document_type || null,
      hazard_type: args.hazard_type || null,
    },
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
