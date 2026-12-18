import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { APP_NAV_ITEMS, navIndexForPath } from '../lib/navRoutes.ts'
import { tabSwipeTravel } from '../lib/tabSwipe.ts'
import type { PageSwipePaint } from '../types/layout.ts'

const MIN_DX = 56
const COMMIT_RATIO = 0.22
const VELOCITY_COMMIT = 0.45 // px/ms
const RUBBER = 1
const EDGE_RUBBER = 0.22
const CLICK_SUPPRESS_DX = 12
const SETTLE_MS = 160

const IDLE: PageSwipePaint = {
  dx: 0,
  dragging: false,
  settling: false,
  snap: false,
  fromIndex: 0,
  peekIndex: null,
}

function isSwipeBlockedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(target.closest('input, textarea, select, [role="slider"]'))
}

/**
 * RTL tab strip: בית right → עלות left.
 * Swipe right = next (peek from left). Swipe left = previous (peek from right).
 *
 * On commit: route (title + nav) updates immediately; panes keep sliding until
 * settle finishes, then paint snaps idle without reversing.
 */
export function usePageSwipe(
  enabled = true,
  getViewportWidth?: () => number,
): PageSwipePaint {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [paint, setPaint] = useState<PageSwipePaint>(() => ({
    ...IDLE,
    fromIndex: Math.max(0, navIndexForPath(pathname)),
  }))

  const startRef = useRef<{ x: number; y: number; t: number } | null>(null)
  const axisRef = useRef<'undecided' | 'h' | 'v'>('undecided')
  const dxRef = useRef(0)
  const fromIndexRef = useRef(Math.max(0, navIndexForPath(pathname)))
  const peekIndexRef = useRef<number | null>(null)
  const lockedRef = useRef(false)
  const settlingRef = useRef(false)
  const suppressClickRef = useRef(false)
  const settleTimerRef = useRef<number | null>(null)
  const pathnameRef = useRef(pathname)
  const getWidthRef = useRef(getViewportWidth)
  pathnameRef.current = pathname
  getWidthRef.current = getViewportWidth

  const clearSettleTimer = () => {
    if (settleTimerRef.current != null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
  }

  const publish = (
    partial: Pick<PageSwipePaint, 'dx' | 'dragging' | 'settling'> &
      Partial<Pick<PageSwipePaint, 'snap'>>,
  ) => {
    setPaint({
      dx: partial.dx,
      dragging: partial.dragging,
      settling: partial.settling,
      snap: partial.snap ?? false,
      fromIndex: fromIndexRef.current,
      peekIndex: peekIndexRef.current,
    })
  }

  const unlockIdle = (index: number, snap: boolean) => {
    clearSettleTimer()
    settlingRef.current = false
    lockedRef.current = false
    dxRef.current = 0
    fromIndexRef.current = index
    peekIndexRef.current = null
    setPaint({
      ...IDLE,
      fromIndex: index,
      snap,
    })
  }

  // Tap / link route changes — only reset if we are not mid swipe-settle.
  useLayoutEffect(() => {
    const nextIndex = Math.max(0, navIndexForPath(pathname))
    startRef.current = null
    axisRef.current = 'undecided'

    if (settlingRef.current) return

    unlockIdle(nextIndex, false)
    // unlockIdle is stable enough for this layout sync; avoid re-locking on every paint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!paint.snap) return
    const id = window.requestAnimationFrame(() => {
      setPaint((prev) => (prev.snap ? { ...prev, snap: false } : prev))
    })
    return () => window.cancelAnimationFrame(id)
  }, [paint.snap])

  useEffect(() => {
    if (!enabled) return

    const travel = () => {
      const measured =
        getWidthRef.current?.() ?? Math.max(window.innerWidth, 320)
      return tabSwipeTravel(measured)
    }

    /** New finger down cancels an in-flight settle so rapid swipes feel open. */
    const interruptSettle = () => {
      if (!settlingRef.current && !lockedRef.current) return
      clearSettleTimer()
      // Must clear React paint too — otherwise CSS keeps pointer-events:none
      // on panes forever (nav still works; content is dead).
      const index = navIndexForPath(pathnameRef.current)
      unlockIdle(index, true)
    }

    const settleTo = (targetDx: number, onDone: () => void) => {
      clearSettleTimer()
      settlingRef.current = true
      lockedRef.current = true
      dxRef.current = targetDx
      publish({ dx: targetDx, dragging: false, settling: true })
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null
        onDone()
      }, SETTLE_MS)
    }

    const commit = (dir: 'next' | 'prev') => {
      const index = fromIndexRef.current
      const nextIndex = dir === 'next' ? index + 1 : index - 1
      if (nextIndex < 0 || nextIndex >= APP_NAV_ITEMS.length) {
        settleTo(0, () => unlockIdle(index, true))
        return
      }

      peekIndexRef.current = nextIndex
      suppressClickRef.current = true
      const target = dir === 'next' ? travel() : -travel()

      // Mark settling BEFORE navigate so the pathname layout effect does not
      // wipe paint (that was freezing panes off-screen with no peek).
      settlingRef.current = true
      lockedRef.current = true
      dxRef.current = target
      publish({ dx: target, dragging: false, settling: true })
      navigate(APP_NAV_ITEMS[nextIndex].to)

      clearSettleTimer()
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null
        unlockIdle(nextIndex, true)
      }, SETTLE_MS)
    }

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      if (isSwipeBlockedTarget(e.target)) {
        startRef.current = null
        return
      }

      // Only interrupt an in-flight tab settle — do not claim the gesture yet.
      // Claiming drag on touchstart was setting touch-action:none and killing
      // vertical pane scroll (which then fell through to browser refresh).
      interruptSettle()

      const index = navIndexForPath(pathnameRef.current)
      if (index < 0) return

      const t = e.touches[0]
      startRef.current = { x: t.clientX, y: t.clientY, t: performance.now() }
      axisRef.current = 'undecided'
      dxRef.current = 0
      fromIndexRef.current = index
      peekIndexRef.current = null
      suppressClickRef.current = false
    }

    const onMove = (e: TouchEvent) => {
      if (!startRef.current || e.touches.length !== 1) return
      const t = e.touches[0]
      const rawDx = t.clientX - startRef.current.x
      const dy = t.clientY - startRef.current.y

      if (axisRef.current === 'undecided') {
        if (Math.abs(rawDx) < 8 && Math.abs(dy) < 8) return
        // Prefer vertical slightly so list scroll wins over accidental tab swipes.
        axisRef.current = Math.abs(rawDx) > Math.abs(dy) * 1.35 ? 'h' : 'v'
        if (axisRef.current === 'v') {
          // Let the pane handle native scroll — stop tracking this touch.
          startRef.current = null
          axisRef.current = 'undecided'
          peekIndexRef.current = null
          return
        }
      }
      if (axisRef.current !== 'h') return

      e.preventDefault()

      if (Math.abs(rawDx) >= CLICK_SUPPRESS_DX) {
        suppressClickRef.current = true
      }

      const index = fromIndexRef.current
      let dx = rawDx * RUBBER
      if (rawDx > 0 && index >= APP_NAV_ITEMS.length - 1) {
        dx = rawDx * EDGE_RUBBER
        peekIndexRef.current = null
      } else if (rawDx < 0 && index <= 0) {
        dx = rawDx * EDGE_RUBBER
        peekIndexRef.current = null
      } else if (rawDx > 0) {
        peekIndexRef.current = index + 1
      } else if (rawDx < 0) {
        peekIndexRef.current = index - 1
      } else {
        peekIndexRef.current = null
      }

      dxRef.current = dx
      publish({ dx, dragging: true, settling: false })
    }

    const onEnd = () => {
      const start = startRef.current
      startRef.current = null
      const wasHorizontal = axisRef.current === 'h'
      axisRef.current = 'undecided'

      // Ignore orphan ends while a programmatic settle owns the panes.
      if (!start) {
        if (!settlingRef.current) {
          publish({ dx: 0, dragging: false, settling: false })
        }
        return
      }
      if (settlingRef.current) return

      const dx = dxRef.current
      const dt = Math.max(performance.now() - start.t, 1)
      const velocity = Math.abs(dx) / dt
      const distance = travel()
      const shouldCommit =
        wasHorizontal &&
        (Math.abs(dx) >= Math.max(MIN_DX, distance * COMMIT_RATIO) ||
          velocity >= VELOCITY_COMMIT)

      if (!shouldCommit) {
        const suppress = wasHorizontal && Math.abs(dx) >= CLICK_SUPPRESS_DX
        const index = fromIndexRef.current
        settleTo(0, () => {
          unlockIdle(index, true)
          if (suppress) {
            suppressClickRef.current = true
            window.setTimeout(() => {
              suppressClickRef.current = false
            }, 80)
          } else {
            suppressClickRef.current = false
          }
        })
        return
      }

      const index = fromIndexRef.current
      if (dx > 0 && index < APP_NAV_ITEMS.length - 1) {
        commit('next')
        return
      }
      if (dx < 0 && index > 0) {
        commit('prev')
        return
      }

      settleTo(0, () => {
        unlockIdle(index, true)
        suppressClickRef.current = false
      })
    }

    const onClickCapture = (e: MouseEvent) => {
      if (!suppressClickRef.current) return
      e.preventDefault()
      e.stopPropagation()
      suppressClickRef.current = false
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onEnd, { passive: true })
    document.addEventListener('touchcancel', onEnd, { passive: true })
    document.addEventListener('click', onClickCapture, true)

    return () => {
      clearSettleTimer()
      settlingRef.current = false
      lockedRef.current = false
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
      document.removeEventListener('click', onClickCapture, true)
    }
  }, [enabled, navigate])

  // Failsafe: a missed touchend must not leave settling locked forever.
  useEffect(() => {
    if (!paint.settling) return
    const id = window.setTimeout(() => {
      unlockIdle(navIndexForPath(pathnameRef.current), true)
    }, SETTLE_MS + 250)
    return () => window.clearTimeout(id)
  }, [paint.settling])

  return paint
}
