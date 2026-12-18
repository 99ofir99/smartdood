import { normalizeDevice } from '../lib/normalizeDevice.ts'
import type {
  AppToken,
  Device,
  DeviceActionRun,
  DeviceHistoryAction,
  DeviceKwhItem,
  DeviceKwhResponse,
  DeviceResponse,
  DeviceUsageStats,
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

function mapSite(
  raw: Site & { devices?: unknown[]; user_id?: string; shared?: boolean },
  shared = false,
): Site {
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
    user_id: raw.user_id != null ? String(raw.user_id) : undefined,
    shared,
    devices,
  }
}

function normalizeSites(
  payload: SiteResponse | Site[],
  shared = false,
): Site[] {
  if (Array.isArray(payload)) {
    return payload.map((s) => mapSite(s, shared))
  }
  if (payload.sites?.length) {
    return payload.sites.map((s) => mapSite(s, shared))
  }
  if (payload.id) {
    return [mapSite(payload as Site, shared)]
  }
  return []
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

function normalizeActionRuns(payload: unknown): DeviceActionRun[] {
  const list = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === 'object' &&
        Array.isArray((payload as { actions?: unknown }).actions)
      ? (payload as { actions: unknown[] }).actions
      : []

  return list
    .map((raw) => {
      const row = raw as Record<string, unknown>
      const onTs = asNumber(row.on_ts)
      const offTs = asNumber(row.off_ts)
      const duration = asNumber(row.duration) ?? 0
      const deviceId = row.device_id != null ? String(row.device_id) : ''
      if (!deviceId || onTs == null) return null
      return {
        device_id: deviceId,
        switch_position: asNumber(row.switch_position) ?? 1,
        on_ts: onTs,
        off_ts: offTs ?? onTs + duration,
        duration,
      } satisfies DeviceActionRun
    })
    .filter((r): r is DeviceActionRun => r != null)
}

function normalizeHistoryActions(payload: unknown): DeviceHistoryAction[] {
  const list = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === 'object' &&
        Array.isArray((payload as { actions?: unknown }).actions)
      ? (payload as { actions: unknown[] }).actions
      : []

  const out: DeviceHistoryAction[] = []
  for (const raw of list) {
    const row = raw as Record<string, unknown>
    const ts = asNumber(row.ts)
    if (ts == null) continue
    const switches = Array.isArray(row.switches_position)
      ? row.switches_position
          .map((v) => asNumber(v))
          .filter((v): v is number => v != null)
      : undefined
    out.push({
      ts,
      created_by: row.created_by != null ? String(row.created_by) : undefined,
      performed_by:
        row.performed_by != null ? String(row.performed_by) : undefined,
      switches_position: switches,
      is_on: typeof row.is_on === 'boolean' ? row.is_on : undefined,
      action_type:
        row.action_type != null ? String(row.action_type) : undefined,
      timer_id: asNumber(row.timer_id) ?? undefined,
      value: row.value != null ? String(row.value) : undefined,
    })
  }
  return out
}

function isNotFound(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err != null &&
    'response' in err &&
    (err as { response?: { status?: number } }).response?.status === 404
  )
}

function normalizeKwhItems(items: unknown): DeviceKwhItem[] {
  if (!Array.isArray(items)) return []
  return items
    .map((raw) => {
      const row = raw as Record<string, unknown>
      const date = asNumber(row.date)
      const usage = asNumber(row.usage)
      if (date == null || usage == null) return null
      return { date, usage } satisfies DeviceKwhItem
    })
    .filter((r): r is DeviceKwhItem => r != null)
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
  return normalizeSites(data, withShared)
}

/**
 * Owned homes first, then shared sites (marked `shared: true`).
 * Shared sites are listed for manual pick — callers must not auto-open them.
 */
export async function getSitesPreferOwned(userId: string): Promise<Site[]> {
  const owned = await getSites(userId, false)
  const ownedIds = new Set(owned.map((s) => s.id))
  try {
    const withShared = await getSites(userId, true)
    const sharedOnly = withShared
      .filter((s) => !ownedIds.has(s.id))
      .map((s) => ({ ...s, shared: true }))
    return [...owned.map((s) => ({ ...s, shared: false })), ...sharedOnly]
  } catch {
    return owned.map((s) => ({ ...s, shared: false }))
  }
}

export async function getSiteDevices(siteId: string): Promise<Device[]> {
  const { data } = await http.get<DeviceResponse | Device[]>(
    `api/v1/sites/${encodeURIComponent(siteId)}/devices`,
  )
  return normalizeDevices(data)
}

export async function getDevice(siteId: string, deviceId: string): Promise<Device> {
  // `devices/find` omits live switch_1 / is_online — prefer site devices list.
  try {
    const fromSite = await getSiteDevices(siteId)
    const match = fromSite.find((d) => d.id === deviceId)
    if (match) return match
  } catch {
    // fall through to find
  }

  // Metadata-only fallback (name/product) — no live power fields.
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

/**
 * Completed ON intervals — 404 on many boiler SKUs; callers should fall back
 * to pairing events from actions_history.
 */
export async function getDeviceActions(deviceId: string): Promise<DeviceActionRun[]> {
  try {
    const { data } = await http.get<unknown>(
      `api/v1/devices/${encodeURIComponent(deviceId)}/actions`,
    )
    return normalizeActionRuns(data)
  } catch (err) {
    if (isNotFound(err)) return []
    throw err
  }
}

/** Individual on/off history entries with action source (timer kinds, manual). */
export async function getDeviceActionsHistory(
  deviceId: string,
): Promise<DeviceHistoryAction[]> {
  const { data } = await http.get<unknown>(
    `api/v1/devices/${encodeURIComponent(deviceId)}/actions_history`,
  )
  return normalizeHistoryActions(data)
}

/** Metered kWh buckets. `from`/`to` are unix seconds; `tz` is offset hours. */
export async function getDeviceKwh(
  deviceId: string,
  fromSec: number,
  toSec: number,
  tzHours = -new Date().getTimezoneOffset() / 60,
): Promise<DeviceKwhItem[]> {
  const { data } = await http.get<DeviceKwhResponse | { kwh?: DeviceKwhResponse['kwh'] }>(
    `api/v1/devices/${encodeURIComponent(deviceId)}/kwh`,
    {
      params: {
        from: Math.floor(fromSec),
        to: Math.floor(toSec),
        tz: Math.round(tzHours),
      },
    },
  )
  const wrapped = (data as DeviceKwhResponse)?.kwh ?? (data as { kwh?: DeviceKwhResponse['kwh'] }).kwh
  const oldData = normalizeKwhItems(wrapped?.oldData)
  const newData = normalizeKwhItems(wrapped?.newData)
  return [...oldData, ...newData].sort((a, b) => a.date - b.date)
}

export async function getDeviceLastUsageStats(
  deviceId: string,
): Promise<DeviceUsageStats> {
  const { data } = await http.get<DeviceUsageStats | { stats?: DeviceUsageStats }>(
    `api/v1/devices/${encodeURIComponent(deviceId)}/last_usage_stats`,
  )
  if (data && typeof data === 'object' && 'stats' in data && data.stats) {
    return data.stats
  }
  return (data as DeviceUsageStats) ?? {}
}