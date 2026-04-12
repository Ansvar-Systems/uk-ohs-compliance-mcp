/**
 * Database connection and query helpers for british-ohs-compliance-mcp.
 *
 * Uses better-sqlite3 for synchronous, read-only access to the
 * pre-built SQLite database.
 */

import Database from 'better-sqlite3';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export function resolveDbPath(): string {
  // 1. Env var override
  for (const [key, value] of Object.entries(process.env)) {
    if (key.endsWith('_DB_PATH') && value) return value;
  }

  // 2. Standard relative paths
  const candidates = [
    join(__dirname, '..', 'data', 'database.db'),
    join(__dirname, '..', '..', 'data', 'database.db'),
  ];

  for (const p of candidates) {
    if (existsSync(p)) return p;
  }

  throw new Error(
    'Database not found. Set a *_DB_PATH env var or place database.db in data/',
  );
}

export function openDatabase(path?: string): Database.Database {
  const dbPath = path ?? resolveDbPath();
  const db = new Database(dbPath, { readonly: true });
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  return db;
}

export type DB = Database.Database;
