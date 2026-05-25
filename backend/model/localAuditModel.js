/**
 * Local Audit Model — SQLite operations for audit_logs
 */
const { v4: uuidv4 } = require('uuid')
const db = require('../db/sqlite')

const LocalAuditModel = {
  log(userId, action, meta = {}) {
    const id = uuidv4()
    const stmt = db.prepare(`
      INSERT INTO local_audit_logs (id, user_id, credential_id, action, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    stmt.run(
      id,
      userId,
      meta.credentialId || null,
      action,
      meta.ip || null,
      meta.userAgent || null
    )
    return id
  },
}

module.exports = LocalAuditModel
