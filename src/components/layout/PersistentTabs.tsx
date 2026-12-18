import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { CostPage } from '../../pages/CostPage.tsx'
import { HistoryPage } from '../../pages/HistoryPage.tsx'
import { HomePage } from '../../pages/HomePage.tsx'
import { SchedulesPage } from '../../pages/SchedulesPage.tsx'
import { StatisticsPage } from '../../pages/StatisticsPage.tsx'
import {
  APP_NAV_ITEMS,
  navIndexForPath,
  navItemForPath,
} from '../../lib/navRoutes.ts'
import { takePendingSwipeEnter } from '../../lib/swipeTransition.ts'
import styles from './PersistentTabs.module.css'

const PAGE_BY_TO: Record<string, () => ReactNode> = {
  '/': () => <HomePage />,
  '/schedules': () => <SchedulesPage />,
  '/history': () => <HistoryPage />,
  '/stats': () => <StatisticsPage />,
  '/cost': () => <CostPage />,
}

/**
 * Keep visited tabs mounted so swipe-back shows the same UI instantly
 * instead of remounting and re-fetching.
 */
export function PersistentTabs() {
  const { pathname } = useLocation()
  const active = navItemForPath(pathname)?.to ?? '/'
  const activeIndex = navIndexForPath(pathname)
  const [mounted, setMounted] = useState<Set<string>>(() => new Set([active]))
  const [enterDir, setEnterDir] = useState<'next' | 'prev' | null>(null)
  const prevIndexRef = useRef(activeIndex)
  const scrollByTab = useRef<Record<string, number>>({})
  const prevActiveRef = useRef(active)

  useLayoutEffect(() => {
    const prev = prevActiveRef.current
    if (prev === active) return

    scrollByTab.current[prev] = window.scrollY
    prevActiveRef.current = active
    const restoreY = scrollByTab.current[active] ?? 0
    window.scrollTo(0, restoreY)
  }, [active])

  useEffect(() => {
    setMounted((prev) => {
      if (prev.has(active)) return prev
      const next = new Set(prev)
      next.add(active)
      return next
    })

    const swipeDir = takePendingSwipeEnter()
    const prevIndex = prevIndexRef.current
    prevIndexRef.current = activeIndex

    if (swipeDir) {
      setEnterDir(swipeDir)
      return
    }
    if (prevIndex < 0 || activeIndex < 0 || prevIndex === activeIndex) {
      setEnterDir(null)
      return
    }
    // RTL strip: higher index = farther left = "next"
    setEnterDir(activeIndex > prevIndex ? 'next' : 'prev')
  }, [active, activeIndex])

  useEffect(() => {
    if (!enterDir) return
    const id = window.setTimeout(() => setEnterDir(null), 300)
    return () => window.clearTimeout(id)
  }, [enterDir, active])

  return (
    <div className={styles.stack}>
      {APP_NAV_ITEMS.map((item) => {
        if (!mounted.has(item.to)) return null
        const isActive = item.to === active
        return (
          <div
            key={item.to}
            className={[
              styles.pane,
              isActive ? styles.paneActive : styles.paneHidden,
              isActive && enterDir === 'next' ? styles.enterFromNext : '',
              isActive && enterDir === 'prev' ? styles.enterFromPrev : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-hidden={!isActive}
          >
            {PAGE_BY_TO[item.to]?.()}
          </div>
        )
      })}
    </div>
  )
}
