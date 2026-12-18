export type AppNavItem = {
  to: string
  label: string
  /** Header title when this tab is active. */
  title: string
  end?: boolean
}

/** Main app tabs — order used for bottom nav + swipe. */
export const APP_NAV_ITEMS: AppNavItem[] = [
  { to: '/', label: 'בית', title: 'שליטה בדוד', end: true },
  { to: '/schedules', label: 'תזמונים', title: 'תזמונים' },
  { to: '/history', label: 'היסטוריה', title: 'היסטוריה' },
  { to: '/stats', label: 'סטטיסטיקה', title: 'סטטיסטיקה' },
  { to: '/cost', label: 'עלות', title: 'עלות' },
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

export function navItemForPath(pathname: string): AppNavItem | null {
  const index = navIndexForPath(pathname)
  return index >= 0 ? APP_NAV_ITEMS[index] : null
}

export function titleForPath(pathname: string): string {
  return navItemForPath(pathname)?.title ?? 'SmartDood'
}
