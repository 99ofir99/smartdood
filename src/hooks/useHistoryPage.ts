import { useCallback, useMemo, useState } from 'react'
import { buildRunsFromEvents } from '../lib/energy/calcEnergy.ts'
import { useDeviceStore } from '../store/deviceStore.ts'
import { useUsageStore } from '../store/usageStore.ts'
import type { TimeRange } from '../types/history-ui.ts'
import type { UsageRun } from '../types/usage.ts'
import { useCloudUsageStore } from '../store/cloudUsageStore.ts'
import { useCloudUsage } from './useCloudUsage.ts'

function rangeFromMs(range: TimeRange): number | null {
  const now = Date.now()
  switch (range) {
    case 'today': {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      return d.getTime()
    }
    case '7d':
      return now - 7 * 24 * 60 * 60 * 1000
    case '30d':
      return now - 30 * 24 * 60 * 60 * 1000
    case 'all':
      return null
  }
}

function mergeRuns(cloud: UsageRun[], local: UsageRun[]): UsageRun[] {
  const byId = new Map<string, UsageRun>()
  for (const run of local) byId.set(run.id, run)
  for (const run of cloud) byId.set(run.id, run)
  return [...byId.values()].sort((a, b) => b.startedAt - a.startedAt)
}

export function useHistoryPage() {
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const devices = useDeviceStore((s) => s.devices)
  const localEvents = useUsageStore((s) => s.events)
  const samples = useUsageStore((s) => s.samples)
  const clearDevice = useUsageStore((s) => s.clearDevice)
  const clearCloudDevice = useCloudUsageStore((s) => s.clearDevice)

  const device = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId],
  )

  const [range, setRange] = useState<TimeRange>('7d')
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  const fromMs = useMemo(() => rangeFromMs(range), [range])

  const cloud = useCloudUsage(selectedDeviceId, {
    deviceName: device?.name,
    siteId: selectedSiteId,
    fromMs,
  })

  const localDeviceEvents = useMemo(
    () =>
      selectedDeviceId
        ? localEvents.filter((e) => e.deviceId === selectedDeviceId)
        : [],
    [localEvents, selectedDeviceId],
  )

  const localRuns = useMemo(() => {
    if (!selectedDeviceId) return []
    return buildRunsFromEvents(localEvents, samples, {
      deviceId: selectedDeviceId,
    })
  }, [localEvents, samples, selectedDeviceId])

  const allRuns = useMemo(
    () => mergeRuns(cloud.runs, localRuns),
    [cloud.runs, localRuns],
  )

  const filteredRuns = useMemo(() => {
    if (fromMs == null) return allRuns
    return allRuns.filter((r) => {
      const end = r.endedAt ?? Date.now()
      return end >= fromMs
    })
  }, [allRuns, fromMs])

  const filteredEvents = useMemo(() => {
    const merged = [...cloud.events]
    for (const e of localDeviceEvents) {
      if (!merged.some((c) => Math.abs(c.at - e.at) < 2000 && c.powerOn === e.powerOn)) {
        merged.push(e)
      }
    }
    const sorted = merged.sort((a, b) => a.at - b.at)
    if (fromMs == null) return sorted
    return sorted.filter((e) => e.at >= fromMs)
  }, [cloud.events, localDeviceEvents, fromMs])

  const handleToggleExpanded = useCallback((id: string) => {
    setExpandedRunId((prev) => (prev === id ? null : id))
  }, [])

  const handleClearRequest = useCallback(() => {
    setConfirmClear(true)
  }, [])

  const handleClearCancel = useCallback(() => {
    if (clearing) return
    setConfirmClear(false)
  }, [clearing])

  const handleClearConfirm = useCallback(() => {
    if (!selectedDeviceId || clearing) return
    setClearing(true)
    try {
      clearDevice(selectedDeviceId)
      clearCloudDevice(selectedDeviceId)
      setConfirmClear(false)
      setExpandedRunId(null)
      cloud.refresh()
    } finally {
      setClearing(false)
    }
  }, [selectedDeviceId, clearDevice, clearCloudDevice, clearing, cloud.refresh])

  const hasData = filteredRuns.length > 0 || filteredEvents.length > 0
  // Cloud history can't be wiped from the app — clear only local cache.
  const hasClearableData = localDeviceEvents.length > 0

  return {
    device,
    selectedDeviceId,
    range,
    setRange,
    filteredRuns,
    filteredEvents,
    deviceEvents: filteredEvents,
    expandedRunId,
    handleToggleExpanded,
    confirmClear,
    clearing,
    handleClearRequest,
    handleClearCancel,
    handleClearConfirm,
    hasData,
    hasClearableData,
    loading: cloud.loading,
    error: cloud.error,
  }
}
