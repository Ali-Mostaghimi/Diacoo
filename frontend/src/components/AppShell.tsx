import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Icon } from './Icon'
import type { IconName } from './Icon'

const navItems: Array<{ label: string; to: string; icon: IconName }> = [
  { label: 'امروز', to: '/dashboard', icon: 'home' },
  { label: 'قند خون', to: '/log/glucose', icon: 'glucose' },
  { label: 'غذا', to: '/log/meal', icon: 'meal' },
  { label: 'تنظیمات', to: '/onboarding', icon: 'settings' },
]

export function AppShell() {
  const { pathname } = useLocation()
  const isFocusedFlow = pathname === '/' || pathname === '/onboarding'

  return (
    <div className="app-frame">
      <main className={`screen-shell${isFocusedFlow ? ' focused-flow' : ''}`}>
        {!isFocusedFlow ? (
          <header className="app-header">
            <div className="brand-lockup">
              <span className="brand-mark"><span /></span>
              <strong>دیاکو</strong>
            </div>
            <button className="icon-button" type="button" aria-label="اعلان‌ها">
              <Icon name="bell" size={21} />
              <span className="notification-dot" />
            </button>
          </header>
        ) : null}

        <Outlet />
      </main>

      {!isFocusedFlow ? (
        <nav className="nav-bar" aria-label="ناوبری اصلی">
          <div className="nav-inner">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                to={item.to}
              >
                <Icon name={item.icon} size={21} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      ) : null}
    </div>
  )
}
