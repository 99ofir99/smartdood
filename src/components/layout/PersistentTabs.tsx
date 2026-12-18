import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { CostPage } from '../../pages/CostPage.tsx'
import { HistoryPage } from '../../pages/HistoryPage.tsx'
import { HomePage } from '../../pages/HomePage.tsx'
import { SchedulesPage } from '../../pages/SchedulesPage.tsx'
import { StatisticsPage } from '../../pages/StatisticsPage.tsx'
import { usePageSwipe } from '../../hooks/usePageSwipe.ts'
import {
  APP_NAV_ITEMS,
  navIndexForPath,
  navItemForPath,
} from '../../lib/navRoutes.ts'
import { tabSwipeTravel } from '../../lib/tabSwipe.ts'
import styles from './PersistentTabs.module.css'

const PAGE_BY_TO: Record<string, () => ReactNode> = {
  '/': () => <HomePage />,
  '/schedules': () => <SchedulesPage />,
  '/history': () => <HistoryPage />,
  '/stats': () => <StatisticsPage />,
  '/cost': () => <CostPage />,
}

/**
 * Keep visited (+ neighbor) tabs mounted and slide them together under the
 * finger so a mid-swipe shows half of each page.
 *
 * Each pane scrolls itself — window scroll is not shared, so Home's offset
 * cannot land you on the bottom of Schedules.
 */
export function PersistentTabs() {
  const { pathname } = useLocation()
  const active = navItemForPath(pathname)?.to ?? '/'
  const activeIndex = navIndexForPath(pathname)
  const viewportRef = useRef<HTMLDivElement>(null)
  const paneRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const [viewportWidth, setViewportWidth] = useState(
    () => Math.max(window.innerWidth, 320),
  )
  const swipe = usePageSwipe(true, () => {
    const w = viewportRef.current?.getBoundingClientRect().width
    return w && w > 0 ? w : viewportWidth
  })
  const [mounted, setMounted] = useState<Set<string>>(() => {
    const initial = new Set<string>([active])
    if (activeIndex > 0) initial.add(APP_NAV_ITEMS[activeIndex - 1]!.to)
    if (activeIndex >= 0 && activeIndex < APP_NAV_ITEMS.length - 1) {
      initial.add(APP_NAV_ITEMS[activeIndex + 1]!.to)
    }
    return initial
  })
  const [enterDir, setEnterDir] = useState<'next' | 'prev' | null>(null)
  const [atTopByPath, setAtTopByPath] = useState<Record<string, boolean>>({})
  const prevIndexRef = useRef(activeIndex)
  const skipEnterRef = useRef(false)
  const scrollByTab = useRef<Record<string, number>>({})
  const prevActiveRef = useRef(active)

  useLayoutEffect(() => {
    const node = viewportRef.current
    if (!node) return
    const measure = () => {
      const w = node.getBoundingClientRect().width
      if (w > 0) setViewportWidth(w)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (window.scrollY !== 0) window.scrollTo(0, 0)
  }, [active])

  useLayoutEffect(() => {
    const prev = prevActiveRef.current
    if (prev !== active) {
      const prevPane = paneRefs.current[prev]
      if (prevPane) scrollByTab.current[prev] = prevPane.scrollTop
      prevActiveRef.current = active
    }

    const pane = paneRefs.current[active]
    if (pane) {
      pane.scrollTop = scrollByTab.current[active] ?? 0
      setAtTopByPath((prev) => ({
        ...prev,
        [active]: pane.scrollTop <= 0,
      }))
    }
  }, [active])

  // When a peek pane first appears, pin it to its own saved top (usually 0).
  useLayoutEffect(() => {
    if (swipe.peekIndex == null) return
    const path = APP_NAV_ITEMS[swipe.peekIndex]?.to
    if (!path) return
    const pane = paneRefs.current[path]
    if (!pane) return
    pane.scrollTop = scrollByTab.current[path] ?? 0
    setAtTopByPath((prev) => ({ ...prev, [path]: pane.scrollTop <= 0 }))
  }, [swipe.peekIndex])

  // Pull-to-refresh only when the active pane is scrolled to the top.
  useEffect(() => {
    const pane = paneRefs.current[active]
    if (!pane) return

    const syncTop = () => {
      const atTop = pane.scrollTop <= 0
      setAtTopByPath((prev) =>
        prev[active] === atTop ? prev : { ...prev, [active]: atTop },
      )
    }

    syncTop()
    pane.addEventListener('scroll', syncTop, { passive: true })
    return () => pane.removeEventListener('scroll', syncTop)
  }, [active, mounted])

  useEffect(() => {
    setMounted((prev) => {
      const next = new Set(prev)
      next.add(active)
      if (activeIndex > 0) next.add(APP_NAV_ITEMS[activeIndex - 1]!.to)
      if (activeIndex >= 0 && activeIndex < APP_NAV_ITEMS.length - 1) {
        next.add(APP_NAV_ITEMS[activeIndex + 1]!.to)
      }
      if (swipe.peekIndex != null) {
        const peek = APP_NAV_ITEMS[swipe.peekIndex]
        if (peek) next.add(peek.to)
      }
      if (
        next.size === prev.size &&
        [...next].every((k) => prev.has(k))
      ) {
        return prev
      }
      return next
    })
  }, [active, activeIndex, swipe.peekIndex])

  useLayoutEffect(() => {
    if (swipe.settling || swipe.snap || swipe.dragging) {
      skipEnterRef.current = true
    }
  }, [swipe.settling, swipe.snap, swipe.dragging, active])

  useEffect(() => {
    const prevIndex = prevIndexRef.current
    prevIndexRef.current = activeIndex
    if (prevIndex < 0 || activeIndex < 0 || prevIndex === activeIndex) {
      setEnterDir(null)
      return
    }
    if (
      skipEnterRef.current ||
      swipe.settling ||
      swipe.dragging ||
      swipe.snap
    ) {
      skipEnterRef.current = false
      setEnterDir(null)
      return
    }
    setEnterDir(activeIndex > prevIndex ? 'next' : 'prev')
  }, [active, activeIndex, swipe.dragging, swipe.settling, swipe.snap])

  useEffect(() => {
    if (!enterDir) return
    const id = window.setTimeout(() => setEnterDir(null), 300)
    return () => window.clearTimeout(id)
  }, [enterDir, active])

  const gesturing = swipe.dragging || swipe.settling
  const paintFrom = gesturing ? swipe.fromIndex : activeIndex
  const paintPeek = gesturing ? swipe.peekIndex : null
  const dx = gesturing ? swipe.dx : 0
  const travel = tabSwipeTravel(viewportWidth)

  return (
    <div
      ref={viewportRef}
      className={[
        styles.viewport,
        swipe.dragging ? styles.viewportDragging : '',
        swipe.settling && !swipe.snap ? styles.viewportSettling : '',
        swipe.snap ? styles.viewportSnap : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {APP_NAV_ITEMS.map((item, index) => {
        if (!mounted.has(item.to)) return null

        const isRouteActive = item.to === active
        const isPaintFrom = index === paintFrom
        const isPaintPeek = paintPeek != null && index === paintPeek
        const isVisible = isRouteActive || isPaintFrom || isPaintPeek

        let transform: string | undefined
        if (gesturing && isPaintFrom) {
          transform = `translate3d(${dx}px, 0, 0)`
        } else if (gesturing && isPaintPeek && paintPeek != null) {
          const parked = paintPeek > paintFrom ? dx - travel : dx + travel
          transform = `translate3d(${parked}px, 0, 0)`
        }

        const style: CSSProperties | undefined = transform
          ? { transform }
          : undefined

        return (
          <div
            key={item.to}
            ref={(node) => {
              paneRefs.current[item.to] = node
            }}
            className={[
              styles.pane,
              isVisible ? styles.paneVisible : styles.paneHidden,
              isRouteActive || (gesturing && isPaintFrom)
                ? styles.paneActive
                : '',
              gesturing && isPaintPeek ? styles.paneLayered : '',
              (atTopByPath[item.to] ?? true) ? styles.paneAtTop : '',
              !gesturing && isRouteActive && enterDir === 'next'
                ? styles.enterFromNext
                : '',
              !gesturing && isRouteActive && enterDir === 'prev'
                ? styles.enterFromPrev
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={style}
            aria-hidden={!isRouteActive}
          >
            {PAGE_BY_TO[item.to]?.()}
          </div>
        )
      })}
    </div>
  )
}
