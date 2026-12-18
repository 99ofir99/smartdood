import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useEnsureDeviceSelection } from '../../hooks/useEnsureDeviceSelection.ts'
import { useSilentDeviceStatusSync } from '../../hooks/useSilentDeviceStatusSync.ts'
import { APP_NAV_ITEMS, titleForPath } from '../../lib/navRoutes.ts'
import { useAuthStore } from '../../store/authStore.ts'
import { AppShellView } from './AppShellView.tsx'

type AppShellProps = {
  children: ReactNode
  title?: string
}

export function AppShell({ children, title }: AppShellProps) {
  const { pathname } = useLocation()
  useEnsureDeviceSelection()
  useSilentDeviceStatusSync()
  const session = useAuthStore((s) => s.session)
  const disconnectHouse = useAuthStore((s) => s.disconnectHouse)

  const userLabel =
    session?.user.name ??
    session?.user.mobile ??
    session?.user.email ??
    undefined

  return (
    <AppShellView
      title={title ?? titleForPath(pathname)}
      userLabel={userLabel}
      onLogout={() => void disconnectHouse()}
      logoutLabel="החלף חשבון"
      navItems={APP_NAV_ITEMS}
    >
      {children}
    </AppShellView>
  )
}
