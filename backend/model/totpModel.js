/**
 * TOTP Model — Dual mode: Supabase (cloud) or SQLite (local)
 */
const { isLocal, isCloud } = require('../db')
const LocalTOTPModel = require('./localTOTPModel')
const { getSupabaseAdmin } = require('../middleware/security')

const TOTPModel = {
  async getAll(userId) {
    if (isLocal()) {
      return LocalTOTPModel.getAll(userId)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('totp_entries')
      .select('*')
      .eq('user_id', userId)
      .order('is_favorite', { ascending: false })
      .order('issuer', { ascending: true })
    if (error) throw error
    return data || []
  },

  async create(entry) {
    if (isLocal()) {
      return LocalTOTPModel.create(entry)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('totp_entries')
      .insert(entry)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(entryId, userId, updates) {
    if (isLocal()) {
      return LocalTOTPModel.update(entryId, userId, updates)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('totp_entries')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', entryId)
      .eq('user_id', userId)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async remove(entryId, userId) {
    if (isLocal()) {
      return LocalTOTPModel.remove(entryId, userId)
    }
    const supabase = getSupabaseAdmin()
    const { error } = await supabase
      .from('totp_entries')
      .delete()
      .eq('id', entryId)
      .eq('user_id', userId)
    if (error) throw error
    return true
  },
}

module.exports = TOTPModel
