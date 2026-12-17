import type { ReactNode } from 'react'
import { useAuthStore } from '../../store/authStore.ts'
import { AppShellView } from './AppShellView.tsx'

const NAV_ITEMS = [
  { to: '/', label: 'בית', end: true },
  { to: '/schedules', label: 'תזמונים' },
]

type AppShellProps = {
  children: ReactNode
  title?: string
}

export function AppShell({ children, title }: AppShellProps) {
  const session = useAuthStore((s) => s.session)
  const disconnectHouse = useAuthStore((s) => s.disconnectHouse)

  const userLabel =
    session?.user.name ??
    session?.user.mobile ??
    session?.user.email ??
    undefined

  return (
    <AppShellView
      title={title}
      userLabel={userLabel}
      onLogout={() => void disconnectHouse()}
      logoutLabel="החלף חשבון"
      navItems={NAV_ITEMS}
    >
      {children}
    </AppShellView>
  )
}