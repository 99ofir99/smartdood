import { useEffect } from 'react'
import { useDeviceStore } from '../store/deviceStore.ts'

/** Ensure a site + device are selected whenever inventory is available (e.g. deep-link / refresh on תזמונים). */
export function useEnsureDeviceSelection() {
  const sites = useDeviceStore((s) => s.sites)
  const devices = useDeviceStore((s) => s.devices)
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const selectSite = useDeviceStore((s) => s.selectSite)
  const selectDevice = useDeviceStore((s) => s.selectDevice)

  useEffect(() => {
    if (sites.length === 0) return
    if (!selectedSiteId || !sites.some((s) => s.id === selectedSiteId)) {
      void selectSite(sites[0].id)
    }
  }, [sites, selectedSiteId, selectSite])

  useEffect(() => {
    if (devices.length === 0) return
    if (!selectedDeviceId || !devices.some((d) => d.id === selectedDeviceId)) {
      void selectDevice(devices[0].id)
    }
  }, [devices, selectedDeviceId, selectDevice])
}
