/**
 * Credential Model — Dual mode: Supabase (cloud) or SQLite (local)
 * Uses service_role key (bypasses RLS) when in cloud mode
 * All actual data is encrypted — backend only stores ciphertext
 */
const { isLocal, isCloud } = require('../db')
const LocalCredentialModel = require('./localCredentialModel')
const { getSupabaseAdmin } = require('../middleware/security')

const CredentialModel = {
  async getAll(userId) {
    if (isLocal()) {
      return LocalCredentialModel.getAll(userId)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('credentials')
      .select('*')
      .eq('user_id', userId)
      .order('is_favorite', { ascending: false })
      .order('title', { ascending: true })
    if (error) throw error
    return data || []
  },

  async create(entry) {
    if (isLocal()) {
      return LocalCredentialModel.create(entry)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('credentials')
      .insert(entry)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id, userId, updates) {
    if (isLocal()) {
      return LocalCredentialModel.update(id, userId, updates)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('credentials')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async remove(id, userId) {
    if (isLocal()) {
      return LocalCredentialModel.remove(id, userId)
    }
    const supabase = getSupabaseAdmin()
    const { error } = await supabase
      .from('credentials')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
    if (error) throw error
    return true
  },
}

module.exports = CredentialModel
