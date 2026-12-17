import type { ReactNode } from 'react'
import { usePageSwipe } from '../../hooks/usePageSwipe.ts'
import { APP_NAV_ITEMS } from '../../lib/navRoutes.ts'
import { useAuthStore } from '../../store/authStore.ts'
import { AppShellView } from './AppShellView.tsx'

type AppShellProps = {
  children: ReactNode
  title?: string
}

export function AppShell({ children, title }: AppShellProps) {
  const swipe = usePageSwipe(true)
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
      navItems={APP_NAV_ITEMS}
      swipe={swipe}
    >
      {children}
    </AppShellView>
  )
}
