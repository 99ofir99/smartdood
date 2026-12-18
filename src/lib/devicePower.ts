import type { Device, DeviceUsageStats } from '../types/api.ts'

/** Watts above this mean the element is drawing — treat as ON even if switch lags. */
const LIVE_WATT_ON_THRESHOLD = 40

/** Coerce API switch/online flags (boolean, 0/1, "true"/"false"). */
export function asOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value
  if (value === 1 || value === '1' || value === 'true') return true
  if (value === 0 || value === '0' || value === 'false') return false
  return undefined
}

/**
 * Resolve heater power from cloud fields.
 * Prefer explicit switch state; when wattage is clearly high, force ON
 * (sites list can lag a few seconds behind the meter).
 */
export function resolvePowerOn(
  device: Pick<Device, 'power_on' | 'switch_1'> | null | undefined,
  stats?: DeviceUsageStats | null,
): boolean | undefined {
  const fromSwitch = device?.power_on ?? device?.switch_1
  const watts = stats?.watt
  if (typeof watts === 'number' && Number.isFinite(watts) && watts >= LIVE_WATT_ON_THRESHOLD) {
    return true
  }
  if (typeof fromSwitch === 'boolean') return fromSwitch
  return undefined
}
