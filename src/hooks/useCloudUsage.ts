import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api/smartgradeApi.ts'
import {
  eventsFromCloudHistory,
  runsFromCloudHistory,
  sumKwhInRange,
} from '../lib/energy/cloudUsage.ts'
import { DEFAULT_BOILER_WATTS } from '../lib/energy/defaults.ts'
import type { DeviceKwhItem } from '../types/api.ts'
import type { PowerEvent, UsageRun } from '../types/usage.ts'

export type CloudUsageState = {
  loading: boolean
  error: string | null
  runs: UsageRun[]
  events: PowerEvent[]
  kwhItems: DeviceKwhItem[]
  totalKwh: number
  refresh: () => void
}

/**
 * Loads cloud history + kWh for a device.
 * Uses actions_history (works for boilers); /actions is optional and often 404.
 */
export function useCloudUsage(
  deviceId: string | null,
  options?: {
    deviceName?: string
    siteId?: string | null
    fromMs?: number | null
    fallbackWatts?: number
  },
): CloudUsageState {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [runs, setRuns] = useState<UsageRun[]>([])
  const [events, setEvents] = useState<PowerEvent[]>([])
  const [kwhItems, setKwhItems] = useState<DeviceKwhItem[]>([])
  const [tick, setTick] = useState(0)

  const fromMs = options?.fromMs ?? null
  const deviceName = options?.deviceName
  const siteId = options?.siteId ?? undefined
  const fallbackWatts = options?.fallbackWatts ?? DEFAULT_BOILER_WATTS

  // Keep latest labels without re-fetching when only the name string changes.
  const metaRef = useRef({ deviceName, siteId, fallbackWatts })
  metaRef.current = { deviceName, siteId, fallbackWatts }

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    if (!deviceId) {
      setRuns([])
      setEvents([])
      setKwhItems([])
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    const now = Date.now()
    const fromSec = Math.floor((fromMs ?? now - 90 * 24 * 60 * 60 * 1000) / 1000)
    const toSec = Math.floor(now / 1000)
    const meta = metaRef.current

    void (async () => {
      try {
        // Boilers: /actions is 404 — use actions_history + kwh only.
        const [history, kwh] = await Promise.all([
          api.getDeviceActionsHistory(deviceId),
          api.getDeviceKwh(deviceId, fromSec, toSec).catch(() => []),
        ])

        if (cancelled) return

        const cloudRuns = runsFromCloudHistory(history, {
          deviceId,
          deviceName: meta.deviceName,
          siteId: meta.siteId,
          now,
          fallbackWatts: meta.fallbackWatts,
        })

        const filtered =
          fromMs != null
            ? cloudRuns.filter((r) => {
                const end = r.endedAt ?? now
                return end >= fromMs
              })
            : cloudRuns

        const cloudEvents = eventsFromCloudHistory(history, {
          deviceId,
          deviceName: meta.deviceName,
          siteId: meta.siteId,
        }).filter((e) => (fromMs != null ? e.at >= fromMs : true))

        setRuns(filtered)
        setEvents(cloudEvents)
        setKwhItems(kwh)
        setLoading(false)
      } catch (err) {
        if (cancelled) return
        setRuns([])
        setEvents([])
        setKwhItems([])
        setLoading(false)
        setError(err instanceof Error ? err.message : 'Failed to load usage')
      }
    })()

    return () => {
      cancelled = true
    }
    // Intentionally only deviceId / fromMs / tick — labels via metaRef.
  }, [deviceId, fromMs, tick])

  const totalKwh = sumKwhInRange(kwhItems, fromMs)

  return {
    loading,
    error,
    runs,
    events,
    kwhItems,
    totalKwh,
    refresh,
  }
}
