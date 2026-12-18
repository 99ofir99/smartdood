import { useEffect, useRef } from 'react'
import { useDeviceStore } from '../store/deviceStore.ts'

/** Ensure a site + device are selected whenever owned inventory is available. */
export function useEnsureDeviceSelection() {
  const sites = useDeviceStore((s) => s.sites)
  const devices = useDeviceStore((s) => s.devices)
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const loading = useDeviceStore((s) => s.loading)
  const selectSite = useDeviceStore((s) => s.selectSite)
  const selectDevice = useDeviceStore((s) => s.selectDevice)
  const hydrating = useRef(false)

  useEffect(() => {
    if (sites.length === 0 || loading || hydrating.current) return

    const siteOk =
      selectedSiteId != null && sites.some((s) => s.id === selectedSiteId)

    if (!siteOk) {
      // Prefer owned homes. Do not auto-open a shared-only site/device.
      const owned = sites.filter((s) => !s.shared)
      if (owned.length === 0) return
      hydrating.current = true
      void selectSite(owned[0].id).finally(() => {
        hydrating.current = false
      })
      return
    }

    // Remembered site but devices not loaded yet (fresh page load).
    if (devices.length === 0) {
      hydrating.current = true
      void selectSite(selectedSiteId!).finally(() => {
        hydrating.current = false
      })
      return
    }

    const deviceOk =
      selectedDeviceId != null &&
      devices.some((d) => d.id === selectedDeviceId)
    if (deviceOk) return

    const site = sites.find((s) => s.id === selectedSiteId)
    // Only auto-pick a device on owned sites. Shared stays until the user taps.
    if (site?.shared) return

    void selectDevice(devices[0].id)
  }, [
    sites,
    devices,
    selectedSiteId,
    selectedDeviceId,
    loading,
    selectSite,
    selectDevice,
  ])
}
