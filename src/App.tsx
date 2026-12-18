import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell.tsx'
import { PersistentTabs } from './components/layout/PersistentTabs.tsx'
import { navItemForPath } from './lib/navRoutes.ts'
import { useAuthStore } from './store/authStore.ts'
import { useSessionBootstrap } from './hooks/useSessionBootstrap.ts'
import { LoginPage } from './pages/LoginPage.tsx'

function BootGate({ children }: { children: ReactNode }) {
  const ready = useAuthStore((s) => s.ready)
  if (!ready) {
    return (
      <div className="boot-gate" aria-busy="true">
        טוען…
      </div>
    )
  }
  return children
}

function ProtectedApp() {
  const session = useAuthStore((s) => s.session)
  const { pathname } = useLocation()

  if (!session) {
    return <Navigate to="/connect" replace />
  }

  if (!navItemForPath(pathname)) {
    return <Navigate to="/" replace />
  }

  return (
    <AppShell>
      <PersistentTabs />
    </AppShell>
  )
}

function ConnectOnly() {
  const session = useAuthStore((s) => s.session)

  if (session) {
    return <Navigate to="/" replace />
  }

  return <LoginPage />
}

export default function App() {
  useSessionBootstrap()

  return (
    <BootGate>
      <Routes>
        <Route path="/connect" element={<ConnectOnly />} />
        <Route path="/login" element={<Navigate to="/connect" replace />} />
        {/* All app tabs stay mounted under PersistentTabs — catch any tab path. */}
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
    </BootGate>
  )
}
