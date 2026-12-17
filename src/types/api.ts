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
  /** Present when sites payload nests devices (common on getSites). */
  devices?: Device[]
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
