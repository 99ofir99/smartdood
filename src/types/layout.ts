import type { ReactNode } from 'react'

export type NavItem = {
  to: string
  label: string
  end?: boolean
}

export type PageSwipePaint = {
  dx: number
  dragging: boolean
}

export type AppShellViewProps = {
  children: ReactNode
  title?: string
  userLabel?: string
  onLogout?: () => void
  logoutLabel?: string
  navItems: NavItem[]
  swipe?: PageSwipePaint
}
