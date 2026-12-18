export type AppToken = {
  token: string
  exp?: number
}

export type UserJwtToken = {
  jwt: string
  user: User
}

export type User = {
  id: string
  name?: string
  email?: string
  mobile?: string
  uuid?: string
}

export type Site = {
  id: string
  name: string
  city?: string
  street_name?: string
  street_number?: string
  country?: string
  image_id?: number
  /** Owner user id from API — differs from the signed-in user for shared sites. */
  user_id?: string
  /** True when this site came from shared inventory, not the user's own homes. */
  shared?: boolean
  /** Present when sites payload nests devices (common on getSites). */
  devices?: Device[]
}

/** Cloud ON interval from GET …/devices/{id}/actions (any trigger source). */
export type DeviceActionRun = {
  device_id: string
  switch_position: number
  on_ts: number
  off_ts: number
  duration: number
}

export type HistoryActionType = 'action' | 'normal' | 'pattern' | 'recurring' | string

/** Cloud power event from GET …/devices/{id}/actions_history. */
export type DeviceHistoryAction = {
  ts: number
  created_by?: string
  performed_by?: string
  switches_position?: number[]
  is_on?: boolean
  action_type?: HistoryActionType
  timer_id?: number
  value?: string
}

export type DeviceKwhItem = {
  date: number
  usage: number
}

export type DeviceKwhResponse = {
  kwh?: {
    oldData?: DeviceKwhItem[]
    newData?: DeviceKwhItem[]
  }
}

export type DeviceUsageStats = {
  volt?: number
  amper?: number
  watt?: number
  kwh?: number
}

export type SiteResponse = {
  sites?: Site[]
} & Partial<Site>

export type Device = {
  id: string
  name: string
  site_id?: string
  product_id?: number
  icon_id?: number
  max_on_min?: number
  location?: string
  switch_1_name?: string
  switch_2_name?: string
  switch_3_name?: string
  online?: boolean
  power_on?: boolean
  switch_1?: boolean
  switch_2?: boolean
  switch_3?: boolean
}

export type DeviceResponse = {
  devices?: Device[]
}

export type DeviceWrapper = {
  device?: Device
}

export type TimerKind = 'normal' | 'recurring' | 'pattern' | 'off_on'

export type TimerDetail = {
  on_time?: string
  off_time?: string
  from_date?: number | string
  to_date?: number | string
  days?: number[] | string[]
  switch_1?: boolean
  switch_2?: boolean
  switch_3?: boolean
  start_period?: string
  stop_period?: string
  on_minutes?: number
  off_minutes?: number
}

export type Timer = {
  id: number
  name?: string
  is_enabled?: boolean
  timer_kind?: TimerKind
  timer_detail?: TimerDetail
}

export type TimerRequest = {
  timer: Omit<Timer, 'id'> & { id?: number | null }
}

export type PowerRequest = {
  power_on: boolean
}

export type FutureAction = {
  ts?: number
  created_by?: string
  switch_1?: boolean
  switch_2?: boolean
  switch_3?: boolean
}

export type MqttPowerPayload = {
  t?: number
  switch_on?: boolean
  switch_1?: boolean
  switch_2?: boolean
  switch_3?: boolean
  current?: number
  power?: number
  voltage?: number
}

export type MqttOnlinePayload = {
  t?: number
  devKey?: string
  online?: boolean
}

export type AuthSession = {
  appToken: string
  jwt: string
  user: User
}
