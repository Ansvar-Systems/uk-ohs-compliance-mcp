/**
 * Contract tests for UK OHS Compliance MCP.
 *
 * Opens data/database.db read-only and verifies the schema, data counts,
 * FTS functionality, instrument lookups, EU basis mappings, and enum values.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DB_PATH = join(__dirname, '..', 'data', 'database.db');

let db: Database.Database;

beforeAll(() => {
  db = new Database(DB_PATH, { readonly: true });
  db.pragma('foreign_keys = ON');
});

afterAll(() => {
  db.close();
});

describe('instruments table', () => {
  it('has at least 19 instruments', () => {
    const row = db.prepare('SELECT COUNT(*) as c FROM instruments').get() as { c: number };
    expect(row.c).toBeGreaterThanOrEqual(19);
  });

  it('all instruments have valid document_type enum values', () => {
    const validTypes = ['statute', 'regulation', 'acop', 'guidance', 'standard', 'safety_bulletin'];
    const rows = db.prepare('SELECT DISTINCT document_type FROM instruments').all() as { document_type: string }[];
    for (const row of rows) {
      expect(validTypes).toContain(row.document_type);
    }
  });

  it('all instruments have valid ingestion_mode enum values', () => {
    const validModes = ['full_text', 'metadata_stub'];
    const rows = db.prepare('SELECT DISTINCT ingestion_mode FROM instruments').all() as { ingestion_mode: string }[];
    for (const row of rows) {
      expect(validModes).toContain(row.ingestion_mode);
    }
  });
});

describe('sections table', () => {
  it('has at least 40 sections', () => {
    const row = db.prepare('SELECT COUNT(*) as c FROM sections').get() as { c: number };
    expect(row.c).toBeGreaterThanOrEqual(40);
  });
});

describe('eu_basis table', () => {
  it('has at least 4 EU basis mappings', () => {
    const row = db.prepare('SELECT COUNT(*) as c FROM eu_basis').get() as { c: number };
    expect(row.c).toBeGreaterThanOrEqual(4);
  });
});

describe('db_metadata table', () => {
  it('has a built_at key', () => {
    const row = db.prepare("SELECT value FROM db_metadata WHERE key = 'built_at'").get() as { value: string } | undefined;
    expect(row).toBeDefined();
    expect(row!.value).toBeTruthy();
  });
});

describe('FTS search', () => {
  it('search for "work at height" returns results', () => {
    const rows = db
      .prepare(
        `SELECT s.id FROM sections_fts f
         JOIN sections s ON s.id = f.rowid
         WHERE sections_fts MATCH '"work" OR "height"'
         LIMIT 10`,
      )
      .all();
    expect(rows.length).toBeGreaterThan(0);
  });
});

describe('instrument lookups', () => {
  it('get instrument ukpga/1974/37 returns HSWA with sections', () => {
    const instrument = db
      .prepare('SELECT * FROM instruments WHERE instrument_id = ?')
      .get('ukpga/1974/37') as Record<string, unknown> | undefined;
    expect(instrument).toBeDefined();
    expect(instrument!.title).toContain('Health and Safety at Work');
    expect(instrument!.document_type).toBe('statute');
    expect(instrument!.ingestion_mode).toBe('full_text');

    const sections = db
      .prepare('SELECT COUNT(*) as c FROM sections WHERE instrument_id = ?')
      .get('ukpga/1974/37') as { c: number };
    expect(sections.c).toBeGreaterThan(0);
  });

  it('get instrument iso/45001-2018 returns metadata_stub', () => {
    const instrument = db
      .prepare('SELECT * FROM instruments WHERE instrument_id = ?')
      .get('iso/45001-2018') as Record<string, unknown> | undefined;
    expect(instrument).toBeDefined();
    expect(instrument!.ingestion_mode).toBe('metadata_stub');
    expect(instrument!.document_type).toBe('standard');
  });
});

describe('EU basis lookups', () => {
  it('EU basis for uksi/2005/735 returns 2001/45/EC', () => {
    const rows = db
      .prepare('SELECT * FROM eu_basis WHERE uk_instrument_id = ?')
      .all('uksi/2005/735') as Array<Record<string, unknown>>;
    expect(rows.length).toBeGreaterThan(0);

    const directives = rows.map((r) => r.eu_directive_id);
    expect(directives).toContain('2001/45/EC');
  });
});

describe('scope expansion — offshore scopes', () => {
  it('offshore_general instrument scopes exist in instrument_scopes', () => {
    const rows = db
      .prepare("SELECT COUNT(*) as c FROM instrument_scopes WHERE applicability_scope = 'offshore_general'")
      .get() as { c: number };
    expect(rows.c).toBeGreaterThan(0);
  });

  it('general_ohs scope exists', () => {
    const rows = db
      .prepare("SELECT COUNT(*) as c FROM instrument_scopes WHERE applicability_scope = 'general_ohs'")
      .get() as { c: number };
    expect(rows.c).toBeGreaterThan(0);
  });
});

describe('duty holders', () => {
  it('employer duty holder is tagged on at least one instrument', () => {
    const row = db
      .prepare("SELECT COUNT(*) as c FROM instrument_duty_holders WHERE duty_holder = 'employer'")
      .get() as { c: number };
    expect(row.c).toBeGreaterThan(0);
  });
});

describe('hazard types', () => {
  it('work_at_height hazard type is tagged on at least one instrument', () => {
    const row = db
      .prepare("SELECT COUNT(*) as c FROM instrument_hazard_types WHERE hazard_type = 'work_at_height'")
      .get() as { c: number };
    expect(row.c).toBeGreaterThan(0);
  });
});
