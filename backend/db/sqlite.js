/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║  Vault SQLite — Embedded Local Database                        ║
 * ║  Zero external dependencies. Stores everything locally.        ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */
const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')

// Ensure data directory exists (store outside project in userData for Electron)
const DATA_DIR = process.env.VAULT_LOCAL_DATA_DIR
  || path.join(require('os').homedir(), '.vault-local')

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

const DB_PATH = path.join(DATA_DIR, 'vault-local.db')

const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// ─── Schema ───────────────────────────────────────────────────────────────
const SCHEMA = `
CREATE TABLE IF NOT EXISTS local_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  master_salt TEXT NOT NULL,
  encrypted_check TEXT,
  iv_check TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS local_credentials (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES local_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  encrypted_password TEXT NOT NULL,
  iv TEXT NOT NULL,
  encrypted_username TEXT,
  iv_username TEXT,
  encrypted_url TEXT,
  iv_url TEXT,
  encrypted_notes TEXT,
  iv_notes TEXT,
  is_favorite INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_creds_user ON local_credentials(user_id);

CREATE TABLE IF NOT EXISTS local_audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  credential_id TEXT,
  action TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_user ON local_audit_logs(user_id);

CREATE TABLE IF NOT EXISTS local_totp_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES local_users(id) ON DELETE CASCADE,
  issuer TEXT NOT NULL,
  account TEXT NOT NULL,
  encrypted_secret TEXT NOT NULL,
  iv_secret TEXT NOT NULL,
  digits INTEGER DEFAULT 6,
  period INTEGER DEFAULT 30,
  category TEXT DEFAULT 'other',
  icon TEXT,
  is_favorite INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_totp_user ON local_totp_entries(user_id);
`

db.exec(SCHEMA)

console.log(`[SQLite] Connected → ${DB_PATH}`)

module.exports = db
