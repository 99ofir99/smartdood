import type { ReactNode } from 'react'

export type NavItem = {
  to: string
  label: string
  end?: boolean
}

/** Live finger-follow / settle paint for tab panes. */
export type PageSwipePaint = {
  dx: number
  dragging: boolean
  settling: boolean
  /** Kill CSS transform transitions for one frame on route handoff. */
  snap: boolean
  /** Tab index under the finger when the gesture began. */
  fromIndex: number
  /** Adjacent tab revealed during the gesture, if any. */
  peekIndex: number | null
}

export type AppShellViewProps = {
  children: ReactNode
  title?: string
  userLabel?: string
  onLogout?: () => void
  logoutLabel?: string
  navItems: NavItem[]
}
