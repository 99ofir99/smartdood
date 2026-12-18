import type { Device } from '../types/api.ts'
import { asOptionalBoolean } from './devicePower.ts'

/** Map API device fields (is_online, etc.) into our Device shape. */
export function normalizeDevice(raw: Record<string, unknown>): Device {
  const id = String(raw.id ?? raw.identifier ?? '')
  const online =
    asOptionalBoolean(raw.online) ?? asOptionalBoolean(raw.is_online)
  const switch1 = asOptionalBoolean(raw.switch_1)
  const powerOn = asOptionalBoolean(raw.power_on) ?? switch1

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
    power_on: powerOn,
    switch_1: switch1,
    switch_2: asOptionalBoolean(raw.switch_2),
    switch_3: asOptionalBoolean(raw.switch_3),
  }
}
