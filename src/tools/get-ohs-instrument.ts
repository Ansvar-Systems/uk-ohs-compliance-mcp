/**
 * get_ohs_instrument — Retrieve a single instrument with all its sections.
 *
 * For full_text instruments: returns full text with all sections.
 * For metadata_stub: returns stub payload with _meta.warning.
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
  jurisdiction: string;
  ingestion_mode: string;
  license_basis: string;
  year: number | null;
  source_url: string | null;
  iso_catalogue_url: string | null;
  scope_statement: string | null;
  publication_date: string | null;
  equivalent_national_standards: string | null;
}

interface SectionRow {
  section_ref: string;
  title: string | null;
  body: string;
}

interface ScopeRow {
  applicability_scope: string;
}

interface DutyRow {
  duty_holder: string;
}

interface HazardRow {
  hazard_type: string;
}

export function handleGetOhsInstrument(db: DB, args: { instrument_id: string }) {
  const instrument = db
    .prepare('SELECT * FROM instruments WHERE instrument_id = ?')
    .get(args.instrument_id) as InstrumentRow | undefined;

  if (!instrument) {
    return {
      error: `Instrument not found: ${args.instrument_id}`,
      _meta: buildMeta(db, {
        source_url: 'https://www.legislation.gov.uk/',
        license_basis: 'ogl_v3',
      }),
    };
  }

  const scopes = db
    .prepare('SELECT applicability_scope FROM instrument_scopes WHERE instrument_id = ?')
    .all(instrument.instrument_id) as ScopeRow[];

  const dutyHolders = db
    .prepare('SELECT duty_holder FROM instrument_duty_holders WHERE instrument_id = ?')
    .all(instrument.instrument_id) as DutyRow[];

  const hazardTypes = db
    .prepare('SELECT hazard_type FROM instrument_hazard_types WHERE instrument_id = ?')
    .all(instrument.instrument_id) as HazardRow[];

  const isStub = instrument.ingestion_mode !== 'full_text';
  const licenseBasis = instrument.license_basis as 'ogl_v3' | 'metadata_stub';

  const result: Record<string, unknown> = {
    instrument_id: instrument.instrument_id,
    title: instrument.title,
    short_title: instrument.short_title,
    document_type: instrument.document_type,
    legal_weight: instrument.legal_weight,
    jurisdiction: instrument.jurisdiction,
    ingestion_mode: instrument.ingestion_mode,
    year: instrument.year,
    source_url: instrument.source_url,
    publication_date: instrument.publication_date,
    applicability_scopes: scopes.map((s) => s.applicability_scope),
    duty_holders: dutyHolders.map((d) => d.duty_holder),
    hazard_types: hazardTypes.map((h) => h.hazard_type),
  };

  if (instrument.iso_catalogue_url) {
    result.iso_catalogue_url = instrument.iso_catalogue_url;
  }
  if (instrument.scope_statement) {
    result.scope_statement = instrument.scope_statement;
  }
  if (instrument.equivalent_national_standards) {
    result.equivalent_national_standards = instrument.equivalent_national_standards;
  }

  if (!isStub) {
    const sections = db
      .prepare(
        'SELECT section_ref, title, body FROM sections WHERE instrument_id = ? ORDER BY id',
      )
      .all(instrument.instrument_id) as SectionRow[];

    result.sections = sections.map((s) => ({
      section_ref: s.section_ref,
      title: s.title,
      body: s.body,
    }));
    result.section_count = sections.length;
  }

  result._citation = buildInstrumentCitation(
    instrument.instrument_id,
    instrument.short_title,
    instrument.title,
    null,
    instrument.document_type,
    instrument.source_url,
  );

  const warning = isStub
    ? `This instrument is a metadata stub (${instrument.ingestion_mode}). Full text is not available in this database. Refer to the source URL for complete content.`
    : undefined;

  result._meta = buildMeta(db, {
    source_url: instrument.source_url || 'https://www.legislation.gov.uk/',
    license_basis: licenseBasis,
    warning,
  });

  return result;
}
