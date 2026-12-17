import { useMemo, useState } from 'react'
import {
  buildRunsFromEvents,
  formatDurationHe,
  formatKwh,
  summarizeRuns,
} from '../lib/energy/calcEnergy.ts'
import { rangeStartMs, type TimeRangeKey } from '../lib/energy/range.ts'
import { useDeviceStore } from '../store/deviceStore.ts'
import { useUsageStore } from '../store/usageStore.ts'
import type { DayStat, StatsRangeKey } from '../types/statistics-ui.ts'
import { useEnsureDeviceSelection } from './useEnsureDeviceSelection.ts'

const DAY_LABELS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']

export function useStatisticsPage() {
  useEnsureDeviceSelection()
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const devices = useDeviceStore((s) => s.devices)
  const events = useUsageStore((s) => s.events)
  const samples = useUsageStore((s) => s.samples)
  const [range, setRange] = useState<StatsRangeKey>('7d')
  const now = Date.now()

  const device = devices.find((d) => d.id === selectedDeviceId)

  const runs = useMemo(() => {
    if (!selectedDeviceId) return []
    const from = rangeStartMs(range as TimeRangeKey, now)
    return buildRunsFromEvents(events, samples, {
      deviceId: selectedDeviceId,
      now,
    }).filter((r) =>
      from == null ? true : r.startedAt >= from || (r.endedAt ?? now) >= from,
    )
  }, [events, samples, selectedDeviceId, range, now])

  const totals = useMemo(() => summarizeRuns(runs, now), [runs, now])

  const days: DayStat[] = useMemo(() => {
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
    return [...map.values()].sort((a, b) => a.key.localeCompare(b.key))
  }, [runs, now])

  const insight = useMemo(() => {
    if (runs.length === 0) return null
    if (totals.estimatedShare > 0.6) {
      return 'חלק גדול מהנתונים משוער (ללא מדידת הספק חיה). כשמגיעים דגימות מתח/זרם הדיוק משתפר.'
    }
    const busiest = [...days].sort((a, b) => b.onMs - a.onMs)[0]
    if (!busiest || busiest.onMs === 0) return null
    return `היום העמוס ביותר: ${busiest.label} (${formatDurationHe(busiest.onMs)}, ${formatKwh(busiest.energyKwh)}).`
  }, [runs.length, totals.estimatedShare, days])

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
  }
}
