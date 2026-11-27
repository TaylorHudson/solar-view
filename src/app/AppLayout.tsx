import { Building2, ChartNoAxesCombined, ClipboardList, Settings2, Sun } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const navigation = [
  { to: '/historico', label: 'Histórico', icon: ChartNoAxesCombined },
  { to: '/registros', label: 'Registros', icon: ClipboardList },
  { to: '/unidades', label: 'Unidades', icon: Building2 },
  { to: '/ajustes', label: 'Ajustes', icon: Settings2 },
]

export function AppLayout() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-32 pt-6">
      <header className="mb-6 flex items-center gap-3">
        <span
          className="flex size-10 items-center justify-center rounded-full bg-brand-100 text-brand-700"
          aria-hidden="true"
        >
          <Sun className="size-5" />
        </span>
        <div>
          <p className="text-xl font-semibold tracking-tight">Solar View</p>
          <p className="text-sm text-ink-soft">Energia solar por unidade</p>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-3xl gap-1 px-2 py-1">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="nav-link" aria-label={label}>
              <Icon className="size-5" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
