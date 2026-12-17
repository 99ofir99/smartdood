import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { APP_NAV_ITEMS, navIndexForPath } from '../lib/navRoutes.ts'
import { setPendingSwipeEnter } from '../lib/swipeTransition.ts'

const MIN_DX = 48
const COMMIT_RATIO = 0.18
const VELOCITY_COMMIT = 0.35 // px/ms
const RUBBER = 0.9

export type SwipeDirection = 'next' | 'prev' | null

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      'input, textarea, select, button, a, [role="slider"], [role="switch"], [role="tab"], [role="tablist"]',
    ),
  )
}

type DragState = {
  dx: number
  dragging: boolean
}

const IDLE: DragState = { dx: 0, dragging: false }

/**
 * RTL tab strip: בית is on the right, עלות on the left.
 * Swipe right → next tab (toward the left visually).
 * Swipe left → previous tab (toward the right visually).
 */
export function usePageSwipe(enabled = true) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [drag, setDrag] = useState<DragState>(IDLE)

  const startRef = useRef<{ x: number; y: number; t: number } | null>(null)
  const axisRef = useRef<'undecided' | 'h' | 'v'>('undecided')
  const dxRef = useRef(0)
  const lockedRef = useRef(false)
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname

  useEffect(() => {
    lockedRef.current = false
    startRef.current = null
    axisRef.current = 'undecided'
    dxRef.current = 0
    setDrag(IDLE)
  }, [pathname])

  useEffect(() => {
    if (!enabled) return

    const width = () => Math.max(window.innerWidth, 320)

    const commit = (dir: 'next' | 'prev') => {
      const index = navIndexForPath(pathnameRef.current)
      if (index < 0) return
      const nextIndex = dir === 'next' ? index + 1 : index - 1
      if (nextIndex < 0 || nextIndex >= APP_NAV_ITEMS.length) {
        setDrag(IDLE)
        dxRef.current = 0
        return
      }

      lockedRef.current = true
      setPendingSwipeEnter(dir)
      navigate(APP_NAV_ITEMS[nextIndex].to)
    }

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || lockedRef.current) return
      if (isInteractiveTarget(e.target)) {
        startRef.current = null
        return
      }
      const t = e.touches[0]
      startRef.current = { x: t.clientX, y: t.clientY, t: performance.now() }
      axisRef.current = 'undecided'
      dxRef.current = 0
      setDrag({ dx: 0, dragging: true })
    }

    const onMove = (e: TouchEvent) => {
      if (!startRef.current || e.touches.length !== 1 || lockedRef.current) return
      const t = e.touches[0]
      const rawDx = t.clientX - startRef.current.x
      const dy = t.clientY - startRef.current.y

      if (axisRef.current === 'undecided') {
        if (Math.abs(rawDx) < 8 && Math.abs(dy) < 8) return
        axisRef.current = Math.abs(rawDx) > Math.abs(dy) * 1.1 ? 'h' : 'v'
        if (axisRef.current === 'v') {
          startRef.current = null
          setDrag(IDLE)
          return
        }
      }
      if (axisRef.current !== 'h') return

      const index = navIndexForPath(pathnameRef.current)
      if (index < 0) return

      // Edge resistance: RTL — swipe right is "next", swipe left is "prev"
      let dx = rawDx * RUBBER
      if (rawDx > 0 && index >= APP_NAV_ITEMS.length - 1) dx = rawDx * 0.2
      if (rawDx < 0 && index <= 0) dx = rawDx * 0.2

      dxRef.current = dx
      setDrag({ dx, dragging: true })
    }

    const onEnd = () => {
      if (lockedRef.current) return
      const start = startRef.current
      startRef.current = null
      axisRef.current = 'undecided'

      if (!start) {
        setDrag(IDLE)
        return
      }

      const dx = dxRef.current
      const dt = Math.max(performance.now() - start.t, 1)
      const velocity = Math.abs(dx) / dt
      const w = width()
      const shouldCommit =
        Math.abs(dx) >= Math.max(MIN_DX, w * COMMIT_RATIO) ||
        velocity >= VELOCITY_COMMIT

      if (!shouldCommit) {
        setDrag(IDLE)
        dxRef.current = 0
        return
      }

      const index = navIndexForPath(pathnameRef.current)
      if (index < 0) {
        setDrag(IDLE)
        return
      }

      // RTL: finger right → next; finger left → previous
      if (dx > 0 && index < APP_NAV_ITEMS.length - 1) {
        commit('next')
        return
      }
      if (dx < 0 && index > 0) {
        commit('prev')
        return
      }

      setDrag(IDLE)
      dxRef.current = 0
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    document.addEventListener('touchcancel', onEnd, { passive: true })

    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [enabled, navigate])

  return drag
}
