/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║  Vault Local Auth — bcrypt + JWT for offline mode              ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { v4: uuidv4 } = require('uuid')
const crypto = require('crypto')
const db = require('./sqlite')

const JWT_SECRET = process.env.JWT_SECRET || 'vault-local-secret-change-me'
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d'

const LocalAuth = {
  /**
   * Hash password with bcrypt
   */
  hashPassword(plain) {
    return bcrypt.hashSync(plain, 12)
  },

  /**
   * Compare plain password with hash
   */
  verifyPassword(plain, hash) {
    return bcrypt.compareSync(plain, hash)
  },

  /**
   * Create a new local user
   */
  createUser(email, password) {
    const id = uuidv4()
    const passwordHash = this.hashPassword(password)

    const stmt = db.prepare(`
      INSERT INTO local_users (id, email, password_hash, master_salt)
      VALUES (?, ?, ?, ?)
    `)
    stmt.run(id, email.toLowerCase().trim(), passwordHash, '')

    return { id, email: email.toLowerCase().trim() }
  },

  /**
   * Sign in — returns session tokens
   */
  signIn(email, password) {
    const stmt = db.prepare(`SELECT * FROM local_users WHERE email = ?`)
    const user = stmt.get(email.toLowerCase().trim())

    if (!user) {
      const err = new Error('Credenciales inválidas')
      err.status = 401
      throw err
    }

    const valid = this.verifyPassword(password, user.password_hash)
    if (!valid) {
      const err = new Error('Credenciales inválidas')
      err.status = 401
      throw err
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    )

    return {
      user: { id: user.id, email: user.email },
      session: {
        access_token: token,
        refresh_token: token, // local mode: same token, client handles it
        expires_at: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
      },
    }
  },

  /**
   * Verify JWT and return user payload
   */
  getUser(token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET)
      return {
        id: payload.sub,
        email: payload.email,
      }
    } catch {
      return null
    }
  },

  /**
   * Check if email already exists
   */
  emailExists(email) {
    const stmt = db.prepare(`SELECT 1 FROM local_users WHERE email = ?`)
    return !!stmt.get(email.toLowerCase().trim())
  },

  /**
   * Delete user (rollback helper)
   */
  deleteUser(userId) {
    const stmt = db.prepare(`DELETE FROM local_users WHERE id = ?`)
    stmt.run(userId)
  },
}

module.exports = LocalAuth
