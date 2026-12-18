import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { APP_NAV_ITEMS, navIndexForPath } from '../lib/navRoutes.ts'
import { setPendingSwipeEnter } from '../lib/swipeTransition.ts'

const MIN_DX = 48
const COMMIT_RATIO = 0.18
const VELOCITY_COMMIT = 0.35 // px/ms
const RUBBER = 0.9
/** Horizontal drag past this cancels the synthetic click on buttons/rows. */
const CLICK_SUPPRESS_DX = 12

export type SwipeDirection = 'next' | 'prev' | null

/**
 * Only block swipe on controls that need their own horizontal gestures
 * (text caret, native select, sliders). Buttons/links/tabs/rows must still
 * allow page swipe — history records are full-width <button>s.
 */
function isSwipeBlockedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(target.closest('input, textarea, select, [role="slider"]'))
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
  const suppressClickRef = useRef(false)
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname

  useEffect(() => {
    lockedRef.current = false
    startRef.current = null
    axisRef.current = 'undecided'
    dxRef.current = 0
    suppressClickRef.current = false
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
      suppressClickRef.current = true
      // Drop finger-follow transform before route change so the pane
      // enter animation isn't fighting a hard snap from drag offset.
      dxRef.current = 0
      setDrag(IDLE)
      setPendingSwipeEnter(dir)
      navigate(APP_NAV_ITEMS[nextIndex].to)
    }

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || lockedRef.current) return
      if (isSwipeBlockedTarget(e.target)) {
        startRef.current = null
        return
      }
      const t = e.touches[0]
      startRef.current = { x: t.clientX, y: t.clientY, t: performance.now() }
      axisRef.current = 'undecided'
      dxRef.current = 0
      suppressClickRef.current = false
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

      if (Math.abs(rawDx) >= CLICK_SUPPRESS_DX) {
        suppressClickRef.current = true
      }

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
      const wasHorizontal = axisRef.current === 'h'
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
        wasHorizontal &&
        (Math.abs(dx) >= Math.max(MIN_DX, w * COMMIT_RATIO) ||
          velocity >= VELOCITY_COMMIT)

      if (!shouldCommit) {
        setDrag(IDLE)
        dxRef.current = 0
        // Keep suppress briefly so a horizontal drag doesn't expand a history row
        if (wasHorizontal && Math.abs(dx) >= CLICK_SUPPRESS_DX) {
          suppressClickRef.current = true
          window.setTimeout(() => {
            suppressClickRef.current = false
          }, 80)
        } else {
          suppressClickRef.current = false
        }
        return
      }

      const index = navIndexForPath(pathnameRef.current)
      if (index < 0) {
        setDrag(IDLE)
        suppressClickRef.current = false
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
      suppressClickRef.current = false
    }

    const onClickCapture = (e: MouseEvent) => {
      if (!suppressClickRef.current) return
      e.preventDefault()
      e.stopPropagation()
      suppressClickRef.current = false
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    document.addEventListener('touchcancel', onEnd, { passive: true })
    document.addEventListener('click', onClickCapture, true)

    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
      document.removeEventListener('click', onClickCapture, true)
    }
  }, [enabled, navigate])

  return drag
}
