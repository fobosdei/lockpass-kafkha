import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Search, Plus, Lock, LogOut, Shield,
  Layers, Star, Users, Landmark, Briefcase, Mail, Box, Monitor,
  Menu, X,
} from 'lucide-react'
import logoImg from '../assets/lock-pass.png'
import useVaultStore from '../store/useVaultStore'
import CredentialCard from './CredentialCard'
import AddCredentialModal from './AddCredentialModal'

const CATEGORIES = [
  { value: 'all',            label: 'Todas',     Icon: Layers    },
  { value: 'favorites',      label: 'Favoritos', Icon: Star      },
  { value: 'general',        label: 'General',   Icon: Shield    },
  { value: 'redes_sociales', label: 'Social',    Icon: Users     },
  { value: 'banco',          label: 'Banco',     Icon: Landmark  },
  { value: 'trabajo',        label: 'Trabajo',   Icon: Briefcase },
  { value: 'email',          label: 'Email',     Icon: Mail      },
  { value: 'juegos',         label: 'Juegos',    Icon: Monitor   },
  { value: 'otro',           label: 'Otro',      Icon: Box       },
]

const SIDEBAR_WIDTH = 220

export default function Dashboard() {
  const {
    user, credentials, searchQuery, selectedCategory,
    showAddModal, showEditModal, editingEntry,
    setSearchQuery, setSelectedCategory, setShowAddModal,
    fetchCredentials, lockVault, signOut,
  } = useVaultStore()

  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => { fetchCredentials() }, [])

  const filtered = useVaultStore(s => s.getFilteredCredentials())

  const activeCategoryLabel = CATEGORIES.find(c => c.value === selectedCategory)?.label || 'Todas'

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden', position: 'relative' }}>

      {/* ── Sidebar Overlay ─────────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSidebarOpen(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 80,
              background: 'rgba(0,0,0,0.45)',
              backdropFilter: 'blur(2px)',
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Floating Sidebar (Drawer) ───────────────────────── */}
      <motion.aside
        initial={false}
        animate={{ x: sidebarOpen ? 0 : -SIDEBAR_WIDTH - 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{
          position: 'fixed',
          top: 12, bottom: 12, left: 12,
          width: SIDEBAR_WIDTH,
          zIndex: 90,
          background: 'rgba(12, 12, 15, 0.88)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)',
        }}
      >
        {/* Brand */}
        <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 10,
                background: 'var(--accent-dim)',
                border: '1px solid rgba(99,102,241,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden',
                padding: 4,
              }}>
                <img src={logoImg} alt="Vault" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', lineHeight: 1.2 }}>Vault</p>
                <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>Password Manager</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', padding: 4, borderRadius: 6,
                display: 'flex', alignItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Categories */}
        <div style={{ flex: 1, padding: '10px 8px', overflowY: 'auto' }}>
          <p style={{
            fontSize: 10, fontWeight: 600, color: 'var(--text-muted)',
            letterSpacing: '0.06em', marginBottom: 6, paddingLeft: 4,
          }}>
            CATEGORÍAS
          </p>
          {CATEGORIES.map(cat => {
            const isActive = selectedCategory === cat.value
            const count = cat.value === 'all'
              ? credentials.length
              : cat.value === 'favorites'
                ? credentials.filter(e => e.is_favorite).length
                : credentials.filter(e => e.category === cat.value).length

            return (
              <button
                key={cat.value}
                onClick={() => { setSelectedCategory(cat.value); setSidebarOpen(false) }}
                className={`nav-item ${isActive ? 'active' : ''}`}
                style={{ width: '100%', marginBottom: 1 }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
                  <cat.Icon size={13} style={{ flexShrink: 0 }} />
                  <span>{cat.label}</span>
                </span>
                {count > 0 && (
                  <span style={{
                    fontSize: 10, fontWeight: 600,
                    color: isActive ? 'var(--accent-light)' : 'var(--text-muted)',
                    background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                    padding: '1px 5px', borderRadius: 4,
                  }}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* User + actions */}
        <div style={{ padding: '10px 8px', borderTop: '1px solid var(--border)' }}>
          <div style={{ padding: '6px 10px', marginBottom: 4 }}>
            <p style={{
              fontSize: 11, color: 'var(--text-muted)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {user?.email}
            </p>
          </div>
          <SidebarAction icon={<Lock size={13} />} label="Bloquear" onClick={() => lockVault('manual')} />
          <SidebarAction
            icon={<LogOut size={13} />} label="Cerrar sesión" danger
            onClick={() => { if (confirm('¿Cerrar sesión?')) signOut() }}
          />
        </div>
      </motion.aside>

      {/* ── Main Content ─────────────────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>

        {/* ── Floating Top Bar (Menu + Search) ──────────────── */}
        <div style={{
          position: 'absolute',
          top: 12, left: 12, right: 12,
          zIndex: 50,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          {/* Menu button */}
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => setSidebarOpen(true)}
            style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(12, 12, 15, 0.78)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: 'var(--text-secondary)',
              flexShrink: 0,
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            }}
          >
            <Menu size={18} />
          </motion.button>

          {/* Floating Search Bar */}
          <div style={{
            flex: 1,
            position: 'relative',
            maxWidth: 480,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center',
              background: 'rgba(12, 12, 15, 0.78)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              padding: '0 4px 0 0',
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
              height: 40,
            }}>
              <Search size={14} style={{
                marginLeft: 12,
                color: 'var(--text-muted)', pointerEvents: 'none', flexShrink: 0,
              }} />
              <input
                type="text"
                placeholder="Buscar credenciales..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  padding: '8px 12px',
                  fontSize: 13,
                  color: 'var(--text)',
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--text-muted)', padding: 4, borderRadius: 6,
                    display: 'flex', alignItems: 'center', flexShrink: 0,
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Spacer to balance layout */}
          <div style={{ width: 40, flexShrink: 0 }} />
        </div>

        {/* ── Scrollable Content Area ───────────────────────── */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '68px 16px 88px',
        }}>
          {/* Header */}
          <div style={{ marginBottom: 12 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>
              {activeCategoryLabel}
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {filtered.length} {filtered.length === 1 ? 'credencial' : 'credenciales'}
            </p>
          </div>

          {/* List */}
          {filtered.length === 0 ? (
            <EmptyState query={searchQuery} category={selectedCategory} onAdd={() => setShowAddModal(true)} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filtered.map((entry, i) => (
                <CredentialCard key={entry.id} entry={entry} index={i} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ── Floating Action Button (Nueva) ──────────────────── */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.2 }}
        style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 60 }}
      >
        <motion.button
          onClick={() => setShowAddModal(true)}
          title="Nueva credencial"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.93 }}
          style={{
            width: 56, height: 56,
            borderRadius: '50%',
            border: 'none',
            cursor: 'pointer',
            position: 'relative',
            overflow: 'hidden',
            background: 'radial-gradient(ellipse at 36% 26%, rgba(255,255,255,0.22) 0%, transparent 52%), rgba(255,255,255,0.04)',
            backdropFilter: 'blur(4px) saturate(2.2) brightness(1.18)',
            WebkitBackdropFilter: 'blur(4px) saturate(2.2) brightness(1.18)',
            boxShadow: [
              '0 12px 36px rgba(0,0,0,0.55)',
              '0 4px 14px rgba(0,0,0,0.38)',
              'inset 0 1.5px 0 rgba(255,255,255,0.32)',
              'inset 0 -1px 0 rgba(0,0,0,0.22)',
              'inset 1px 0 0 rgba(255,255,255,0.1)',
            ].join(', '),
            color: 'rgba(255,255,255,0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Specular highlight top-left */}
          <div style={{
            position: 'absolute', top: 5, left: 6,
            width: '48%', height: '40%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at 30% 30%, rgba(255,255,255,0.36) 0%, transparent 68%)',
            pointerEvents: 'none',
          }} />
          <Plus size={22} style={{ position: 'relative', zIndex: 1, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.55))' }} />
        </motion.button>
      </motion.div>

      {/* ── Modals ───────────────────────────────────────────── */}
      <AnimatePresence>
        {showAddModal && <AddCredentialModal />}
        {showEditModal && editingEntry && <AddCredentialModal editEntry={editingEntry} />}
      </AnimatePresence>
    </div>
  )
}

function EmptyState({ query, category, onAdd }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '55%', textAlign: 'center', padding: 32,
    }}>
      <div style={{
        width: 52, height: 52, borderRadius: 14,
        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
      }}>
        <Shield size={22} style={{ color: 'var(--text-muted)' }} />
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
        {query ? 'Sin resultados' : 'Sin credenciales'}
      </h3>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20, maxWidth: 240, lineHeight: 1.6 }}>
        {query
          ? `No encontramos resultados para "${query}"`
          : category === 'favorites'
            ? 'Marca credenciales con ★ para verlas aquí'
            : 'Agrega tu primera credencial con el botón Nueva'}
      </p>
      {!query && category !== 'favorites' && (
        <button onClick={onAdd} className="btn-primary" style={{ gap: 6 }}>
          <Plus size={14} /> Nueva credencial
        </button>
      )}
    </div>
  )
}

function SidebarAction({ icon, label, onClick, danger }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: 7,
        padding: '7px 10px', borderRadius: 8, border: 'none',
        background: hover ? (danger ? 'var(--danger-dim)' : 'var(--bg-card)') : 'transparent',
        color: danger ? (hover ? 'var(--danger)' : 'var(--text-muted)') : (hover ? 'var(--text)' : 'var(--text-muted)'),
        cursor: 'pointer', fontSize: 13, transition: 'all 0.12s', marginBottom: 1,
      }}
    >
      {icon} {label}
    </button>
  )
}
