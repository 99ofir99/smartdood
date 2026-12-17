import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CreateTimerInput } from '../lib/buildTimerRequest.ts'
import { useDeviceStore } from '../store/deviceStore.ts'
import { describeTimer } from '../utils/formatTimer.ts'
import { useEnsureDeviceSelection } from './useEnsureDeviceSelection.ts'

export function useSchedulesPage() {
  useEnsureDeviceSelection()

  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const devices = useDeviceStore((s) => s.devices)
  const timers = useDeviceStore((s) => s.timers)
  const loading = useDeviceStore((s) => s.loading)
  const error = useDeviceStore((s) => s.error)
  const refreshTimers = useDeviceStore((s) => s.refreshTimers)
  const deleteTimer = useDeviceStore((s) => s.deleteTimer)
  const setTimerEnabled = useDeviceStore((s) => s.setTimerEnabled)
  const createTimer = useDeviceStore((s) => s.createTimer)

  const [busyTimerId, setBusyTimerId] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  const device = devices.find((d) => d.id === selectedDeviceId) ?? null

  const pendingDelete = useMemo(() => {
    if (pendingDeleteId == null) return null
    const timer = timers.find((t) => t.id === pendingDeleteId)
    if (!timer) return { id: pendingDeleteId, label: `תזמון #${pendingDeleteId}` }
    const view = describeTimer(timer)
    return {
      id: timer.id,
      label: view.timeLabel,
      detail: [view.operationLabel, view.kindLabel].filter(Boolean).join(' · '),
    }
  }, [pendingDeleteId, timers])

  useEffect(() => {
    if (!selectedDeviceId) return
    void refreshTimers()
  }, [selectedDeviceId, refreshTimers])

  const handleRefresh = useCallback(() => {
    if (!selectedDeviceId) return
    void refreshTimers()
  }, [selectedDeviceId, refreshTimers])

  const handleToggleForm = useCallback(() => {
    setFormOpen((open) => !open)
  }, [])

  const handleToggleEnabled = useCallback(
    async (timerId: number, enabled: boolean) => {
      if (!selectedDeviceId) return
      setBusyTimerId(timerId)
      try {
        await setTimerEnabled(timerId, enabled)
      } finally {
        setBusyTimerId(null)
      }
    },
    [selectedDeviceId, setTimerEnabled],
  )

  const requestDelete = useCallback(
    (timerId: number) => {
      if (!selectedDeviceId) return
      setPendingDeleteId(timerId)
    },
    [selectedDeviceId],
  )

  const cancelDelete = useCallback(() => {
    if (deleting) return
    setPendingDeleteId(null)
  }, [deleting])

  const confirmDelete = useCallback(async () => {
    if (!selectedDeviceId || pendingDeleteId == null) return
    setDeleting(true)
    setBusyTimerId(pendingDeleteId)
    try {
      await deleteTimer(pendingDeleteId)
      await refreshTimers()
      setPendingDeleteId(null)
    } finally {
      setDeleting(false)
      setBusyTimerId(null)
    }
  }, [selectedDeviceId, pendingDeleteId, deleteTimer, refreshTimers])

  const handleCreate = useCallback(
    async (input: CreateTimerInput) => {
      if (!selectedDeviceId) return
      setCreating(true)
      try {
        await createTimer(input)
        setFormOpen(false)
      } finally {
        setCreating(false)
      }
    },
    [selectedDeviceId, createTimer],
  )

  return {
    device,
    selectedDeviceId,
    timers,
    loading,
    error,
    busyTimerId,
    creating,
    formOpen,
    pendingDelete,
    deleting,
    handleRefresh,
    handleToggleForm,
    handleToggleEnabled,
    requestDelete,
    cancelDelete,
    confirmDelete,
    handleCreate,
  }
}
