/**
 * list_sources — All data sources with freshness, authority, and license info.
 * Meta-tool: no _citation.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';

interface InstrumentRow {
  document_type: string;
  license_basis: string;
  ingestion_mode: string;
}

export function handleListSources(db: DB) {
  const instruments = db
    .prepare('SELECT document_type, license_basis, ingestion_mode FROM instruments')
    .all() as InstrumentRow[];

  const byType: Record<string, number> = {};
  const byLicense: Record<string, number> = {};
  const byMode: Record<string, number> = {};

  for (const row of instruments) {
    byType[row.document_type] = (byType[row.document_type] || 0) + 1;
    byLicense[row.license_basis] = (byLicense[row.license_basis] || 0) + 1;
    byMode[row.ingestion_mode] = (byMode[row.ingestion_mode] || 0) + 1;
  }

  return {
    sources: [
      {
        id: 'legislation_gov_uk',
        name: 'legislation.gov.uk',
        authority: 'The National Archives',
        url: 'https://www.legislation.gov.uk/',
        license: 'Open Government Licence v3.0',
        license_id: 'ogl_v3',
        content_type: 'Primary and secondary legislation (full text)',
        instruments_count: byMode['full_text'] || 0,
      },
      {
        id: 'hse_gov_uk',
        name: 'Health and Safety Executive',
        authority: 'HSE',
        url: 'https://www.hse.gov.uk/',
        license: 'Open Government Licence v3.0',
        license_id: 'ogl_v3',
        content_type: 'Approved Codes of Practice and guidance (metadata stubs)',
        instruments_count: (byType['acop'] || 0) + (byType['guidance'] || 0),
      },
      {
        id: 'iso_org',
        name: 'International Organization for Standardization',
        authority: 'ISO',
        url: 'https://www.iso.org/',
        license: 'Metadata reference only',
        license_id: 'metadata_stub',
        content_type: 'Management system standards (metadata stubs only — no ISO content reproduced)',
        instruments_count: byType['standard'] || 0,
      },
    ],
    summary: {
      total_instruments: instruments.length,
      by_document_type: byType,
      by_license: byLicense,
      by_ingestion_mode: byMode,
    },
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
