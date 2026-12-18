import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as api from '../api/smartgradeApi.ts'
import { isBoilerDevice } from '../lib/boiler.ts'
import { resolvePowerOn } from '../lib/devicePower.ts'
import { DeviceMqttClient } from '../mqtt/deviceMqtt.ts'
import { buildCreateTimerPayloads, type CreateTimerInput } from '../lib/buildTimerRequest.ts'
import type { Device, Site, Timer } from '../types/api.ts'
import { useAuthStore } from './authStore.ts'
import { useUsageStore } from './usageStore.ts'

const mqttClient = new DeviceMqttClient()

/** Ignore cloud status briefly after a local toggle — find API can lag behind. */
const POWER_SYNC_COOLDOWN_MS = 3_000

function resolveUserId(): string | null {
  const session = useAuthStore.getState().session
  if (!session) return null
  return session.user.uuid ?? session.user.id
}

function pickDevices(devices: Device[]): Device[] {
  const boilers = devices.filter((d) => isBoilerDevice(d.product_id))
  return boilers.length > 0 ? boilers : devices
}

function seedLiveFromDevices(devices: Device[]): {
  livePower: Record<string, boolean>
  liveOnline: Record<string, boolean>
} {
  const livePower: Record<string, boolean> = {}
  const liveOnline: Record<string, boolean> = {}
  for (const d of devices) {
    livePower[d.id] = d.power_on ?? d.switch_1 ?? false
    liveOnline[d.id] = d.online ?? false
  }
  return { livePower, liveOnline }
}

type DeviceState = {
  sites: Site[]
  devices: Device[]
  selectedSiteId: string | null
  selectedDeviceId: string | null
  timers: Timer[]
  livePower: Record<string, boolean>
  liveOnline: Record<string, boolean>
  /** True while a local power command is in flight — silent sync must not clobber it. */
  powerCommandPending: boolean
  /** Epoch ms — skip applying cloud power until then (post-toggle lag). */
  powerSyncCooldownUntil: number
  loading: boolean
  error: string | null
  loadSites: (withShared?: boolean) => Promise<void>
  selectSite: (siteId: string) => Promise<void>
  loadDevices: (siteId?: string) => Promise<void>
  selectDevice: (deviceId: string) => Promise<void>
  refreshTimers: () => Promise<void>
  /** Quiet cloud status read — no loading spinner; used to sync all open clients. */
  syncLiveStatus: () => Promise<void>
  togglePower: (powerOn?: boolean) => Promise<void>
  deleteTimer: (timerId: number) => Promise<void>
  setTimerEnabled: (timerId: number, enabled: boolean) => Promise<void>
  createTimer: (input: CreateTimerInput) => Promise<void>
}

export const useDeviceStore = create<DeviceState>()(
  persist(
    (set, get) => {
  mqttClient.onPower((deviceId, payload) => {
    const powerOn = payload.switch_on ?? payload.switch_1 ?? false
    const prev = get().livePower[deviceId]
    const device = get().devices.find((d) => d.id === deviceId)

    set((state) => ({
      livePower: { ...state.livePower, [deviceId]: powerOn },
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, power_on: powerOn } : d,
      ),
    }))

    const usage = useUsageStore.getState()
    usage.recordSample({
      deviceId,
      powerOn,
      at: payload.t ? payload.t * 1000 : undefined,
      voltage: payload.voltage,
      current: payload.current,
      powerW: payload.power,
    })
    if (prev !== undefined && prev !== powerOn) {
      usage.recordPowerChange({
        deviceId,
        deviceName: device?.name,
        siteId: get().selectedSiteId ?? device?.site_id,
        powerOn,
        source: 'mqtt',
        at: payload.t ? payload.t * 1000 : undefined,
        voltage: payload.voltage,
        current: payload.current,
        powerW: payload.power,
      })
    }
  })

  mqttClient.onOnline((deviceId, online) => {
    set((state) => ({
      liveOnline: { ...state.liveOnline, [deviceId]: online },
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, online } : d,
      ),
    }))
  })

  return {
    sites: [],
    devices: [],
    selectedSiteId: null,
    selectedDeviceId: null,
    timers: [],
    livePower: {},
    liveOnline: {},
    powerCommandPending: false,
    powerSyncCooldownUntil: 0,
    loading: false,
    error: null,

    async loadSites(_withShared = true) {
      const userId = resolveUserId()
      if (!userId) {
        set({ error: 'Not signed in' })
        return
      }

      set({ loading: true, error: null })
      try {
        // Owned first, shared marked — never treat shared as the default home.
        const sites = await api.getSitesPreferOwned(userId)
        set({ sites, loading: false })
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load sites',
        })
      }
    },

    async selectSite(siteId: string) {
      const prevDeviceId = get().selectedDeviceId
      set({ selectedSiteId: siteId, devices: [], timers: [] })
      await get().loadDevices(siteId)
      const devices = get().devices
      const restore =
        prevDeviceId && devices.some((d) => d.id === prevDeviceId)
          ? prevDeviceId
          : devices[0]?.id
      if (restore) {
        await get().selectDevice(restore)
      } else {
        set({ selectedDeviceId: null })
      }
    },

    async loadDevices(siteId?: string) {
      const id = siteId ?? get().selectedSiteId
      if (!id) return

      set({ loading: true, error: null })
      try {
        const nested = get().sites.find((s) => s.id === id)?.devices
        let all: Device[]
        if (nested && nested.length > 0) {
          all = nested
        } else {
          all = await api.getSiteDevices(id)
        }
        const devices = pickDevices(all)
        const live = seedLiveFromDevices(devices)
        set({
          devices,
          loading: false,
          livePower: { ...get().livePower, ...live.livePower },
          liveOnline: { ...get().liveOnline, ...live.liveOnline },
        })
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load devices',
        })
      }
    },

    async selectDevice(deviceId: string) {
      const siteId = get().selectedSiteId
      const session = useAuthStore.getState().session
      if (!siteId) return

      set({ selectedDeviceId: deviceId, loading: true, error: null })
      try {
        let device = get().devices.find((d) => d.id === deviceId)
        try {
          const fresh = await api.getDevice(siteId, deviceId)
          // Never let metadata-only payloads wipe known switch/online.
          device = {
            ...device,
            ...fresh,
            power_on: fresh.power_on ?? device?.power_on,
            switch_1: fresh.switch_1 ?? device?.switch_1,
            online: fresh.online ?? device?.online,
          }
        } catch {
          // keep nested device if detail fetch fails
        }
        if (!device) throw new Error('Device not found')

        const resolvedPower = resolvePowerOn(device)

        set((state) => {
          const exists = state.devices.some((d) => d.id === deviceId)
          const devices = exists
            ? state.devices.map((d) => (d.id === deviceId ? { ...d, ...device } : d))
            : [...state.devices, device!]
          return {
            devices,
            loading: false,
            livePower: {
              ...state.livePower,
              [deviceId]:
                resolvedPower ?? state.livePower[deviceId] ?? false,
            },
            liveOnline: {
              ...state.liveOnline,
              [deviceId]: device!.online ?? state.liveOnline[deviceId] ?? false,
            },
          }
        })

        if (session) {
          mqttClient.connect(String(session.user.id), session.jwt)
          mqttClient.subscribeSite(siteId, deviceId)
        }

        await get().refreshTimers()
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load device',
        })
      }
    },

    async refreshTimers() {
      const deviceId = get().selectedDeviceId
      if (!deviceId) return

      set({ loading: true, error: null })
      try {
        const timers = await api.getTimers(deviceId)
        set({ timers, loading: false })
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load timers',
        })
      }
    },

    async syncLiveStatus() {
      const siteId = get().selectedSiteId
      const deviceId = get().selectedDeviceId
      if (!siteId || !deviceId || get().powerCommandPending) return

      try {
        const [fresh, stats] = await Promise.all([
          api.getDevice(siteId, deviceId),
          api.getDeviceLastUsageStats(deviceId).catch(() => null),
        ])
        if (
          get().selectedDeviceId !== deviceId ||
          get().powerCommandPending
        ) {
          return
        }

        const resolved = resolvePowerOn(fresh, stats)
        const online = fresh.online
        const prevPower = get().livePower[deviceId]
        const prevOnline = get().liveOnline[deviceId]
        const inCooldown = Date.now() < get().powerSyncCooldownUntil

        // Do not invent "off" when the cloud omitted switch fields.
        const nextPower = inCooldown
          ? (prevPower ?? resolved)
          : (resolved ?? prevPower)
        const nextOnline = online ?? prevOnline

        if (stats) {
          useUsageStore.getState().recordSample({
            deviceId,
            powerOn: nextPower ?? prevPower ?? false,
            voltage: stats.volt,
            current: stats.amper,
            powerW: stats.watt,
          })
        }

        const powerChanged =
          nextPower !== undefined && prevPower !== nextPower
        const onlineChanged =
          nextOnline !== undefined && prevOnline !== nextOnline
        if (!powerChanged && !onlineChanged) {
          return
        }

        set((state) => ({
          livePower: powerChanged
            ? { ...state.livePower, [deviceId]: nextPower! }
            : state.livePower,
          liveOnline: onlineChanged
            ? { ...state.liveOnline, [deviceId]: nextOnline! }
            : state.liveOnline,
          devices: state.devices.map((d) =>
            d.id === deviceId
              ? {
                  ...d,
                  ...fresh,
                  power_on: nextPower ?? d.power_on,
                  switch_1: nextPower ?? d.switch_1,
                  online: nextOnline ?? d.online,
                }
              : d,
          ),
        }))

        if (
          !inCooldown &&
          nextPower !== undefined &&
          prevPower !== undefined &&
          prevPower !== nextPower
        ) {
          const device = get().devices.find((d) => d.id === deviceId)
          useUsageStore.getState().recordPowerChange({
            deviceId,
            deviceName: device?.name ?? fresh.name,
            siteId: get().selectedSiteId ?? device?.site_id ?? fresh.site_id,
            powerOn: nextPower,
            source: 'cloud',
            voltage: stats?.volt,
            current: stats?.amper,
            powerW: stats?.watt,
          })
        }
      } catch {
        // Silent — UI keeps last known state; next tick retries.
      }
    },

    async togglePower(powerOn?: boolean) {
      const deviceId = get().selectedDeviceId
      if (!deviceId) return

      const current =
        get().livePower[deviceId] ??
        get().devices.find((d) => d.id === deviceId)?.power_on ??
        get().devices.find((d) => d.id === deviceId)?.switch_1 ??
        false
      const next = powerOn ?? !current

      set({ loading: true, error: null, powerCommandPending: true })
      // Optimistic UI — cloud response for toggle_switches can lag
      set((state) => ({
        livePower: { ...state.livePower, [deviceId]: next },
        devices: state.devices.map((d) =>
          d.id === deviceId
            ? { ...d, power_on: next, switch_1: next }
            : d,
        ),
      }))

      try {
        const updated = await api.setPower(deviceId, next)
        const device = get().devices.find((d) => d.id === deviceId)
        const electrical = useUsageStore.getState().liveElectrical[deviceId]
        useUsageStore.getState().recordPowerChange({
          deviceId,
          deviceName: device?.name ?? updated.name,
          siteId: get().selectedSiteId ?? device?.site_id,
          powerOn: next,
          source: 'manual',
          voltage: electrical?.voltage,
          current: electrical?.current,
          powerW: electrical?.powerW,
        })
        set((state) => ({
          loading: false,
          powerCommandPending: false,
          powerSyncCooldownUntil: Date.now() + POWER_SYNC_COOLDOWN_MS,
          livePower: { ...state.livePower, [deviceId]: next },
          devices: state.devices.map((d) =>
            d.id === deviceId
              ? { ...d, ...updated, power_on: next, switch_1: next }
              : d,
          ),
        }))
      } catch (err) {
        set((state) => ({
          livePower: { ...state.livePower, [deviceId]: current },
          devices: state.devices.map((d) =>
            d.id === deviceId
              ? { ...d, power_on: current, switch_1: current }
              : d,
          ),
        }))
        set({
          loading: false,
          powerCommandPending: false,
          error: err instanceof Error ? err.message : 'Failed to set power',
        })
      }
    },

    async deleteTimer(timerId: number) {
      const deviceId = get().selectedDeviceId
      if (!deviceId) return

      set({ loading: true, error: null })
      try {
        await api.deleteTimer(deviceId, timerId)
        set((state) => ({
          timers: state.timers.filter((t) => t.id !== timerId),
          loading: false,
        }))
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to delete timer',
        })
      }
    },

    async setTimerEnabled(timerId: number, enabled: boolean) {
      const deviceId = get().selectedDeviceId
      if (!deviceId) return

      const existing = get().timers.find((t) => t.id === timerId)
      if (!existing) return

      set({ loading: true, error: null })
      try {
        const { id: _id, ...rest } = existing
        await api.updateTimer(deviceId, timerId, { ...rest, is_enabled: enabled })
        set((state) => ({
          loading: false,
          timers: state.timers.map((t) =>
            t.id === timerId ? { ...t, is_enabled: enabled } : t,
          ),
        }))
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to update timer',
        })
      }
    },

    async createTimer(input: CreateTimerInput) {
      const deviceId = get().selectedDeviceId
      if (!deviceId) return

      set({ loading: true, error: null })
      try {
        const payloads = buildCreateTimerPayloads(input)
        for (const payload of payloads) {
          await api.createTimer(deviceId, payload)
        }
        const timers = await api.getTimers(deviceId)
        set({ timers, loading: false })
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to create timer',
        })
        throw err
      }
    },
  }
    },
    {
      name: 'smartdood-device-selection',
      partialize: (state) => ({
        selectedSiteId: state.selectedSiteId,
        selectedDeviceId: state.selectedDeviceId,
      }),
    },
  ),
)
