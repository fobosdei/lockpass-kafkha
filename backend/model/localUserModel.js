/**
 * Local User Model — SQLite operations for user_profiles
 */
const db = require('../db/sqlite')

const LocalUserModel = {
  createProfile(userId, email, masterSalt) {
    const stmt = db.prepare(`
      UPDATE local_users SET master_salt = ? WHERE id = ?
    `)
    stmt.run(masterSalt, userId)
    return this.getProfile(userId)
  },

  getProfile(userId) {
    const stmt = db.prepare(`SELECT * FROM local_users WHERE id = ?`)
    return stmt.get(userId) || null
  },

  updateProfile(userId, updates) {
    const fields = []
    const values = []
    for (const [key, value] of Object.entries(updates)) {
      fields.push(`${key} = ?`)
      values.push(value)
    }
    values.push(userId)
    const stmt = db.prepare(`
      UPDATE local_users
      SET ${fields.join(', ')}, updated_at = datetime('now')
      WHERE id = ?
    `)
    stmt.run(...values)
    return this.getProfile(userId)
  },

  emailExists(email) {
    const stmt = db.prepare(`SELECT 1 FROM local_users WHERE email = ?`)
    return !!stmt.get(email.toLowerCase().trim())
  },
}

module.exports = LocalUserModel
