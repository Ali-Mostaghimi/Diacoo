import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useAppStore } from '../store/useAppStore'
import { AddSheet } from './AddSheet'
import { Icon } from './Icon'
import { OutboxBanner } from './OutboxBanner'
import type { IconName } from './Icon'
import { Toast } from './Toast'

const tabRoutes = ['/dashboard', '/history', '/insights', '/profile']

export function AppShell() {
  const { pathname } = useLocation()
  const { m } = useI18n()
  const user = useAppStore((state) => state.user)
  const [adding, setAdding] = useState(false)
  const isTab = tabRoutes.includes(pathname)
  const showNav = isTab || pathname.startsWith('/log/')

  const navItems: Array<{ label: string; to: string; icon: IconName }> = [
    { label: m.nav.today, to: '/dashboard', icon: 'home' },
    { label: m.nav.history, to: '/history', icon: 'history' },
    { label: m.nav.insights, to: '/insights', icon: 'chart' },
    { label: m.nav.profile, to: '/profile', icon: 'user' },
  ]

  return (
    <div className="app-frame">
      <main className={`screen-shell${showNav ? '' : ' focused-flow'}`}>
        {isTab ? (
          <header className="app-header">
            <div className="brand-lockup">
              <span className="brand-mark"><span /></span>
              <strong>{m.app.name}</strong>
            </div>
            {pathname !== '/profile' ? (
              <Link className="avatar" to="/profile" aria-label={m.nav.profile}>
                {(user?.first_name || user?.username || '?').slice(0, 1).toUpperCase()}
              </Link>
            ) : null}
          </header>
        ) : null}
        <OutboxBanner visible={isTab} />
        <Outlet />
      </main>

      {showNav ? (
        <nav className="nav-bar" aria-label={m.nav.main}>
          <div className="nav-inner">
            {navItems.slice(0, 2).map((item) => <NavItem key={item.to} {...item} />)}
            <button className="nav-add" type="button" aria-label={m.nav.add} onClick={() => setAdding(true)}>
              <Icon name="plus" size={26} />
            </button>
            {navItems.slice(2).map((item) => <NavItem key={item.to} {...item} />)}
          </div>
        </nav>
      ) : null}

      {adding ? <AddSheet onClose={() => setAdding(false)} /> : null}
      <Toast />
    </div>
  )
}

function NavItem({ label, to, icon }: { label: string; to: string; icon: IconName }) {
  return (
    <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to={to}>
      <Icon name={icon} size={21} />
      <span>{label}</span>
    </NavLink>
  )
}
