import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Button } from '../components/Button'
import { ThemeToggle } from '../components/ThemeToggle'
import {
  IconChart,
  IconChevronDown,
  IconDashboard,
  IconLogo,
  IconReceipt,
} from '../components/icons/Icons'
import { AssistantFab } from '../features/assistant/AssistantFab'
import { AssistantProvider } from '../features/assistant/AssistantContext'
import { AssistantSlideOver } from '../features/assistant/AssistantSlideOver'
import styles from './AppLayout.module.css'

const navItems = [
  { to: '/', label: 'Dashboard', end: true, Icon: IconDashboard },
  { to: '/expenses', label: 'Expenses', end: false, Icon: IconReceipt },
  { to: '/analytics', label: 'Analytics', end: false, Icon: IconChart },
] as const

function initials(name: string | undefined, email: string | undefined) {
  const src = name?.trim() || email || '?'
  const parts = src.split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return src.slice(0, 2).toUpperCase()
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`${styles.brand} ${compact ? styles.brandCompact : ''}`}>
      <span className={styles.logo} aria-hidden>
        <IconLogo size={18} />
      </span>
      {!compact && <span>Expense Assistant</span>}
    </div>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div className={styles.userMenu} ref={ref}>
      <button
        type="button"
        className={styles.userBtn}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className={styles.avatar} aria-hidden>
          {initials(user?.name, user?.email)}
        </span>
        <span className={styles.userLabel}>{user?.name ?? user?.email}</span>
        <IconChevronDown size={16} />
      </button>
      {open && (
        <div className={styles.userDrop} role="menu">
          <div className={styles.userDropMeta}>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="small"
            className={styles.logoutBtn}
            onClick={() => void logout()}
          >
            Log out
          </Button>
        </div>
      )}
    </div>
  )
}

function AppLayoutShell() {
  const location = useLocation()
  const { logout } = useAuth()
  const isAssistant = location.pathname.startsWith('/assistant')
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`

  return (
    <div className={styles.app}>
      <nav className={styles.side} aria-label="Main">
        <Brand />
        <div className={styles.navGroup}>
          {navItems.map(({ to, label, end, Icon }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </div>
        <div className={styles.sideFooter}>
          <ThemeToggle />
          <UserMenu />
        </div>
      </nav>

      <div className={styles.mobileTop}>
        <Brand compact />
        <div className={styles.topActions}>
          <ThemeToggle />
          <Button type="button" variant="ghost" size="small" onClick={() => void logout()}>
            Log out
          </Button>
        </div>
      </div>

      <main className={`${styles.main} ${isAssistant ? styles.mainFlush : ''} page-enter`}>
        <Outlet />
      </main>

      <nav className={styles.bottomNav} aria-label="Mobile">
        {navItems.map(({ to, label, end, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive ? styles.bottomActive : '')}
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <AssistantFab />
      <AssistantSlideOver />
    </div>
  )
}

export function AppLayout() {
  return (
    <AssistantProvider>
      <AppLayoutShell />
    </AssistantProvider>
  )
}