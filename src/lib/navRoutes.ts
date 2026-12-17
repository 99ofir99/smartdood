export type AppNavItem = {
  to: string
  label: string
  end?: boolean
}

/** Main app tabs — order used for bottom nav + swipe. */
export const APP_NAV_ITEMS: AppNavItem[] = [
  { to: '/', label: 'בית', end: true },
  { to: '/schedules', label: 'תזמונים' },
  { to: '/history', label: 'היסטוריה' },
  { to: '/stats', label: 'סטטיסטיקה' },
  { to: '/cost', label: 'עלות' },
]

export function navIndexForPath(pathname: string): number {
  const exact = APP_NAV_ITEMS.findIndex(
    (item) => item.end && pathname === item.to,
  )
  if (exact >= 0) return exact
  return APP_NAV_ITEMS.findIndex(
    (item) => !item.end && pathname.startsWith(item.to),
  )
}
