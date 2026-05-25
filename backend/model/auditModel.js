/**
 * Audit Model — Dual mode: Supabase (cloud) or SQLite (local)
 */
const { isLocal, isCloud } = require('../db')
const LocalAuditModel = require('./localAuditModel')
const { getSupabaseAdmin } = require('../middleware/security')

const AuditModel = {
  async log(userId, action, meta = {}) {
    if (isLocal()) {
      return LocalAuditModel.log(userId, action, meta)
    }
    const supabase = getSupabaseAdmin()
    try {
      await supabase.from('audit_logs').insert({
        user_id: userId,
        credential_id: meta.credentialId || null,
        action,
        ip_address: meta.ip || null,
        user_agent: meta.userAgent || null,
      })
    } catch (err) {
      // Audit logging should never break the main flow
      console.error('[AuditModel]', err.message)
    }
  },
}

module.exports = AuditModel
