/**
 * _meta envelope builder.
 *
 * Every successful tool response includes a _meta object at the top level
 * with disclaimer, data freshness, copyright, and licensing information.
 */

import type { DB } from './db.js';

export interface Meta {
  disclaimer: string;
  data_age: string;
  copyright: string;
  source_url: string;
  license_basis: string;
  warning?: string;
}

const DISCLAIMER =
  'This content is for informational purposes only and does not constitute legal advice.';

let cachedBuiltAt: string | null = null;

function getBuiltAt(db: DB): string {
  if (cachedBuiltAt) return cachedBuiltAt;
  try {
    const row = db.prepare("SELECT value FROM db_metadata WHERE key = 'built_at'").get() as
      | { value: string }
      | undefined;
    if (row) {
      cachedBuiltAt = row.value;
      return row.value;
    }
  } catch {
    /* table may not exist */
  }
  return new Date().toISOString();
}

export function buildMeta(
  db: DB,
  opts: {
    source_url: string;
    license_basis: 'ogl_v3' | 'metadata_stub';
    warning?: string;
  },
): Meta {
  const meta: Meta = {
    disclaimer: DISCLAIMER,
    data_age: getBuiltAt(db),
    copyright:
      opts.license_basis === 'ogl_v3'
        ? '\u00A9 Crown Copyright (OGL v3.0)'
        : 'Metadata reference only — no content reproduced',
    source_url: opts.source_url,
    license_basis: opts.license_basis,
  };
  if (opts.warning) {
    meta.warning = opts.warning;
  }
  return meta;
}
