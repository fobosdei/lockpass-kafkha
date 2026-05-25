import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Eye, EyeOff, Globe, Monitor, Github, Users,
  Landmark, Briefcase, Mail, Box, Layers, RefreshCw,
  Lock, User, Link, FileText, Sparkles, ShieldCheck,
} from 'lucide-react'
import toast from 'react-hot-toast'
import useVaultStore from '../store/useVaultStore'

const CATEGORIES = [
  { value: 'general',        label: 'General',    Icon: Layers,    color: '#a1a1aa' },
  { value: 'redes_sociales', label: 'Social',     Icon: Users,     color: '#60a5fa' },
  { value: 'banco',          label: 'Banco',      Icon: Landmark,  color: '#4ade80' },
  { value: 'trabajo',        label: 'Trabajo',    Icon: Briefcase, color: '#f472b6' },
  { value: 'email',          label: 'Email',      Icon: Mail,      color: '#fbbf24' },
  { value: 'juegos',         label: 'Juegos',     Icon: Monitor,   color: '#a78bfa' },
  { value: 'otro',           label: 'Otro',       Icon: Box,       color: '#94a3b8' },
]

/** Generate a secure random password */
function generatePassword(length = 16) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+'
  const arr = new Uint8Array(length)
  crypto.getRandomValues(arr)
  return Array.from(arr).map(b => chars[b % chars.length]).join('')
}

/** Password strength evaluator */
function checkStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'transparent' }
  let score = 0
  if (pw.length >= 8)  score += 20
  if (pw.length >= 14) score += 20
  if (/[A-Z]/.test(pw)) score += 15
  if (/[0-9]/.test(pw)) score += 15
  if (/[^a-zA-Z0-9]/.test(pw)) score += 30
  if (score < 40)  return { score, label: 'Débil', color: '#f87171' }
  if (score < 70)  return { score, label: 'Media', color: '#fb923c' }
  if (score < 90)  return { score, label: 'Fuerte', color: '#facc15' }
  return { score, label: 'Muy fuerte', color: '#4ade80' }
}

// Premium input field component
function Field({ label, icon: Icon, type = 'text', placeholder, value, onChange, rightSlot, required }) {
  const [focused, setFocused] = useState(false)
  const hasValue = value && value.length > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 3 }}>
        {label}
        {required && <span style={{ color: 'var(--danger)', fontSize: 10 }}>*</span>}
      </label>
      <div style={{
        position: 'relative',
        borderRadius: 10,
        background: focused ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${focused ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)'}`,
        transition: 'all 0.2s ease',
      }}>
        <Icon size={15} style={{
          position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
          color: focused ? 'rgba(99,102,241,0.7)' : 'var(--text-muted)',
          pointerEvents: 'none',
          transition: 'color 0.2s',
        }} />
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            borderRadius: 10,
            padding: '10px 12px 10px 36px',
            paddingRight: rightSlot ? 80 : 12,
            fontSize: 13,
            color: 'var(--text)',
            fontFamily: 'inherit',
            outline: 'none',
            letterSpacing: hasValue && type === 'password' ? '0.05em' : 'inherit',
          }}
        />
        {rightSlot && (
          <div style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}>
            {rightSlot}
          </div>
        )}
      </div>
    </div>
  )
}

export default function AddCredentialModal({ editEntry = null, onClose }) {
  const isEdit = !!editEntry
  const { addCredential, updateCredential, setShowAddModal, setShowEditModal } = useVaultStore()

  const [title, setTitle]       = useState(editEntry?.title || '')
  const [username, setUsername] = useState(editEntry?.username || '')
  const [password, setPassword] = useState(editEntry?.password || '')
  const [url, setUrl]           = useState(editEntry?.url || '')
  const [notes, setNotes]       = useState(editEntry?.notes || '')
  const [category, setCategory] = useState(editEntry?.category || 'general')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)

  const strength = checkStrength(password)

  const handleGenerate = () => {
    const pw = generatePassword()
    setPassword(pw)
    setShowPass(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) { toast.error('El nombre del servicio es requerido'); return }
    if (!password.trim()) { toast.error('La contraseña es requerida'); return }

    setLoading(true)
    try {
      if (isEdit) {
        await updateCredential(editEntry.id, { title, username, password, url, notes, category })
        toast.success('Credencial actualizada')
        setShowEditModal(false)
      } else {
        await addCredential({ title, username, password, url, notes, category })
        toast.success('Credencial guardada')
        setShowAddModal(false)
      }
      onClose?.()
    } catch (err) {
      toast.error(err.message || 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (isEdit) setShowEditModal(false)
    else setShowAddModal(false)
    onClose?.()
  }

  const selectedCat = CATEGORIES.find(c => c.value === category)

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.55)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '16px',
        }}
        onClick={e => { if (e.target === e.currentTarget) handleClose() }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          style={{
            width: '100%',
            maxWidth: 440,
            maxHeight: '92vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 20,
            background: 'rgba(14, 14, 18, 0.82)',
            backdropFilter: 'blur(32px) saturate(1.3)',
            WebkitBackdropFilter: 'blur(32px) saturate(1.3)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 24px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)',
          }}
        >
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '20px 22px 0',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: 'linear-gradient(135deg, rgba(22,101,52,0.25), rgba(22,101,52,0.1))',
                border: '1px solid rgba(34,197,94,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 20px rgba(34,197,94,0.12)',
              }}>
                {isEdit
                  ? <ShieldCheck size={16} style={{ color: '#4ade80' }} />
                  : <Sparkles size={16} style={{ color: '#4ade80' }} />
                }
              </div>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', letterSpacing: '-0.01em' }}>
                  {isEdit ? 'Editar credencial' : 'Nueva credencial'}
                </h3>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                  {isEdit ? 'Actualiza los datos de esta cuenta' : 'Guarda una nueva cuenta de forma segura'}
                </p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleClose}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                cursor: 'pointer',
                color: 'var(--text-muted)',
                padding: 6,
                display: 'flex', alignItems: 'center',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = 'var(--text)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              <X size={16} />
            </motion.button>
          </div>

          {/* Scrollable form */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '18px 22px 22px' }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Service name */}
              <Field
                label="Servicio / Sitio web"
                icon={Globe}
                placeholder="Google, Netflix, Instagram..."
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />

              {/* Username */}
              <Field
                label="Usuario / Correo"
                icon={User}
                placeholder="tu@email.com o nombre de usuario"
                value={username}
                onChange={e => setUsername(e.target.value)}
              />

              {/* Password */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 3 }}>
                  Contraseña <span style={{ color: 'var(--danger)', fontSize: 10 }}>*</span>
                </label>
                <div style={{
                  position: 'relative',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  transition: 'all 0.2s ease',
                }}>
                  <Lock size={15} style={{
                    position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                    color: 'var(--text-muted)', pointerEvents: 'none',
                  }} />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Tu contraseña"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 10,
                      padding: '10px 12px 10px 36px',
                      paddingRight: 80,
                      fontSize: 13,
                      color: 'var(--text)',
                      fontFamily: password && !showPass ? 'monospace' : 'inherit',
                      outline: 'none',
                      letterSpacing: password && !showPass ? '0.08em' : 'inherit',
                    }}
                  />
                  <div style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: 3 }}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={handleGenerate}
                      title="Generar contraseña segura"
                      style={{
                        background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.2)',
                        borderRadius: 6, cursor: 'pointer', padding: '4px 7px',
                        color: '#4ade80', display: 'flex', alignItems: 'center',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(34,197,94,0.2)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(34,197,94,0.12)' }}
                    >
                      <RefreshCw size={12} />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={() => setShowPass(p => !p)}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: 'var(--text-muted)', display: 'flex', alignItems: 'center',
                        padding: 4, borderRadius: 6,
                        transition: 'color 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-secondary)' }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)' }}
                    >
                      {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </motion.button>
                  </div>
                </div>

                {/* Strength bar */}
                {password && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${strength.score}%` }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                        style={{ height: '100%', borderRadius: 99, background: strength.color }}
                      />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 600, color: strength.color, minWidth: 70, textAlign: 'right' }}>
                      {strength.label}
                    </span>
                  </div>
                )}
              </div>

              {/* URL */}
              <Field
                label="URL del sitio"
                icon={Link}
                placeholder="https://google.com (opcional)"
                value={url}
                onChange={e => setUrl(e.target.value)}
              />

              {/* Category pills */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Categoría
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {CATEGORIES.map(cat => {
                    const isActive = category === cat.value
                    return (
                      <motion.button
                        key={cat.value}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => setCategory(cat.value)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 5,
                          padding: '6px 12px',
                          borderRadius: 20,
                          border: '1px solid',
                          cursor: 'pointer', fontSize: 11, fontWeight: 500,
                          transition: 'all 0.2s ease',
                          background: isActive
                            ? `${cat.color}18`
                            : 'rgba(255,255,255,0.03)',
                          borderColor: isActive
                            ? `${cat.color}50`
                            : 'rgba(255,255,255,0.08)',
                          color: isActive
                            ? cat.color
                            : 'var(--text-muted)',
                          boxShadow: isActive
                            ? `0 0 16px ${cat.color}15`
                            : 'none',
                        }}
                        onMouseEnter={e => {
                          if (!isActive) {
                            e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
                            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'
                            e.currentTarget.style.color = 'var(--text-secondary)'
                          }
                        }}
                        onMouseLeave={e => {
                          if (!isActive) {
                            e.currentTarget.style.background = 'rgba(255,255,255,0.03)'
                            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'
                            e.currentTarget.style.color = 'var(--text-muted)'
                          }
                        }}
                      >
                        <cat.Icon size={12} />
                        {cat.label}
                      </motion.button>
                    )
                  })}
                </div>
              </div>

              {/* Notes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Notas (opcional)
                </label>
                <div style={{
                  position: 'relative',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  transition: 'all 0.2s ease',
                }}>
                  <FileText size={15} style={{
                    position: 'absolute', left: 12, top: 11,
                    color: 'var(--text-muted)', pointerEvents: 'none',
                  }} />
                  <textarea
                    placeholder="PIN, preguntas de seguridad, etc."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={2}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 10,
                      padding: '10px 12px 10px 36px',
                      fontSize: 13,
                      color: 'var(--text)',
                      fontFamily: 'inherit',
                      outline: 'none',
                      resize: 'vertical',
                      minHeight: 56,
                    }}
                  />
                </div>
              </div>

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  width: '100%',
                  marginTop: 6,
                  padding: '12px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  background: loading
                    ? 'rgba(22, 101, 52, 0.2)'
                    : 'linear-gradient(135deg, rgba(22,101,52,0.35), rgba(22,101,52,0.2))',
                  color: '#bbf7d0',
                  border: '1px solid rgba(34, 197, 94, 0.25)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  transition: 'all 0.2s',
                  letterSpacing: '0.01em',
                  boxShadow: '0 4px 20px rgba(22, 163, 74, 0.15)',
                }}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                      style={{
                        display: 'inline-block', width: 14, height: 14,
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: '#fff', borderRadius: '50%',
                      }}
                    />
                    Guardando...
                  </span>
                ) : (
                  <>
                    {isEdit ? <ShieldCheck size={16} /> : <Sparkles size={16} />}
                    {isEdit ? 'Guardar cambios' : 'Guardar credencial'}
                  </>
                )}
              </motion.button>
            </form>
          </div>

          {/* Footer */}
          <div style={{
            padding: '10px 22px 14px',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            textAlign: 'center',
          }}>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', opacity: 0.6 }}>
              {selectedCat
                ? `Se guardará en la categoría ${selectedCat.label.toLowerCase()}`
                : 'Selecciona una categoría para organizar tu credencial'
              }
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
