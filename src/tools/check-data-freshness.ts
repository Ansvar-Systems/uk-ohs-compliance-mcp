/**
 * check_data_freshness — Per-source age and staleness status.
 * Meta-tool: no _citation.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';

export function handleCheckDataFreshness(db: DB) {
  let builtAt = new Date().toISOString();
  try {
    const row = db
      .prepare("SELECT value FROM db_metadata WHERE key = 'built_at'")
      .get() as { value: string } | undefined;
    if (row) builtAt = row.value;
  } catch {
    /* table may not exist */
  }

  let version = '0.1.0';
  try {
    const row = db
      .prepare("SELECT value FROM db_metadata WHERE key = 'version'")
      .get() as { value: string } | undefined;
    if (row) version = row.value;
  } catch {
    /* table may not exist */
  }

  const builtDate = new Date(builtAt);
  const nowDate = new Date();
  const ageDays = Math.floor(
    (nowDate.getTime() - builtDate.getTime()) / (1000 * 60 * 60 * 24),
  );

  // Staleness thresholds: < 30 days = fresh, 30-90 = aging, > 90 = stale
  let staleness: 'fresh' | 'aging' | 'stale';
  if (ageDays < 30) staleness = 'fresh';
  else if (ageDays < 90) staleness = 'aging';
  else staleness = 'stale';

  return {
    database: {
      built_at: builtAt,
      version,
      age_days: ageDays,
      staleness,
    },
    sources: [
      {
        id: 'legislation_gov_uk',
        name: 'legislation.gov.uk',
        last_checked: builtAt,
        age_days: ageDays,
        staleness,
        notes:
          'UK legislation is relatively stable. Most OHS instruments have not been amended recently.',
      },
      {
        id: 'hse_gov_uk',
        name: 'HSE Publications',
        last_checked: builtAt,
        age_days: ageDays,
        staleness,
        notes:
          'Metadata stubs only. HSE guidance is updated periodically; check hse.gov.uk for latest versions.',
      },
      {
        id: 'iso_org',
        name: 'ISO Standards',
        last_checked: builtAt,
        age_days: ageDays,
        staleness,
        notes:
          'Metadata stubs only. ISO standards are reviewed on a 5-year cycle.',
      },
    ],
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
