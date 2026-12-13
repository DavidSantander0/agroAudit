import { BarChart3, ClipboardList, LogOut, Settings2, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import type { TabNavegacion, UserRole } from '../types/agroaudit'

const tabs: Array<{ id: TabNavegacion; label: string; icon: typeof ShieldCheck }> = [
  { id: 'monitor', label: 'Monitor en vivo', icon: BarChart3 },
  { id: 'facturacion', label: 'Facturación', icon: ClipboardList },
  { id: 'configuracion', label: 'Configuración remota', icon: Settings2 },
]

export function Layout({
  activeTab,
  onTabChange,
  userEmail,
  role,
  children,
}: {
  activeTab: TabNavegacion
  onTabChange: (tab: TabNavegacion) => void
  userEmail: string
  role: UserRole
  children: ReactNode
}) {
  const { logout } = useAuth()
  const visibleTabs = role === 'dueno' ? tabs.filter((tab) => tab.id !== 'configuracion') : tabs
  const roleLabel = role === 'admin' ? 'Administrador' : 'Dueño'

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 md:flex">
      <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-950 px-5 py-6 text-white md:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              AgroAudit
            </p>
            <h1 className="text-base font-semibold text-white">Panel Administrativo</h1>
          </div>
        </div>

        <nav className="mt-10 space-y-1.5">
          {visibleTabs.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-400 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                onClick={() => onTabChange(id)}
                type="button"
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Sesión activa
            </span>
            <span className="inline-flex rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
              {roleLabel}
            </span>
          </div>
          <p className="mt-2 break-all text-xs text-slate-200">{userEmail}</p>
          <button
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
            onClick={logout}
            type="button"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-3.5 py-3 shadow-xs backdrop-blur md:hidden">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                  AgroAudit
                </p>
                <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  {roleLabel}
                </span>
              </div>
              <p className="truncate text-xs text-slate-500">{userEmail}</p>
            </div>
            <button
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              onClick={logout}
              type="button"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
          <div
            className={`grid gap-1.5 ${visibleTabs.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}
          >
            {visibleTabs.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 active:bg-slate-200'
                  }`}
                  onClick={() => onTabChange(id)}
                  type="button"
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-center leading-tight">{label}</span>
                </button>
              )
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-3.5 sm:p-5 md:p-8">{children}</main>
      </div>
    </div>
  )
}