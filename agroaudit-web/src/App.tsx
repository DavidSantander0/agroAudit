import { useMemo, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { MonitorPage } from './pages/MonitorPage'
import { BillingPage } from './pages/BillingPage'
import { ConfigPage } from './pages/ConfigPage'
import { useVentasRealtime } from './hooks/useVentasRealtime'
import type { TabNavegacion } from './types/agroaudit'

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}

function AppShell() {
  const { user, role, loading, roleError } = useAuth()
  const [activeTab, setActiveTab] = useState<TabNavegacion>('monitor')

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 shadow-lg shadow-black/20">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-transparent" />
          <p className="text-sm font-medium text-slate-200">Cargando AgroAudit…</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginPage />
  }

  if (roleError || role === null) {
    return <LoginPage errorMessage={roleError ?? undefined} />
  }

  return <AuthenticatedPanel activeTab={role !== 'admin' && activeTab === 'configuracion' ? 'monitor' : activeTab} onTabChange={setActiveTab} userEmail={user.email ?? ''} role={role} />
}

function AuthenticatedPanel({ activeTab, onTabChange, userEmail, role }: { activeTab: TabNavegacion; onTabChange: (tab: TabNavegacion) => void; userEmail: string; role: NonNullable<ReturnType<typeof useAuth>['role']> }) {
  const ventasRealtime = useVentasRealtime()
  const content = useMemo(() => {
    switch (activeTab) {
      case 'facturacion':
        return <BillingPage {...ventasRealtime} />
      case 'configuracion':
        if (role !== 'admin') return <MonitorPage {...ventasRealtime} />
        return <ConfigPage />
      default:
        return <MonitorPage {...ventasRealtime} />
    }
  }, [activeTab, role, ventasRealtime])

  return <Layout activeTab={activeTab} onTabChange={onTabChange} userEmail={userEmail} role={role}>{content}</Layout>
}

export default App
