# CLAUDE.md — Lock Pass / Vault Password Manager

> **Contexto rápido para Claude:** Este es un gestor de contraseñas de escritorio (Electron) construido con React + Vite. El usuario es Kafkha (colombiano). Usa "chimba" como calificativo de calidad. Stack moderno, dark mode, glassmorphism, shaders WebGL.

---

## 🏗️ Arquitectura

```
Electron (main.js) ←→ React Frontend (Vite)
                        ↓
              Express Backend (:4000)
                        ↓
              Supabase (PostgreSQL + Auth)
```

| Capa | Tecnología |
|------|-----------|
| Desktop | Electron 40 (frameless, custom TitleBar) |
| Frontend | React 18 + Vite + TailwindCSS base + CSS-in-JS (style prop) |
| Estado | Zustand (`useVaultStore`) |
| Animaciones | Framer Motion |
| Fondo WebGL | `ogl` (Dither shader con Bayer dithering + FBM noise) |
| Glass effects | LiquidGlass.jsx (SVG filters: feDisplacementMap RGB + backdrop-filter) |
| Backend | Express.js (rate limiting, Helmet, JWT) |
| DB/Auth | Supabase (PostgreSQL + RLS policies) |
| Cifrado | Web Crypto API: AES-256-GCM + PBKDF2 (100k iter) |

---

## 📁 Estructura clave

```
src/
├── App.jsx                      # Router principal (auth → lock → dashboard)
├── main.jsx                     # Entry point
├── components/
│   ├── Dither.jsx               # 🎨 FONDO ACTUAL — shader WebGL con ondas + dithering
│   ├── LiquidGlass.jsx          # 💧 Componente glassmorphism (SVG feDisplacementMap RGB)
│   ├── Dashboard.jsx            # Panel principal: sidebar flotante + search flotante + FAB
│   ├── CredentialCard.jsx       # Tarjetas de credenciales (glassmorphism + hover glow)
│   ├── AddCredentialModal.jsx   # Modal add/edit (glassmorphism premium + pills)
│   ├── AuthScreen.jsx           # Login/registro (fondo Dither visible)
│   ├── LockScreen.jsx           # Pantalla de desbloqueo con contraseña maestra
│   ├── TitleBar.jsx             # Barra custom (frameless Electron)
│   ├── TOTPCard.jsx             # Tarjetas TOTP (códigos 2FA)
│   ├── AddTOTPModal.jsx         # Modal para agregar TOTP
│   ├── PasswordGenerator.jsx    # Generador standalone
│   ├── ColorBends.jsx           # 🗑️ ANTIGUO fondo (ya no se usa)
│   ├── FaultyTerminal.jsx       # 🗑️ ANTIGUO fondo (ya no se usa)
│   └── ThreeBackground.jsx      # 🗑️ ANTIGUO fondo (ya no se usa)
├── store/
│   └── useVaultStore.js         # Zustand: auth, credenciales, modales, categorías
├── utils/
│   ├── crypto.js                # AES-256-GCM, PBKDF2, checkPasswordStrength
│   ├── supabase.js              # Cliente Supabase
│   └── totp.js                  # Lógica TOTP
└── styles/
    └── globals.css              # Variables CSS, .vault-input, .btn-primary, scrollbar
```

---

## 🎨 Sistema de diseño (OBSEQUIOSO — leer antes de tocar UI)

### Paleta (CSS Variables en globals.css)
```css
--bg: #09090b           /* zinc-950 */
--bg-surface: #111113
--bg-elevated: #18181b  /* zinc-900 */
--bg-card: #1c1c1f
--border: #27272a       /* zinc-800 */
--border-mid: #3f3f46   /* zinc-700 */
--text: #fafafa
--text-secondary: #a1a1aa
--text-muted: #52525b
--accent: #166534       /* green-800 */
--accent-light: #16a34a /* green-600 */
--accent-dim: rgba(22,101,52,0.15)
--accent-ring: rgba(22,163,74,0.25)
--success: #4ade80
--danger: #f87171
--warning: #fb923c
```

### Patrones visuales actuales

1. **Glassmorphism**: Todo usa `backdrop-filter: blur()` + fondo `rgba()` + borde `rgba(255,255,255,0.08)`.
2. **Bordes redondeados**: `--radius: 10px`, `--radius-lg: 14px`, `--radius-xl: 18px`.
3. **Sombras sutiles**: `0 8px 32px rgba(0,0,0,0.4)` para elevación.
4. **Hover glow**: Cards tienen `radial-gradient` que sigue el mouse (`--mouse-x/y`).
5. **Inputs**: Sin `.vault-input` ya. Ahora son inputs personalizados con fondo `rgba(255,255,255,0.03)`, borde animado en focus con color índigo.
6. **Botones**: Fondo translúcido + borde sutil + hover con más opacidad. El FAB usa `<LiquidGlass>`.
7. **Iconos**: Todos de `lucide-react`. El logo de la app es `lock-pass.png` (reemplazó Shield en todos lados).

### Componentes reutilizables

**`LiquidGlass.jsx`** — Envuelve cualquier elemento para efecto "gota de agua":
```jsx
<LiquidGlass width={64} height={64} borderRadius={32} brightness={60} opacity={0.5} blur={14}>
  <button>...</button>
</LiquidGlass>
```
Props clave: `borderWidth`, `brightness`, `opacity`, `blur`, `displace`, `distortionScale`, `backgroundOpacity`, `saturation`, `mixBlendMode`.

**`Dither.jsx`** — Fondo animado. NO tocar `zIndex` ni `position`. Va envuelto en un div fixed.

---

## 🧠 Estado global (Zustand)

`useVaultStore.js` maneja:
- `user` — sesión Supabase Auth
- `isLocked` / `isLoading` / `isNewUser`
- `credentials[]` — lista de credenciales del usuario
- `searchQuery`, `selectedCategory`
- `showAddModal`, `showEditModal`, `editingEntry`
- `masterPassword` — en memoria (NUNCA persistido)
- `fetchCredentials()`, `addCredential()`, `updateCredential()`, `deleteCredential()`
- `signIn()`, `signUp()`, `signOut()`, `lockVault()`, `unlockVault()`
- `initAuth()` — llama al arrancar App.jsx

---

## 🔐 Modelo de seguridad

- **Zero-knowledge**: Contraseña maestra NUNCA se envía al servidor. Solo vive en `useVaultStore` en memoria.
- **Cifrado**: AES-256-GCM con IV único por credencial. Clave derivada vía PBKDF2 (100k iteraciones).
- **Supabase RLS**: Cada usuario solo ve sus propias filas. `user_id` en cada tabla.
- **Auto-lock**: 5 min de inactividad o al minimizar (desde `electron/main.js`).
- **Portapapeles**: Auto-limpieza a los 30 segundos (IPC `clipboard:write`).

---

## 🎮 Flujo de pantallas (App.jsx)

```
isLoading  → LoadingScreen (spinner)
!user      → AuthScreen    (login/registro, fondo Dither visible)
isLocked   → LockScreen    (master password, fondo Dither visible)
dashboard  → Dashboard     (sidebar flotante + search + FAB + lista cards)
```

Todas las pantallas están dentro de `AnimatePresence mode="wait"` con fade transitions.

---

## 🧩 Componentes principales — cómo editar

### Dashboard.jsx
- **Sidebar**: Drawer flotante fijo (`position: fixed, left: 12, top: 12, bottom: 12`). Se abre/cierra con estado `sidebarOpen`. Tiene overlay oscuro.
- **Search bar**: Flotante centrada en top bar. Fondo translúcido con blur.
- **FAB**: Botón "+" fijo bottom-right envuelto en `<LiquidGlass>`. Llama `setShowAddModal(true)`.
- **Lista**: `CredentialCard[]` mapeados de `getFilteredCredentials()`.

### CredentialCard.jsx
- Glassmorphism card con hover dinámico (fondo más claro + sombra + glow radial).
- **ServiceIcon**: Detecta keywords del título (google, github, facebook, etc.) y pone ícono + color.
- **Category badge**: Pill redondeado con nombre de categoría y color propio.
- **Password row**: Fondo oscuro `rgba(0,0,0,0.35)`, monospace cuando se muestra, dots cuando está oculto.
- **Actions**: Star, Edit, Delete, ExternalLink (si hay URL).

### AddCredentialModal.jsx
- Modal glassmorphism con backdrop `blur(12px)`.
- **Fields**: Servicio, Usuario, Contraseña (con generador + toggle visibilidad + strength bar), URL.
- **Categorías**: Pills redondeados, wrap flex. Cada una tiene color propio.
- **Notas**: Textarea.
- **Submit**: Botón gradiente verde con ícono Sparkles/ShieldCheck.
- Footer indica la categoría seleccionada.

### AuthScreen.jsx / LockScreen.jsx
- Fondo transparente (el Dither se ve detrás).
- Cards centradas con `backdrop-filter: blur(32px)`.
- Usan `glass-input` class para inputs sobre fondo animado.

---

## 🛠️ Comandos útiles

```bash
# Dev (Vite + Express + Electron simultáneos)
npm run dev

# Solo frontend
npm run dev:vite

# Solo Electron (necesita Vite corriendo)
npm run dev:electron

# Build producción
npm run build

# Build instalador Electron
npm run build:electron
```

---

## ⚠️ Reglas de oro para editar

1. **NO uses librerías de UI pesadas** (Material, Ant, Bootstrap). Todo es custom CSS-in-JS.
2. **Mantén el dark mode**. No hay light mode. Usa las CSS variables siempre.
3. **Glassmorphism**: Si creas un panel nuevo, usa `backdrop-filter: blur(16px)` + fondo `rgba(16,16,20,0.6)` + borde `rgba(255,255,255,0.06)`.
4. **Framer Motion**: Usa `motion.div` para animaciones. Easing preferido: `[0.22, 1, 0.36, 1]`.
5. **Inputs**: Nunca uses `className="vault-input"` en nuevos componentes. Crea inputs con estilo inline como en AddCredentialModal.
6. **Iconos**: Siempre `lucide-react`. Nunca emojis ni SVG hardcodeados (excepto Lock custom en CredentialCard).
7. **Colores de categoría**:
   - general: #a1a1aa, redes_sociales: #60a5fa, banco: #4ade80, trabajo: #f472b6, email: #fbbf24, juegos: #a78bfa, otro: #94a3b8
8. **Supabase**: No toques RLS policies sin saber. El store usa `supabase.js`.
9. **Cifrado**: No modifiques `crypto.js` a menos que sepas criptografía. Es Web Crypto API.
10. **Fondo**: Siempre `<Dither>` en App.jsx. No vuelvas a ColorBends ni ThreeBackground.

---

## 📦 Dependencias clave

```json
"react": "^18.2.0"
"framer-motion": "^11.0.3"
"lucide-react": "^0.309.0"
"ogl": "^1.0.11"
"zustand": "^4.4.7"
"react-hot-toast": "^2.4.1"
"@supabase/supabase-js": "^2.39.3"
"electron": "^40.8.0"
```

---

## 📝 Últimos cambios importantes (contexto reciente)

- **Fondo**: Reemplazado ThreeBackground → ColorBends → FaultyTerminal → **Dither** (shader WebGL con ondas FBM + Bayer dithering).
- **FAB**: Botón "Nueva" ahora usa `<LiquidGlass>` con efecto gota de agua cromática.
- **Sidebar**: De fijo a drawer flotante deslizable con overlay.
- **Search**: De toolbar a barra flotante centrada.
- **Logo**: `lock-pass.png` reemplazó Shield hardcodeado en TitleBar, AuthScreen, Dashboard.
- **CredentialCard**: Rediseño completo con glassmorphism, hover glow que sigue mouse, category pills.
- **AddCredentialModal**: Rediseño premium con inputs animados, pills de categoría, glassmorphism.
- **CSS**: Eliminadas reglas `.credential-card` de globals.css (todo inline ahora).

---

## 🎯 Estilo de código del usuario

- Prefiere **CSS-in-JS inline** (`style={{...}}`) sobre Tailwind classes en componentes nuevos.
- Le gusta **glassmorphism**, **glow effects**, **micro-animations**.
- Nombra funciones en español (`handleSubmit`, `handleClose` sí, pero labels en español).
- Usa `var(--*)` para colores del tema.
- No le gustan los bordes blancos brillantes en glass effects (ya los quitamos).

---

## 🔗 Archivos relacionados del usuario

- Portfolio Vue (`-do-ol-o/`) — de ahí saca componentes como `liquidglass.vue`, `GlassSurface.vue`, `Dither.vue`, `FaultyTerminal.vue` que adapta a React.
