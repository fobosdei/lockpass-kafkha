/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║  Vault DB Factory — Selects SQLite (local) or Supabase (cloud) ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */
const LocalAuth = require('./localAuth')

const MODE = (process.env.VAULT_MODE || 'cloud').toLowerCase()

function isLocal() {
  return MODE === 'local'
}

function isCloud() {
  return MODE === 'cloud'
}

module.exports = {
  MODE,
  isLocal,
  isCloud,
  getLocalAuth: () => LocalAuth,
}
