import type { ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuthStore } from './store/authStore.ts'
import { useSessionBootstrap } from './hooks/useSessionBootstrap.ts'
import { LoginPage } from './pages/LoginPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { SchedulesPage } from './pages/SchedulesPage.tsx'
import { HistoryPage } from './pages/HistoryPage.tsx'
import { StatisticsPage } from './pages/StatisticsPage.tsx'
import { CostPage } from './pages/CostPage.tsx'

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

function ProtectedLayout() {
  const session = useAuthStore((s) => s.session)

  if (!session) {
    return <Navigate to="/connect" replace />
  }

  return <Outlet />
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
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/schedules" element={<SchedulesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/stats" element={<StatisticsPage />} />
          <Route path="/cost" element={<CostPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BootGate>
  )
}
