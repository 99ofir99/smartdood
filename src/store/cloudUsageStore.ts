import { create } from 'zustand'
import * as api from '../api/smartgradeApi.ts'
import {
  eventsFromCloudHistory,
  runsFromCloudHistory,
  sumKwhInRange,
} from '../lib/energy/cloudUsage.ts'
import { DEFAULT_BOILER_WATTS } from '../lib/energy/defaults.ts'
import type { DeviceKwhItem } from '../types/api.ts'
import type { PowerEvent, UsageRun } from '../types/usage.ts'

/** Reuse cloud data across tab visits — avoid empty→loading flash. */
const STALE_MS = 45_000
/** Fetch a wide kWh window once; pages filter by range client-side. */
const KWH_LOOKBACK_MS = 90 * 24 * 60 * 60 * 1000

export type CloudDeviceCache = {
  deviceId: string
  deviceName?: string
  siteId?: string
  runs: UsageRun[]
  events: PowerEvent[]
  kwhItems: DeviceKwhItem[]
  fetchedAt: number
  loading: boolean
  error: string | null
}

type EnsureInput = {
  deviceId: string
  deviceName?: string
  siteId?: string
  fallbackWatts?: number
  force?: boolean
}

type CloudUsageState = {
  byDevice: Record<string, CloudDeviceCache>
  ensure: (input: EnsureInput) => Promise<void>
  clearDevice: (deviceId: string) => void
}

/** Dedupe concurrent ensures for the same device. */
const inflight = new Map<string, Promise<void>>()

export function filterRunsByFrom(
  runs: UsageRun[],
  fromMs: number | null,
  now = Date.now(),
): UsageRun[] {
  if (fromMs == null) return runs
  return runs.filter((r) => (r.endedAt ?? now) >= fromMs)
}

export function filterEventsByFrom(
  events: PowerEvent[],
  fromMs: number | null,
): PowerEvent[] {
  if (fromMs == null) return events
  return events.filter((e) => e.at >= fromMs)
}

export function totalKwhForRange(
  kwhItems: DeviceKwhItem[],
  fromMs: number | null,
): number {
  return sumKwhInRange(kwhItems, fromMs)
}

export const useCloudUsageStore = create<CloudUsageState>((set, get) => ({
  byDevice: {},

  async ensure(input) {
    const {
      deviceId,
      deviceName,
      siteId,
      fallbackWatts = DEFAULT_BOILER_WATTS,
      force = false,
    } = input

    const existing = get().byDevice[deviceId]
    const fresh =
      existing &&
      !force &&
      Date.now() - existing.fetchedAt < STALE_MS &&
      existing.runs.length + existing.events.length + existing.kwhItems.length > 0

    if (fresh) {
      if (
        (deviceName && deviceName !== existing.deviceName) ||
        (siteId && siteId !== existing.siteId)
      ) {
        set((state) => ({
          byDevice: {
            ...state.byDevice,
            [deviceId]: {
              ...existing,
              deviceName: deviceName ?? existing.deviceName,
              siteId: siteId ?? existing.siteId,
            },
          },
        }))
      }
      return
    }

    if (!force) {
      const pending = inflight.get(deviceId)
      if (pending) return pending
    }

    const job = (async () => {
      const prev = get().byDevice[deviceId]
      set((state) => ({
        byDevice: {
          ...state.byDevice,
          [deviceId]: {
            deviceId,
            deviceName: deviceName ?? prev?.deviceName,
            siteId: siteId ?? prev?.siteId,
            runs: prev?.runs ?? [],
            events: prev?.events ?? [],
            kwhItems: prev?.kwhItems ?? [],
            fetchedAt: prev?.fetchedAt ?? 0,
            loading: true,
            error: null,
          },
        },
      }))

      const now = Date.now()
      const fromSec = Math.floor((now - KWH_LOOKBACK_MS) / 1000)
      const toSec = Math.floor(now / 1000)

      try {
        const [history, kwh] = await Promise.all([
          api.getDeviceActionsHistory(deviceId),
          api.getDeviceKwh(deviceId, fromSec, toSec).catch(() => []),
        ])

        const runs = runsFromCloudHistory(history, {
          deviceId,
          deviceName,
          siteId,
          now,
          fallbackWatts,
        })
        const events = eventsFromCloudHistory(history, {
          deviceId,
          deviceName,
          siteId,
        })

        set((state) => ({
          byDevice: {
            ...state.byDevice,
            [deviceId]: {
              deviceId,
              deviceName,
              siteId,
              runs,
              events,
              kwhItems: kwh,
              fetchedAt: Date.now(),
              loading: false,
              error: null,
            },
          },
        }))
      } catch (err) {
        const fallback = get().byDevice[deviceId]
        set((state) => ({
          byDevice: {
            ...state.byDevice,
            [deviceId]: {
              deviceId,
              deviceName: deviceName ?? fallback?.deviceName,
              siteId: siteId ?? fallback?.siteId,
              runs: fallback?.runs ?? [],
              events: fallback?.events ?? [],
              kwhItems: fallback?.kwhItems ?? [],
              fetchedAt: fallback?.fetchedAt ?? 0,
              loading: false,
              error:
                err instanceof Error ? err.message : 'Failed to load usage',
            },
          },
        }))
      } finally {
        inflight.delete(deviceId)
      }
    })()

    inflight.set(deviceId, job)
    return job
  },

  clearDevice(deviceId) {
    set((state) => {
      const { [deviceId]: _removed, ...rest } = state.byDevice
      return { byDevice: rest }
    })
  },
}))
