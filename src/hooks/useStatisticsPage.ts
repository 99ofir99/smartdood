import { useMemo, useState } from 'react'
import {
  formatDurationHe,
  formatKwh,
  summarizeRuns,
} from '../lib/energy/calcEnergy.ts'
import { kwhItemsToDayMap } from '../lib/energy/cloudUsage.ts'
import { rangeStartMs, type TimeRangeKey } from '../lib/energy/range.ts'
import { useDeviceStore } from '../store/deviceStore.ts'
import type { DayStat, StatsRangeKey } from '../types/statistics-ui.ts'
import { useCloudUsage } from './useCloudUsage.ts'

const DAY_LABELS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']

export function useStatisticsPage() {
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const devices = useDeviceStore((s) => s.devices)
  const [range, setRange] = useState<StatsRangeKey>('7d')

  const device = devices.find((d) => d.id === selectedDeviceId)
  // Stable window — must not change every render or cloud fetch loops forever.
  const fromMs = useMemo(
    () => rangeStartMs(range as TimeRangeKey),
    [range],
  )

  const cloud = useCloudUsage(selectedDeviceId, {
    deviceName: device?.name,
    siteId: selectedSiteId,
    fromMs,
  })

  const runs = cloud.runs

  const totals = useMemo(() => {
    const base = summarizeRuns(runs)
    if (cloud.totalKwh > 0) {
      return { ...base, totalEnergyKwh: cloud.totalKwh, estimatedShare: 0 }
    }
    return base
  }, [runs, cloud.totalKwh])

  const days: DayStat[] = useMemo(() => {
    const now = Date.now()
    const rangedKwh =
      fromMs == null
        ? cloud.kwhItems
        : cloud.kwhItems.filter((item) => {
            const at = item.date > 1e12 ? item.date : item.date * 1000
            return at >= fromMs
          })
    const kwhByDay = kwhItemsToDayMap(rangedKwh)
    const map = new Map<string, DayStat>()

    for (const run of runs) {
      const d = new Date(run.startedAt)
      const key = d.toISOString().slice(0, 10)
      const existing = map.get(key) ?? {
        key,
        label: DAY_LABELS[d.getDay()] ?? key.slice(5),
        onMs: 0,
        energyKwh: 0,
      }
      const end = run.endedAt ?? now
      existing.onMs += Math.max(0, end - run.startedAt)
      existing.energyKwh += run.energyKwh
      map.set(key, existing)
    }

    // Prefer metered kWh per day when the cloud meter has data
    for (const [key, kwh] of kwhByDay) {
      const existing = map.get(key)
      if (existing) {
        existing.energyKwh = kwh
      } else {
        const d = new Date(`${key}T12:00:00`)
        map.set(key, {
          key,
          label: DAY_LABELS[d.getDay()] ?? key.slice(5),
          onMs: 0,
          energyKwh: kwh,
        })
      }
    }

    return [...map.values()].sort((a, b) => a.key.localeCompare(b.key))
  }, [runs, cloud.kwhItems, fromMs])

  const insight = useMemo(() => {
    if (runs.length === 0 && cloud.totalKwh <= 0) return null
    if (totals.estimatedShare > 0.6 && cloud.totalKwh <= 0) {
      return 'חלק גדול מהנתונים משוער. כשמגיעים נתוני צריכה מהענן הדיוק משתפר.'
    }
    const busiest = [...days].sort((a, b) => b.onMs - a.onMs)[0]
    if (!busiest || busiest.onMs === 0) return null
    return `היום העמוס ביותר: ${busiest.label} (${formatDurationHe(busiest.onMs)}, ${formatKwh(busiest.energyKwh)}).`
  }, [runs.length, totals.estimatedShare, days, cloud.totalKwh])

  return {
    selectedDeviceId,
    deviceName: device?.name,
    range,
    setRange,
    totals,
    days,
    insight,
    formatDurationHe,
    formatKwh,
    loading: cloud.loading,
    error: cloud.error,
  }
}
