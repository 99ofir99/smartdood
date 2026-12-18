import type { Device } from './api.ts'

export type SitePickerProps = {
  sites: Array<{ id: string; name: string; city?: string; shared?: boolean }>
  selectedSiteId: string | null
  loading: boolean
  onSelect: (siteId: string) => void
}

export type DeviceCardProps = {
  device: Device
  selected: boolean
  online: boolean
  powerOn: boolean
  busy: boolean
  onSelect: () => void
  onTogglePower: () => void
}

export type PowerControlProps = {
  deviceName: string
  online: boolean
  powerOn: boolean
  busy: boolean
  powerWatts?: number | null
  onToggle: () => void
}