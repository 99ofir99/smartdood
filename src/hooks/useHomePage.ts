import { useCallback, useMemo, useState } from 'react'
import { useDeviceStore } from '../store/deviceStore.ts'
import { useEnsureDeviceSelection } from './useEnsureDeviceSelection.ts'

export function useHomePage() {
  useEnsureDeviceSelection()

  const sites = useDeviceStore((s) => s.sites)
  const devices = useDeviceStore((s) => s.devices)
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const livePower = useDeviceStore((s) => s.livePower)
  const liveOnline = useDeviceStore((s) => s.liveOnline)
  const loading = useDeviceStore((s) => s.loading)
  const error = useDeviceStore((s) => s.error)
  const selectSite = useDeviceStore((s) => s.selectSite)
  const selectDevice = useDeviceStore((s) => s.selectDevice)
  const togglePower = useDeviceStore((s) => s.togglePower)

  const [powerBusy, setPowerBusy] = useState(false)

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId],
  )

  const resolveOnline = useCallback(
    (deviceId: string, fallback?: boolean) =>
      liveOnline[deviceId] ?? fallback ?? false,
    [liveOnline],
  )

  const resolvePower = useCallback(
    (deviceId: string, fallback?: boolean) =>
      livePower[deviceId] ?? fallback ?? false,
    [livePower],
  )

  const handleSelectSite = useCallback(
    async (siteId: string) => {
      await selectSite(siteId)
      // Explicit site pick (including shared) — open the first device there.
      const nextDevices = useDeviceStore.getState().devices
      if (nextDevices[0]) {
        await selectDevice(nextDevices[0].id)
      }
    },
    [selectSite, selectDevice],
  )

  const handleToggleDevice = useCallback(
    async (deviceId: string) => {
      const device = devices.find((d) => d.id === deviceId)
      if (!device) return

      if (deviceId !== selectedDeviceId) {
        await selectDevice(deviceId)
      }

      const current = resolvePower(deviceId, device.power_on ?? device.switch_1)
      setPowerBusy(true)
      try {
        await togglePower(!current)
      } finally {
        setPowerBusy(false)
      }
    },
    [devices, selectedDeviceId, selectDevice, resolvePower, togglePower],
  )

  const handleHeroToggle = useCallback(async () => {
    if (!selectedDevice) return
    await handleToggleDevice(selectedDevice.id)
  }, [selectedDevice, handleToggleDevice])

  return {
    sites,
    devices,
    selectedSiteId,
    selectedDeviceId,
    selectedDevice,
    loading,
    error,
    powerBusy,
    handleSelectSite,
    selectDevice,
    resolveOnline,
    resolvePower,
    handleToggleDevice,
    handleHeroToggle,
  }
}