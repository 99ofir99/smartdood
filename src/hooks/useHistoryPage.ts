import { useCallback, useMemo, useState } from 'react'
import { buildRunsFromEvents } from '../lib/energy/calcEnergy.ts'
import { useDeviceStore } from '../store/deviceStore.ts'
import { useUsageStore } from '../store/usageStore.ts'
import type { TimeRange } from '../types/history-ui.ts'
import { useEnsureDeviceSelection } from './useEnsureDeviceSelection.ts'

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

export function useHistoryPage() {
  useEnsureDeviceSelection()
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const devices = useDeviceStore((s) => s.devices)
  const events = useUsageStore((s) => s.events)
  const samples = useUsageStore((s) => s.samples)
  const clearDevice = useUsageStore((s) => s.clearDevice)

  const device = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId],
  )

  const [range, setRange] = useState<TimeRange>('7d')
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  const deviceEvents = useMemo(
    () => (selectedDeviceId ? events.filter((e) => e.deviceId === selectedDeviceId) : []),
    [events, selectedDeviceId],
  )

  const allRuns = useMemo(() => {
    if (!selectedDeviceId) return []
    return buildRunsFromEvents(events, samples, { deviceId: selectedDeviceId })
  }, [events, samples, selectedDeviceId])

  const fromMs = useMemo(() => rangeFromMs(range), [range])

  const filteredRuns = useMemo(() => {
    if (fromMs == null) return allRuns
    // A run is in range if it started OR ended within the window, or straddles it
    return allRuns.filter((r) => {
      const end = r.endedAt ?? Date.now()
      return end >= fromMs
    })
  }, [allRuns, fromMs])

  const filteredEvents = useMemo(() => {
    if (fromMs == null) return deviceEvents
    return deviceEvents.filter((e) => e.at >= fromMs)
  }, [deviceEvents, fromMs])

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
      setConfirmClear(false)
      setExpandedRunId(null)
    } finally {
      setClearing(false)
    }
  }, [selectedDeviceId, clearDevice, clearing])

  return {
    device,
    selectedDeviceId,
    range,
    setRange,
    filteredRuns,
    filteredEvents,
    deviceEvents,
    expandedRunId,
    handleToggleExpanded,
    confirmClear,
    clearing,
    handleClearRequest,
    handleClearCancel,
    handleClearConfirm,
    hasData: deviceEvents.length > 0,
  }
}
