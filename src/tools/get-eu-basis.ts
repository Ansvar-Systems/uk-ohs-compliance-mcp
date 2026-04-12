/**
 * get_eu_basis — EU directive basis for a UK instrument.
 *
 * Returns the EU directive that a UK OHS instrument transposes,
 * including EUR-Lex URL and transposition relationship.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';
import { buildEuBasisCitation } from '../citation.js';

interface EuBasisRow {
  uk_instrument_id: string;
  eu_directive_id: string;
  eu_directive_citation: string;
  eurlex_url: string;
  transposition_relationship: string;
  notes: string | null;
}

export function handleGetEuBasis(db: DB, args: { uk_instrument_id: string }) {
  const rows = db
    .prepare('SELECT * FROM eu_basis WHERE uk_instrument_id = ?')
    .all(args.uk_instrument_id) as EuBasisRow[];

  if (rows.length === 0) {
    // Check if the instrument exists at all
    const exists = db
      .prepare('SELECT 1 FROM instruments WHERE instrument_id = ?')
      .get(args.uk_instrument_id);

    if (!exists) {
      return {
        error: `Instrument not found: ${args.uk_instrument_id}`,
        _meta: buildMeta(db, {
          source_url: 'https://www.legislation.gov.uk/',
          license_basis: 'ogl_v3',
        }),
      };
    }

    return {
      uk_instrument_id: args.uk_instrument_id,
      eu_basis: [],
      notes: 'No EU directive basis recorded for this instrument.',
      _meta: buildMeta(db, {
        source_url: 'https://www.legislation.gov.uk/',
        license_basis: 'ogl_v3',
      }),
    };
  }

  const results = rows.map((row) => ({
    uk_instrument_id: row.uk_instrument_id,
    eu_directive_id: row.eu_directive_id,
    eu_directive_citation: row.eu_directive_citation,
    eurlex_url: row.eurlex_url,
    transposition_relationship: row.transposition_relationship,
    notes: row.notes,
    _citation: buildEuBasisCitation(
      row.eu_directive_id,
      row.eu_directive_citation,
      row.eurlex_url,
      row.uk_instrument_id,
    ),
  }));

  return {
    uk_instrument_id: args.uk_instrument_id,
    eu_basis: results,
    _meta: buildMeta(db, {
      source_url: 'https://eur-lex.europa.eu/',
      license_basis: 'ogl_v3',
    }),
  };
}
