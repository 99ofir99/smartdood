import { useCallback, useEffect, useMemo } from 'react'
import { DEFAULT_BOILER_WATTS } from '../lib/energy/defaults.ts'
import {
  filterEventsByFrom,
  filterRunsByFrom,
  totalKwhForRange,
  useCloudUsageStore,
} from '../store/cloudUsageStore.ts'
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
 * Shared cloud usage — cached across tab visits.
 * Shows last data immediately; refreshes quietly when stale.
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
  const fromMs = options?.fromMs ?? null
  const deviceName = options?.deviceName
  const siteId = options?.siteId ?? undefined
  const fallbackWatts = options?.fallbackWatts ?? DEFAULT_BOILER_WATTS

  const cache = useCloudUsageStore((s) =>
    deviceId ? s.byDevice[deviceId] : undefined,
  )
  const ensure = useCloudUsageStore((s) => s.ensure)

  useEffect(() => {
    if (!deviceId) return
    void ensure({
      deviceId,
      deviceName,
      siteId,
      fallbackWatts,
    })
  }, [deviceId, deviceName, siteId, fallbackWatts, ensure])

  const refresh = useCallback(() => {
    if (!deviceId) return
    void ensure({
      deviceId,
      deviceName,
      siteId,
      fallbackWatts,
      force: true,
    })
  }, [deviceId, deviceName, siteId, fallbackWatts, ensure])

  const runs = useMemo(
    () => filterRunsByFrom(cache?.runs ?? [], fromMs),
    [cache?.runs, fromMs],
  )

  const events = useMemo(
    () => filterEventsByFrom(cache?.events ?? [], fromMs),
    [cache?.events, fromMs],
  )

  const kwhItems = cache?.kwhItems ?? []
  const totalKwh = useMemo(
    () => totalKwhForRange(kwhItems, fromMs),
    [kwhItems, fromMs],
  )

  // Only treat as "loading" when we have nothing to show yet
  const hasData =
    (cache?.runs.length ?? 0) > 0 ||
    (cache?.events.length ?? 0) > 0 ||
    (cache?.kwhItems.length ?? 0) > 0

  return {
    loading: Boolean(cache?.loading && !hasData),
    error: cache?.error ?? null,
    runs,
    events,
    kwhItems,
    totalKwh,
    refresh,
  }
}
