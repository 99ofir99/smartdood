import type {
  DeviceActionRun,
  DeviceHistoryAction,
  DeviceKwhItem,
} from '../../types/api.ts'
import type {
  PowerEvent,
  PowerEventSource,
  UsageRun,
} from '../../types/usage.ts'
import { buildRunsFromEvents } from './calcEnergy.ts'
import { DEFAULT_BOILER_WATTS } from './defaults.ts'

function secToMs(sec: number): number {
  // Cloud timestamps are unix seconds; tolerate ms if already large.
  return sec > 1e12 ? sec : sec * 1000
}

/**
 * Cloud history often sets is_on=true for every row.
 * Real on/off is in switches_position: [1]=ON, [] / [0]=OFF.
 */
export function resolveHistoryPowerOn(action: DeviceHistoryAction): boolean {
  if (Array.isArray(action.switches_position)) {
    return (action.switches_position[0] ?? 0) > 0
  }
  if (typeof action.is_on === 'boolean') return action.is_on
  return false
}

export function mapCreatedByToSource(
  createdBy?: string,
  actionType?: string,
  timerId?: number,
): PowerEventSource {
  const label = (createdBy ?? '').toLowerCase()
  if (
    label.includes('timer') ||
    timerId != null ||
    actionType === 'normal' ||
    actionType === 'recurring' ||
    actionType === 'pattern'
  ) {
    return 'schedule'
  }
  if (label.includes('physical') || label.includes('remote') || label.includes('button')) {
    return 'manual'
  }
  if (actionType === 'action') return 'action'
  if (actionType) return actionType as PowerEventSource
  return 'cloud'
}

/** Map cloud ON intervals → UsageRun (energy from duration × rated unless kWh known). */
export function runsFromCloudActions(
  actions: DeviceActionRun[],
  options?: {
    deviceId?: string
    deviceName?: string
    siteId?: string
    now?: number
    fallbackWatts?: number
    energyByRun?: Map<string, number>
  },
): UsageRun[] {
  const now = options?.now ?? Date.now()
  const fallbackWatts = options?.fallbackWatts ?? DEFAULT_BOILER_WATTS
  const deviceId = options?.deviceId

  return actions
    .filter((a) => (deviceId ? a.device_id === deviceId : true))
    .map((a) => {
      const startedAt = secToMs(a.on_ts)
      const offMs = a.off_ts > 0 ? secToMs(a.off_ts) : null
      const endedAt = offMs != null && offMs > startedAt ? offMs : null

      const endForEnergy = endedAt ?? now
      const hours = Math.max(0, endForEnergy - startedAt) / 3_600_000
      const key = `${a.device_id}:${a.on_ts}`
      const fromMeter = options?.energyByRun?.get(key)
      const energyKwh =
        fromMeter != null && fromMeter >= 0
          ? fromMeter
          : (fallbackWatts * hours) / 1000

      return {
        id: key,
        deviceId: a.device_id,
        deviceName: options?.deviceName,
        siteId: options?.siteId,
        startedAt,
        endedAt,
        sourceStart: 'cloud' as PowerEventSource,
        energyKwh,
        avgPowerW: fromMeter != null ? null : fallbackWatts,
        avgVoltage: null,
        avgCurrent: null,
        sampleCount: 0,
        estimated: fromMeter == null,
      } satisfies UsageRun
    })
    .sort((a, b) => b.startedAt - a.startedAt)
}

export function eventsFromCloudHistory(
  actions: DeviceHistoryAction[],
  options?: {
    deviceId: string
    deviceName?: string
    siteId?: string
  },
): PowerEvent[] {
  if (!options?.deviceId) return []

  return actions
    .map((a) => {
      const powerOn = resolveHistoryPowerOn(a)
      return {
        id: `cloud-${a.ts}-${powerOn ? 'on' : 'off'}`,
        deviceId: options.deviceId,
        deviceName: options.deviceName,
        siteId: options.siteId,
        at: secToMs(a.ts),
        powerOn,
        source: mapCreatedByToSource(a.created_by, a.action_type, a.timer_id),
      } satisfies PowerEvent
    })
    .sort((a, b) => a.at - b.at)
}

/** Prefer /actions when present; otherwise pair ON/OFF from actions_history. */
export function runsFromCloudHistory(
  history: DeviceHistoryAction[],
  options?: {
    deviceId: string
    deviceName?: string
    siteId?: string
    now?: number
    fallbackWatts?: number
  },
): UsageRun[] {
  if (!options?.deviceId) return []
  const events = eventsFromCloudHistory(history, options)
  return buildRunsFromEvents(events, [], {
    deviceId: options.deviceId,
    now: options.now,
    fallbackWatts: options.fallbackWatts,
  }).map((run) => ({
    ...run,
    deviceName: options.deviceName ?? run.deviceName,
    siteId: options.siteId ?? run.siteId,
  }))
}

export function sumKwhInRange(
  items: DeviceKwhItem[],
  fromMs: number | null,
  toMs: number | null = Date.now(),
): number {
  return items.reduce((sum, item) => {
    const at = secToMs(item.date)
    if (fromMs != null && at < fromMs) return sum
    if (toMs != null && at > toMs) return sum
    return sum + (Number.isFinite(item.usage) ? item.usage : 0)
  }, 0)
}

export function kwhItemsToDayMap(
  items: DeviceKwhItem[],
): Map<string, number> {
  const map = new Map<string, number>()
  for (const item of items) {
    const d = new Date(secToMs(item.date))
    const key = d.toISOString().slice(0, 10)
    map.set(key, (map.get(key) ?? 0) + item.usage)
  }
  return map
}
