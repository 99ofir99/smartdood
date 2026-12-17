import type { Device } from '../types/api.ts'

/** Map API device fields (is_online, etc.) into our Device shape. */
export function normalizeDevice(raw: Record<string, unknown>): Device {
  const id = String(raw.id ?? raw.identifier ?? '')
  const online =
    typeof raw.online === 'boolean'
      ? raw.online
      : typeof raw.is_online === 'boolean'
        ? raw.is_online
        : undefined
  const switch1 = typeof raw.switch_1 === 'boolean' ? raw.switch_1 : undefined

  return {
    id,
    name: String(raw.name ?? 'מכשיר'),
    site_id: raw.site_id != null ? String(raw.site_id) : undefined,
    product_id:
      typeof raw.product_id === 'number'
        ? raw.product_id
        : raw.product_id != null
          ? Number(raw.product_id)
          : undefined,
    icon_id: typeof raw.icon_id === 'number' ? raw.icon_id : undefined,
    max_on_min: typeof raw.max_on_min === 'number' ? raw.max_on_min : undefined,
    location: raw.location != null ? String(raw.location) : undefined,
    switch_1_name:
      raw.switch_1_name != null ? String(raw.switch_1_name) : undefined,
    switch_2_name:
      raw.switch_2_name != null ? String(raw.switch_2_name) : undefined,
    switch_3_name:
      raw.switch_3_name != null ? String(raw.switch_3_name) : undefined,
    online,
    power_on: typeof raw.power_on === 'boolean' ? raw.power_on : switch1,
    switch_1: switch1,
    switch_2: typeof raw.switch_2 === 'boolean' ? raw.switch_2 : undefined,
    switch_3: typeof raw.switch_3 === 'boolean' ? raw.switch_3 : undefined,
  }
}
