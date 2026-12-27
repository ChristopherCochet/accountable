import { NavLink, Outlet } from 'react-router'
import { Icon, Logo, type IconName } from './icons'

const SECTIONS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/organizations', label: 'Organizations', icon: 'organizations' },
  { to: '/contacts', label: 'Contacts', icon: 'contacts' },
  { to: '/deals', label: 'Deals', icon: 'deals' },
  { to: '/pipeline', label: 'Pipeline', icon: 'pipeline' },
]

export function Layout() {
  return (
    <div className="grid min-h-screen grid-cols-[104px_minmax(0,1fr)]">
      <aside className="bg-white">
        <div className="sticky top-0 py-6">
          <div className="flex justify-center">
            <Logo />
          </div>
          <nav aria-label="Main" className="mt-7 grid gap-1.5 px-2">
            {SECTIONS.map((section) => (
              <NavLink
                key={section.to}
                to={section.to}
                end={section.to === '/'}
                className={({ isActive }) =>
                  `grid justify-items-center gap-1 rounded-[14px] py-2.5 text-[13px] ${
                    isActive ? 'bg-ink font-semibold text-white' : 'text-quiet hover:bg-page'
                  }`
                }
              >
                <Icon name={section.icon} />
                <span>{section.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
      <main className="min-w-0 px-8 pt-7 pb-10">
        <Outlet />
      </main>
    </div>
  )
}
