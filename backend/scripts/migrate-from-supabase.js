/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║  Migrate from Supabase to SQLite Local                       ║
 * ║                                                               ║
 * ║  Usage:                                                       ║
 * ║    cd backend && node scripts/migrate-from-supabase.js       ║
 * ║                                                               ║
 * ║  Requires: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env ║
 * ║                                                               ║
 * ║  NOTE: Supabase Auth password hashes CANNOT be exported.      ║
 * ║  You must enter each user's login password during migration.  ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '../../.env') })

const { createClient } = require('@supabase/supabase-js')
const bcrypt = require('bcrypt')
const readline = require('readline')
const db = require('../db/sqlite')

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

function ask(q) {
  return new Promise((resolve) => rl.question(q, resolve))
}

async function confirmClearLocalData() {
  const count = db.prepare('SELECT COUNT(*) as c FROM local_users').get()
  if (count.c > 0) {
    const ans = await ask(`⚠️  SQLite already has ${count.c} local user(s). Delete them before migrating? (yes/no): `)
    if (ans.toLowerCase() === 'yes') {
      db.prepare('DELETE FROM local_audit_logs').run()
      db.prepare('DELETE FROM local_totp_entries').run()
      db.prepare('DELETE FROM local_credentials').run()
      db.prepare('DELETE FROM local_users').run()
      console.log('✓ Local SQLite data cleared.')
    } else {
      console.log('Aborting — cannot migrate into non-empty database.')
      process.exit(0)
    }
  }
}

async function migrate() {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
    console.log('\nIf your Supabase project is already suspended, you cannot auto-migrate.')
    console.log('Alternative: export data manually from Supabase Dashboard → SQL Editor →')
    console.log('  SELECT * FROM user_profiles;')
    console.log('  SELECT * FROM credentials;')
    console.log('  SELECT * FROM totp_entries;')
    console.log('Then contact me to create a CSV/JSON importer.')
    process.exit(1)
  }

  console.log('🔌 Connecting to Supabase...')
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // ─── 1. Fetch user_profiles ──────────────────────────────────────────────
  console.log('\n📥 Fetching user_profiles from Supabase...')
  const { data: profiles, error: profErr } = await supabase
    .from('user_profiles')
    .select('*')

  if (profErr) {
    console.error('❌ Failed to fetch profiles:', profErr.message)
    if (profErr.message.includes('connection') || profErr.message.includes('ENOTFOUND')) {
      console.log('\nYour Supabase project may be suspended or the URL is invalid.')
      console.log('You cannot auto-migrate from a suspended project.')
    }
    process.exit(1)
  }

  if (!profiles || profiles.length === 0) {
    console.log('No profiles found in Supabase. Nothing to migrate.')
    process.exit(0)
  }

  console.log(`   Found ${profiles.length} profile(s)`)
  await confirmClearLocalData()

  // ─── 2. Migrate users ────────────────────────────────────────────────────
  console.log('\n👤 Migrating users (you must enter each login password):')
  for (const p of profiles) {
    console.log(`\n   Account: ${p.email}`)
    let password = await ask('   Enter LOGIN password for this account (will be hashed): ')
    while (!password || password.length < 1) {
      password = await ask('   Password cannot be empty. Try again: ')
    }
    const hash = bcrypt.hashSync(password, 12)

    const stmt = db.prepare(`
      INSERT INTO local_users (id, email, password_hash, master_salt, encrypted_check, iv_check, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), COALESCE(?, datetime('now')))
    `)
    stmt.run(
      p.id,
      p.email,
      hash,
      p.master_salt,
      p.encrypted_check,
      p.iv_check,
      p.created_at,
      p.updated_at
    )
    console.log(`   ✓ User migrated: ${p.email} (ID preserved: ${p.id})`)
  }

  // ─── 3. Migrate credentials ──────────────────────────────────────────────
  console.log('\n🔐 Migrating credentials...')
  const { data: creds, error: credErr } = await supabase
    .from('credentials')
    .select('*')

  if (credErr) {
    console.error('   ⚠️ Failed to fetch credentials:', credErr.message)
  } else if (creds && creds.length > 0) {
    const stmt = db.prepare(`
      INSERT INTO local_credentials (
        id, user_id, title, category,
        encrypted_password, iv,
        encrypted_username, iv_username,
        encrypted_url, iv_url,
        encrypted_notes, iv_notes,
        is_favorite, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), COALESCE(?, datetime('now')))
    `)
    for (const c of creds) {
      stmt.run(
        c.id, c.user_id, c.title, c.category || 'general',
        c.encrypted_password, c.iv,
        c.encrypted_username, c.iv_username,
        c.encrypted_url, c.iv_url,
        c.encrypted_notes, c.iv_notes,
        c.is_favorite ? 1 : 0,
        c.created_at, c.updated_at
      )
    }
    console.log(`   ✓ Migrated ${creds.length} credential(s)`)
  } else {
    console.log('   (no credentials found)')
  }

  // ─── 4. Migrate TOTP entries ─────────────────────────────────────────────
  console.log('\n🔑 Migrating TOTP entries...')
  const { data: totps, error: totpErr } = await supabase
    .from('totp_entries')
    .select('*')

  if (totpErr) {
    console.error('   ⚠️ Failed to fetch TOTP:', totpErr.message)
  } else if (totps && totps.length > 0) {
    const stmt = db.prepare(`
      INSERT INTO local_totp_entries (
        id, user_id, issuer, account, encrypted_secret, iv_secret,
        digits, period, category, icon, is_favorite, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), COALESCE(?, datetime('now')))
    `)
    for (const t of totps) {
      stmt.run(
        t.id, t.user_id, t.issuer, t.account,
        t.encrypted_secret, t.iv_secret,
        t.digits || 6, t.period || 30,
        t.category || 'other', t.icon,
        t.is_favorite ? 1 : 0,
        t.created_at, t.updated_at
      )
    }
    console.log(`   ✓ Migrated ${totps.length} TOTP entry/entries`)
  } else {
    console.log('   (no TOTP entries found)')
  }

  // ─── 5. Migrate audit logs ───────────────────────────────────────────────
  console.log('\n📋 Migrating audit logs...')
  const { data: logs, error: logErr } = await supabase
    .from('audit_logs')
    .select('*')

  if (logErr) {
    console.error('   ⚠️ Failed to fetch audit logs:', logErr.message)
  } else if (logs && logs.length > 0) {
    const stmt = db.prepare(`
      INSERT INTO local_audit_logs (id, user_id, credential_id, action, ip_address, user_agent, created_at)
      VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))
    `)
    for (const l of logs) {
      stmt.run(
        l.id, l.user_id, l.credential_id, l.action,
        l.ip_address, l.user_agent, l.created_at
      )
    }
    console.log(`   ✓ Migrated ${logs.length} audit log(s)`)
  } else {
    console.log('   (no audit logs found)')
  }

  console.log('\n╔═══════════════════════════════════════════════════════╗')
  console.log('║  🎉 Migration complete!                               ║')
  console.log('║                                                       ║')
  console.log('║  Your data is now in local SQLite.                    ║')
  console.log('║  Make sure VAULT_MODE=local is set in your .env       ║')
  console.log('║  and restart the app.                                 ║')
  console.log('╚═══════════════════════════════════════════════════════╝')
  rl.close()
}

migrate().catch((err) => {
  console.error('\n❌ Migration failed:', err.message)
  console.error(err.stack)
  rl.close()
  process.exit(1)
})
