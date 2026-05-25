import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Eye, EyeOff, Copy, Star, Trash2, Pencil, ExternalLink,
  Globe, Monitor, Github, Users, Landmark, Briefcase, Mail, Box, Layers,
} from 'lucide-react'
import toast from 'react-hot-toast'
import useVaultStore from '../store/useVaultStore'

// Category icon map
const CATEGORY_ICONS = {
  general:        Layers,
  redes_sociales: Users,
  banco:          Landmark,
  trabajo:        Briefcase,
  email:          Mail,
  juegos:         Monitor,
  otro:           Box,
}

const CATEGORY_COLORS = {
  general:        '#a1a1aa',
  redes_sociales: '#60a5fa',
  banco:          '#4ade80',
  trabajo:        '#f472b6',
  email:          '#fbbf24',
  juegos:         '#a78bfa',
  otro:           '#94a3b8',
}

// Auto-detect service icon by title keywords
function ServiceIcon({ title }) {
  const t = title.toLowerCase()
  let Icon = Globe
  let color = '#6366f1'

  if (t.includes('google') || t.includes('gmail')) { Icon = Globe; color = '#4285f4' }
  else if (t.includes('github')) { Icon = Github; color = '#e2e8f0' }
  else if (t.includes('microsoft') || t.includes('outlook') || t.includes('xbox')) { Icon = Monitor; color = '#0078d4' }
  else if (t.includes('facebook') || t.includes('instagram') || t.includes('twitter') || t.includes('x.com')) { Icon = Users; color = '#1877f2' }
  else if (t.includes('bank') || t.includes('banco') || t.includes('paypal')) { Icon = Landmark; color = '#4ade80' }
  else if (t.includes('mail') || t.includes('email') || t.includes('correo')) { Icon = Mail; color = '#f59e0b' }

  return (
    <div style={{
      width: 40, height: 40, borderRadius: 12,
      background: `linear-gradient(135deg, ${color}18, ${color}08)`,
      border: `1px solid ${color}25`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
      boxShadow: `0 0 20px ${color}10`,
    }}>
      <Icon size={18} style={{ color, opacity: 0.95 }} />
    </div>
  )
}

/** Copy text to clipboard */
async function copyToClipboard(text, label) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${label} copiado`)
  } catch {
    toast.error('Error al copiar')
  }
}

export default function CredentialCard({ entry, index = 0 }) {
  const [showPassword, setShowPassword] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 })
  const cardRef = useRef(null)
  const { toggleFavorite, deleteCredential, setEditingEntry, setShowEditModal } = useVaultStore()

  const handleMouseMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setMousePos({ x, y })
  }

  const CategoryIcon = CATEGORY_ICONS[entry.category] || Globe
  const categoryColor = CATEGORY_COLORS[entry.category] || '#a1a1aa'

  const handleDelete = async () => {
    if (!confirm(`¿Eliminar "${entry.title}"?`)) return
    try {
      await deleteCredential(entry.id)
      toast.success('Credencial eliminada')
    } catch (err) {
      toast.error(err.message || 'Error al eliminar')
    }
  }

  const handleEdit = () => {
    setEditingEntry(entry)
    setShowEditModal(true)
  }

  const maskedPassword = '•'.repeat(Math.min(entry.password?.length || 10, 16))

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: 'easeOut' }}
      className="credential-card"
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '14px 16px',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 14,
        background: hovered
          ? 'rgba(20, 20, 24, 0.72)'
          : 'rgba(16, 16, 20, 0.58)',
        backdropFilter: 'blur(16px) saturate(1.2)',
        WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
        border: `1px solid ${hovered ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)'}`,
        boxShadow: hovered
          ? '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)'
          : '0 2px 8px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.03)',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'default',
      }}
    >
      {/* Hover glow effect */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        background: hovered
          ? `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(255,255,255,0.04), transparent 40%)`
          : 'none',
        pointerEvents: 'none',
        opacity: hovered ? 1 : 0,
        transition: 'opacity 0.3s ease',
      }} />

      {/* Top row: icon + title + actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative', zIndex: 1 }}>
        <ServiceIcon title={entry.title} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <h3 style={{
              fontSize: 14, fontWeight: 600, color: 'var(--text)',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              letterSpacing: '-0.01em',
            }}>
              {entry.title}
            </h3>
            {entry.is_favorite && (
              <Star size={11} style={{ color: 'var(--warning)', fill: 'var(--warning)', flexShrink: 0 }} />
            )}
          </div>
          {entry.username && (
            <p style={{
              fontSize: 12, color: 'var(--text-muted)',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              marginTop: 2,
            }}>
              {entry.username}
            </p>
          )}
        </div>

        {/* Category badge */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          padding: '3px 8px',
          borderRadius: 6,
          background: `${categoryColor}12`,
          border: `1px solid ${categoryColor}20`,
          flexShrink: 0,
        }}>
          <CategoryIcon size={10} style={{ color: categoryColor, opacity: 0.8 }} />
          <span style={{ fontSize: 10, fontWeight: 500, color: categoryColor, textTransform: 'capitalize', opacity: 0.9 }}>
            {entry.category === 'redes_sociales' ? 'social' : entry.category}
          </span>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          {entry.url && (
            <ActionBtn
              icon={<ExternalLink size={13} />}
              title="Abrir sitio"
              onClick={() => window.open(entry.url.startsWith('http') ? entry.url : `https://${entry.url}`, '_blank')}
            />
          )}
          <ActionBtn
            icon={<Star size={13} style={{ fill: entry.is_favorite ? 'var(--warning)' : 'none' }} />}
            title={entry.is_favorite ? 'Quitar favorito' : 'Favorito'}
            onClick={() => toggleFavorite(entry.id)}
            active={entry.is_favorite}
            activeColor="var(--warning)"
          />
          <ActionBtn icon={<Pencil size={13} />} title="Editar" onClick={handleEdit} />
          <ActionBtn icon={<Trash2 size={13} />} title="Eliminar" onClick={handleDelete} danger />
        </div>
      </div>

      {/* Password row */}
      <div style={{
        marginTop: 12,
        padding: '8px 12px',
        borderRadius: 10,
        background: 'rgba(0,0,0,0.35)',
        border: '1px solid rgba(255,255,255,0.04)',
        display: 'flex', alignItems: 'center', gap: 10,
        position: 'relative', zIndex: 1,
      }}>
        <Lock size={12} style={{ color: 'var(--text-muted)', flexShrink: 0, opacity: 0.5 }} />
        <span style={{
          flex: 1,
          fontFamily: showPassword ? "'JetBrains Mono', monospace" : 'inherit',
          fontSize: showPassword ? 12 : 13,
          color: showPassword ? 'var(--text)' : 'var(--text-secondary)',
          letterSpacing: showPassword ? '0.05em' : '0.2em',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {showPassword ? entry.password : maskedPassword}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            onClick={() => setShowPassword(p => !p)}
            title={showPassword ? 'Ocultar' : 'Mostrar'}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', display: 'flex', padding: 4,
              borderRadius: 5,
              transition: 'background 0.12s, color 0.12s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' }}
          >
            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => copyToClipboard(entry.password, 'Contraseña')}
            title="Copiar contraseña"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 6,
              cursor: 'pointer', padding: '4px 10px',
              color: 'rgba(255,255,255,0.6)',
              display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 11, fontWeight: 500,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.12)'
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'
              e.currentTarget.style.color = 'rgba(255,255,255,0.9)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'
              e.currentTarget.style.color = 'rgba(255,255,255,0.6)'
            }}
          >
            <Copy size={11} /> Copiar
          </motion.button>
        </div>
      </div>

      {/* Username copy row */}
      {entry.username && (
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => copyToClipboard(entry.username, 'Usuario')}
          style={{
            marginTop: 6, width: '100%',
            background: 'none',
            border: 'none', cursor: 'pointer', textAlign: 'left',
            color: 'var(--text-muted)', fontSize: 11,
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '3px 0',
            opacity: 0.45,
            transition: 'opacity 0.15s',
            position: 'relative', zIndex: 1,
          }}
          onMouseEnter={e => { e.currentTarget.style.opacity = '0.85' }}
          onMouseLeave={e => { e.currentTarget.style.opacity = '0.45' }}
        >
          <Copy size={10} /> Copiar usuario
        </motion.button>
      )}
    </motion.div>
  )
}

function ActionBtn({ icon, title, onClick, danger, active, activeColor }) {
  const [hover, setHover] = useState(false)
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover
          ? (danger ? 'var(--danger-dim)' : active ? `${activeColor}20` : 'rgba(255,255,255,0.08)')
          : 'transparent',
        border: 'none', borderRadius: 7,
        cursor: 'pointer', padding: '6px 7px',
        color: danger
          ? (hover ? 'var(--danger)' : 'var(--text-muted)')
          : active
            ? activeColor
            : (hover ? 'var(--text)' : 'var(--text-muted)'),
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {icon}
    </motion.button>
  )
}

// Lock icon component
function Lock({ size, style }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>
  )
}
