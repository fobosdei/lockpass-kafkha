/**
 * User Model — Dual mode: Supabase (cloud) or SQLite (local)
 * Uses service_role key (bypasses RLS) when in cloud mode
 */
const { isLocal, isCloud } = require('../db')
const LocalAuth = require('../db/localAuth')
const LocalUserModel = require('./localUserModel')
const { getSupabaseAdmin } = require('../middleware/security')

const UserModel = {
  async createAuthUser(email, password) {
    if (isLocal()) {
      return LocalAuth.createUser(email, password)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })
    if (error) throw error
    return data.user
  },

  async signInUser(email, password) {
    if (isLocal()) {
      return LocalAuth.signIn(email, password)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  async createProfile(userId, email, masterSalt) {
    if (isLocal()) {
      return LocalUserModel.createProfile(userId, email, masterSalt)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('user_profiles')
      .insert({ id: userId, email, master_salt: masterSalt })
      .select()
      .single()
    if (error) throw error
    return data
  },

  async getProfile(userId) {
    if (isLocal()) {
      return LocalUserModel.getProfile(userId)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async updateProfile(userId, updates) {
    if (isLocal()) {
      return LocalUserModel.updateProfile(userId, updates)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async emailExists(email) {
    if (isLocal()) {
      return LocalAuth.emailExists(email)
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase.auth.admin.listUsers()
    if (error) throw error
    return data.users.some(u => u.email === email)
  },

  async deleteAuthUser(userId) {
    if (isLocal()) {
      return LocalAuth.deleteUser(userId)
    }
    const supabase = getSupabaseAdmin()
    await supabase.auth.admin.deleteUser(userId)
  },
}

module.exports = UserModel
