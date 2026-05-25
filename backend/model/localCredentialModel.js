/**
 * Local Credential Model — SQLite operations for credentials
 */
const { v4: uuidv4 } = require('uuid')
const db = require('../db/sqlite')

const LocalCredentialModel = {
  getAll(userId) {
    const stmt = db.prepare(`
      SELECT * FROM local_credentials
      WHERE user_id = ?
      ORDER BY is_favorite DESC, title ASC
    `)
    return stmt.all(userId)
  },

  create(entry) {
    const id = uuidv4()
    const stmt = db.prepare(`
      INSERT INTO local_credentials (
        id, user_id, title, category,
        encrypted_password, iv,
        encrypted_username, iv_username,
        encrypted_url, iv_url,
        encrypted_notes, iv_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    stmt.run(
      id,
      entry.user_id,
      entry.title,
      entry.category || 'general',
      entry.encrypted_password,
      entry.iv,
      entry.encrypted_username || null,
      entry.iv_username || null,
      entry.encrypted_url || null,
      entry.iv_url || null,
      entry.encrypted_notes || null,
      entry.iv_notes || null
    )
    return this.getById(id)
  },

  getById(id) {
    const stmt = db.prepare(`SELECT * FROM local_credentials WHERE id = ?`)
    return stmt.get(id) || null
  },

  update(id, userId, updates) {
    const allowed = [
      'title', 'category', 'is_favorite',
      'encrypted_password', 'iv',
      'encrypted_username', 'iv_username',
      'encrypted_url', 'iv_url',
      'encrypted_notes', 'iv_notes',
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
    if (fields.length === 0) return this.getById(id)

    values.push(id, userId)
    const stmt = db.prepare(`
      UPDATE local_credentials
      SET ${fields.join(', ')}, updated_at = datetime('now')
      WHERE id = ? AND user_id = ?
    `)
    stmt.run(...values)
    return this.getById(id)
  },

  remove(id, userId) {
    const stmt = db.prepare(`DELETE FROM local_credentials WHERE id = ? AND user_id = ?`)
    const info = stmt.run(id, userId)
    return info.changes > 0
  },
}

module.exports = LocalCredentialModel
