import { normalizeDevice } from '../lib/normalizeDevice.ts'
import type {
  AppToken,
  Device,
  DeviceResponse,
  DeviceWrapper,
  FutureAction,
  Site,
  SiteResponse,
  Timer,
  TimerRequest,
  User,
  UserJwtToken,
} from '../types/api.ts'
import { http } from './http.ts'

export type RegisterCustomerInput = {
  mobile: string
  name: string
  email: string
}

function mapSite(raw: Site & { devices?: unknown[] }): Site {
  const devices = Array.isArray(raw.devices)
    ? raw.devices.map((d) => normalizeDevice(d as Record<string, unknown>))
    : undefined
  return {
    id: String(raw.id),
    name: raw.name ?? '',
    city: raw.city,
    street_name: raw.street_name,
    street_number: raw.street_number,
    country: raw.country,
    image_id: raw.image_id,
    devices,
  }
}

function normalizeSites(payload: SiteResponse | Site[]): Site[] {
  if (Array.isArray(payload)) {
    return payload.map((s) => mapSite(s))
  }
  if (payload.sites?.length) {
    return payload.sites.map((s) => mapSite(s))
  }
  if (payload.id) {
    return [mapSite(payload as Site)]
  }
  return []
}

function normalizeDevices(
  payload: DeviceResponse | Device[] | DeviceWrapper | Device | Record<string, unknown>,
): Device[] {
  if (Array.isArray(payload)) {
    return payload.map((d) =>
      normalizeDevice(d as unknown as Record<string, unknown>),
    )
  }
  if ('devices' in payload && Array.isArray(payload.devices)) {
    return payload.devices.map((d) =>
      normalizeDevice(d as unknown as Record<string, unknown>),
    )
  }
  if ('device' in payload && payload.device) {
    return [normalizeDevice(payload.device as unknown as Record<string, unknown>)]
  }
  if ('id' in payload) {
    return [normalizeDevice(payload as Record<string, unknown>)]
  }
  return []
}

function normalizeTimers(payload: Timer[] | { timers?: Timer[] }): Timer[] {
  if (Array.isArray(payload)) {
    return payload
  }
  return payload.timers ?? []
}

export async function getAppToken(): Promise<string> {
  const { data } = await http.get<AppToken>('api/v1/apps/token')
  return data.token
}

export async function sendLoginCode(code: string): Promise<UserJwtToken> {
  const { data } = await http.post<UserJwtToken>('api/v1/users/login/code', {
    user: { code },
  })
  return data
}

export async function registerCustomer(input: RegisterCustomerInput): Promise<unknown> {
  const { data } = await http.post('api/v1/customers', {
    customer: input,
  })
  return data
}

export async function getProfile(): Promise<User> {
  const { data } = await http.get<User>('api/v1/users/profile')
  return data
}

export async function getSites(userId: string, withShared = false): Promise<Site[]> {
  const { data } = await http.get<SiteResponse | Site[]>(
    `api/v1/users/${encodeURIComponent(userId)}/sites`,
    { params: { shared: withShared } },
  )
  return normalizeSites(data)
}

export async function getSiteDevices(siteId: string): Promise<Device[]> {
  const { data } = await http.get<DeviceResponse | Device[]>(
    `api/v1/sites/${encodeURIComponent(siteId)}/devices`,
  )
  return normalizeDevices(data)
}

export async function getDevice(_siteId: string, deviceId: string): Promise<Device> {
  // Live API: GET …/sites/{site}/devices/{id} → 405.
  // Working route from APK + probe: GET api/v1/devices/find/{device_id}
  const { data } = await http.get<DeviceWrapper | Device | Record<string, unknown>>(
    `api/v1/devices/find/${encodeURIComponent(deviceId)}`,
  )
  const list = normalizeDevices(data)
  const device = list[0]
  if (!device) {
    throw new Error('Device not found')
  }
  return device
}

/**
 * Boiler / smart-switch control.
 * `/power` is 404 on current cloud for these devices; official app uses toggle_switches.
 */
export async function setPower(deviceId: string, powerOn: boolean): Promise<Device> {
  const { data } = await http.post<Device | Record<string, unknown>>(
    `api/v1/devices/${encodeURIComponent(deviceId)}/toggle_switches`,
    {
      switch_1: powerOn,
      switch_2: false,
      switch_3: false,
    },
  )
  const normalized = normalizeDevices(data)[0]
  if (!normalized) {
    return {
      id: deviceId,
      name: 'מכשיר',
      power_on: powerOn,
      switch_1: powerOn,
    }
  }
  // Response can lag; force requested switch state for UI.
  return {
    ...normalized,
    power_on: powerOn,
    switch_1: powerOn,
    online: normalized.online ?? true,
  }
}

export async function getTimers(deviceId: string): Promise<Timer[]> {
  const { data } = await http.get<Timer[] | { timers?: Timer[] }>(
    `api/v1/devices/${encodeURIComponent(deviceId)}/timers`,
  )
  return normalizeTimers(data)
}

export async function createTimer(deviceId: string, timer: TimerRequest['timer']): Promise<void> {
  await http.post(`api/v1/devices/${encodeURIComponent(deviceId)}/timers`, {
    timer,
  } satisfies TimerRequest)
}

export async function updateTimer(
  deviceId: string,
  timerId: number,
  timer: TimerRequest['timer'],
): Promise<void> {
  await http.put(
    `api/v1/devices/${encodeURIComponent(deviceId)}/timers/${encodeURIComponent(String(timerId))}`,
    { timer } satisfies TimerRequest,
  )
}

export async function deleteTimer(deviceId: string, timerId: number): Promise<void> {
  await http.delete(
    `api/v1/devices/${encodeURIComponent(deviceId)}/timers/${encodeURIComponent(String(timerId))}`,
  )
}

export async function getNextAction(deviceId: string): Promise<FutureAction> {
  const { data } = await http.get<FutureAction>(
    `api/v1/devices/${encodeURIComponent(deviceId)}/next_action`,
  )
  return data
}