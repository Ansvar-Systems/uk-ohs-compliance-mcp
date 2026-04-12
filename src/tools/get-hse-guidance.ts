/**
 * get_hse_guidance — Retrieve an HSE L-series ACOP or HSG guidance by ID.
 *
 * HSE guidance is stored as metadata stubs. Returns stub payload with
 * _meta.warning explaining why full text is not available.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';
import { buildInstrumentCitation } from '../citation.js';

interface InstrumentRow {
  instrument_id: string;
  title: string;
  short_title: string | null;
  document_type: string;
  legal_weight: string;
  source_url: string | null;
  scope_statement: string | null;
  ingestion_mode: string;
  license_basis: string;
}

export function handleGetHseGuidance(db: DB, args: { guidance_id: string }) {
  // Normalize the guidance_id: accept "l113", "L113", "hse/l113", "hsg/65", "hse/hsg/65"
  let lookupId = args.guidance_id.toLowerCase().replace(/^hse\//, '');
  if (!lookupId.startsWith('hse/')) {
    lookupId = `hse/${lookupId}`;
  }

  const instrument = db
    .prepare(
      `SELECT instrument_id, title, short_title, document_type, legal_weight,
              source_url, scope_statement, ingestion_mode, license_basis
       FROM instruments WHERE instrument_id = ?`,
    )
    .get(lookupId) as InstrumentRow | undefined;

  if (!instrument) {
    // Try without hse/ prefix
    const altId = lookupId.replace('hse/', '');
    const alt = db
      .prepare(
        `SELECT instrument_id, title, short_title, document_type, legal_weight,
                source_url, scope_statement, ingestion_mode, license_basis
         FROM instruments WHERE instrument_id = ?`,
      )
      .get(altId) as InstrumentRow | undefined;

    if (!alt) {
      return {
        error: `HSE guidance not found: ${args.guidance_id}. Use list_sources to see available guidance.`,
        _meta: buildMeta(db, {
          source_url: 'https://www.hse.gov.uk/',
          license_basis: 'ogl_v3',
        }),
      };
    }
    return buildResult(db, alt);
  }

  return buildResult(db, instrument);
}

function buildResult(db: DB, instrument: InstrumentRow) {
  return {
    instrument_id: instrument.instrument_id,
    title: instrument.title,
    short_title: instrument.short_title,
    document_type: instrument.document_type,
    legal_weight: instrument.legal_weight,
    source_url: instrument.source_url,
    scope_statement: instrument.scope_statement,
    ingestion_mode: instrument.ingestion_mode,
    _citation: buildInstrumentCitation(
      instrument.instrument_id,
      instrument.short_title,
      instrument.title,
      null,
      instrument.document_type,
      instrument.source_url,
    ),
    _meta: buildMeta(db, {
      source_url: instrument.source_url || 'https://www.hse.gov.uk/',
      license_basis: instrument.license_basis as 'ogl_v3' | 'metadata_stub',
      warning:
        instrument.ingestion_mode !== 'full_text'
          ? `This is a metadata stub. Full text of ${instrument.title} is not included in this database. Consult the HSE publication at ${instrument.source_url || 'https://www.hse.gov.uk/'} for complete content.`
          : undefined,
    }),
  };
}
