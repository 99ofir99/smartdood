import { useEffect, useRef } from 'react'
import { useDeviceStore } from '../store/deviceStore.ts'

/**
 * Quiet cloud re-read interval.
 * Prefer site devices + last_usage_stats (not devices/find).
 * Keep this gentle — house apps share one cloud account.
 */
const POLL_MS = 8_000

/**
 * Keeps `livePower` / `liveOnline` current for every open browser without a
 * manual refresh. MQTT is preferred when the broker is reachable; this REST
 * poll is the reliable fallback (and a safety net when MQTT is down).
 */
export function useSilentDeviceStatusSync() {
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const syncLiveStatus = useDeviceStore((s) => s.syncLiveStatus)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!selectedSiteId || !selectedDeviceId) return

    let cancelled = false

    const tick = async () => {
      if (cancelled || inFlight.current) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return
      }
      inFlight.current = true
      try {
        await syncLiveStatus()
      } finally {
        inFlight.current = false
      }
    }

    void tick()
    const id = window.setInterval(() => {
      void tick()
    }, POLL_MS)

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void tick()
      }
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [selectedSiteId, selectedDeviceId, syncLiveStatus])
}
