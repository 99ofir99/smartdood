/** Usage telemetry — prefer cloud actions; local MQTT/manual as live fallback. */

export type PowerEventSource =
  | 'manual'
  | 'mqtt'
  | 'bootstrap'
  | 'schedule'
  | 'cloud'
  | 'action'
  | 'normal'
  | 'pattern'
  | 'recurring'

export type PowerEvent = {
  id: string
  deviceId: string
  deviceName?: string
  siteId?: string
  at: number
  powerOn: boolean
  source: PowerEventSource
  voltage?: number
  current?: number
  powerW?: number
}

export type EnergySample = {
  id: string
  deviceId: string
  at: number
  /** Instantaneous power in watts when known. */
  powerW?: number
  voltage?: number
  current?: number
  powerOn: boolean
}

/** One continuous ON interval, closed when OFF is recorded (or still open). */
export type UsageRun = {
  id: string
  deviceId: string
  deviceName?: string
  siteId?: string
  startedAt: number
  endedAt: number | null
  sourceStart: PowerEventSource
  sourceEnd?: PowerEventSource
  /** Prefer sample integration; fall back to rated watts × duration. */
  energyKwh: number
  avgPowerW: number | null
  avgVoltage: number | null
  avgCurrent: number | null
  sampleCount: number
  estimated: boolean
}

export type UsageTotals = {
  runCount: number
  totalOnMs: number
  totalEnergyKwh: number
  avgRunMs: number
  estimatedShare: number
}

export type TariffPlan = 'residential_uniform' | 'tou_low_voltage'

export type ResolvedTariff = {
  countryCode: string
  countryName: string
  currency: string
  currencySymbol: string
  plan: TariffPlan
  /** Energy rate including VAT, in currency units per kWh. */
  rateInclVatPerKwh: number
  /** Energy rate excluding VAT. */
  rateExclVatPerKwh: number
  vatRate: number
  /** Human label, e.g. IEC residential. */
  label: string
  /** Effective-from ISO date of the active band. */
  effectiveFrom: string
  sourceNote: string
  locationSource: 'site' | 'geolocation' | 'locale' | 'default'
  locationLabel: string
}

export type CostBreakdown = {
  energyKwh: number
  costExclVat: number
  vatAmount: number
  costInclVat: number
  rateInclVatPerKwh: number
  tariff: ResolvedTariff
  method: 'samples' | 'rated' | 'mixed'
}
