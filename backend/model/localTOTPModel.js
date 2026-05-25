/**
 * Local TOTP Model — SQLite operations for totp_entries
 */
const { v4: uuidv4 } = require('uuid')
const db = require('../db/sqlite')

const LocalTOTPModel = {
  getAll(userId) {
    const stmt = db.prepare(`
      SELECT * FROM local_totp_entries
      WHERE user_id = ?
      ORDER BY is_favorite DESC, issuer ASC
    `)
    return stmt.all(userId)
  },

  create(entry) {
    const id = uuidv4()
    const stmt = db.prepare(`
      INSERT INTO local_totp_entries (
        id, user_id, issuer, account, encrypted_secret, iv_secret,
        digits, period, category, icon
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    stmt.run(
      id,
      entry.user_id,
      entry.issuer,
      entry.account,
      entry.encrypted_secret,
      entry.iv_secret,
      entry.digits || 6,
      entry.period || 30,
      entry.category || 'other',
      entry.icon || null
    )
    return this.getById(id)
  },

  getById(id) {
    const stmt = db.prepare(`SELECT * FROM local_totp_entries WHERE id = ?`)
    return stmt.get(id) || null
  },

  update(entryId, userId, updates) {
    const allowed = [
      'issuer', 'account', 'encrypted_secret', 'iv_secret',
      'digits', 'period', 'category', 'icon', 'is_favorite',
    ]
    const fields = []
    const values = []
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        fields.push(`${key} = ?`)
        let val = updates[key]
        if (key === 'is_favorite') val = val ? 1 : 0
        values.push(val)
      }
    }
    if (fields.length === 0) return this.getById(entryId)

    values.push(entryId, userId)
    const stmt = db.prepare(`
      UPDATE local_totp_entries
      SET ${fields.join(', ')}, updated_at = datetime('now')
      WHERE id = ? AND user_id = ?
    `)
    stmt.run(...values)
    return this.getById(entryId)
  },

  remove(entryId, userId) {
    const stmt = db.prepare(`DELETE FROM local_totp_entries WHERE id = ? AND user_id = ?`)
    const info = stmt.run(entryId, userId)
    return info.changes > 0
  },
}

module.exports = LocalTOTPModel
