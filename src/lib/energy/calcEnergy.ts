import { DEFAULT_BOILER_WATTS, DEFAULT_MAINS_VOLTAGE } from './defaults.ts'
import type {
  CostBreakdown,
  EnergySample,
  PowerEvent,
  ResolvedTariff,
  UsageRun,
  UsageTotals,
} from '../../types/usage.ts'

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

/** Instantaneous watts from MQTT fields or V×I. */
export function resolveInstantWatts(input: {
  powerW?: number
  voltage?: number
  current?: number
  fallbackWatts?: number
}): { watts: number; estimated: boolean } {
  if (input.powerW != null && Number.isFinite(input.powerW) && input.powerW > 0) {
    return { watts: input.powerW, estimated: false }
  }
  if (
    input.voltage != null &&
    input.current != null &&
    Number.isFinite(input.voltage) &&
    Number.isFinite(input.current) &&
    input.voltage > 0 &&
    input.current > 0
  ) {
    return { watts: input.voltage * input.current, estimated: false }
  }
  if (
    input.current != null &&
    Number.isFinite(input.current) &&
    input.current > 0
  ) {
    return {
      watts: DEFAULT_MAINS_VOLTAGE * input.current,
      estimated: true,
    }
  }
  return {
    watts: input.fallbackWatts ?? DEFAULT_BOILER_WATTS,
    estimated: true,
  }
}

/**
 * Trapezoidal integration of power samples over [start, end].
 * Samples outside the window are ignored; edges use nearest in-window point.
 */
export function integrateSamplesKwh(
  samples: EnergySample[],
  startedAt: number,
  endedAt: number,
  fallbackWatts: number = DEFAULT_BOILER_WATTS,
): { kwh: number; avgPowerW: number | null; estimated: boolean; sampleCount: number } {
  const window = samples
    .filter((s) => s.at >= startedAt && s.at <= endedAt && s.powerOn)
    .sort((a, b) => a.at - b.at)

  if (window.length === 0) {
    const hours = Math.max(0, endedAt - startedAt) / 3_600_000
    return {
      kwh: (fallbackWatts * hours) / 1000,
      avgPowerW: null,
      estimated: true,
      sampleCount: 0,
    }
  }

  let joules = 0
  let estimated = false
  const powers: number[] = []

  for (let i = 0; i < window.length - 1; i++) {
    const a = window[i]
    const b = window[i + 1]
    const wa = resolveInstantWatts({
      powerW: a.powerW,
      voltage: a.voltage,
      current: a.current,
      fallbackWatts,
    })
    const wb = resolveInstantWatts({
      powerW: b.powerW,
      voltage: b.voltage,
      current: b.current,
      fallbackWatts,
    })
    estimated = estimated || wa.estimated || wb.estimated
    powers.push(wa.watts, wb.watts)
    const dtSec = Math.max(0, (b.at - a.at) / 1000)
    joules += ((wa.watts + wb.watts) / 2) * dtSec
  }

  // Lead-in / trail-out to run boundaries with nearest sample power
  const first = window[0]
  const last = window[window.length - 1]
  const firstW = resolveInstantWatts({
    powerW: first.powerW,
    voltage: first.voltage,
    current: first.current,
    fallbackWatts,
  })
  const lastW = resolveInstantWatts({
    powerW: last.powerW,
    voltage: last.voltage,
    current: last.current,
    fallbackWatts,
  })
  estimated = estimated || firstW.estimated || lastW.estimated
  if (first.at > startedAt) {
    joules += firstW.watts * ((first.at - startedAt) / 1000)
  }
  if (last.at < endedAt) {
    joules += lastW.watts * ((endedAt - last.at) / 1000)
  }

  if (window.length === 1) {
    joules = firstW.watts * (Math.max(0, endedAt - startedAt) / 1000)
    powers.push(firstW.watts)
  }

  const avgPowerW =
    powers.length > 0
      ? powers.reduce((sum, w) => sum + w, 0) / powers.length
      : firstW.watts

  return {
    kwh: joules / 3_600_000,
    avgPowerW,
    estimated,
    sampleCount: window.length,
  }
}

export function averageField(
  samples: EnergySample[],
  field: 'voltage' | 'current',
): number | null {
  const values = samples
    .map((s) => s[field])
    .filter((v): v is number => v != null && Number.isFinite(v) && v > 0)
  if (values.length === 0) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function buildRunsFromEvents(
  events: PowerEvent[],
  samples: EnergySample[],
  options?: {
    deviceId?: string
    now?: number
    fallbackWatts?: number
  },
): UsageRun[] {
  const now = options?.now ?? Date.now()
  const fallbackWatts = options?.fallbackWatts ?? DEFAULT_BOILER_WATTS
  const filtered = events
    .filter((e) => (options?.deviceId ? e.deviceId === options.deviceId : true))
    .sort((a, b) => a.at - b.at)

  const runs: UsageRun[] = []
  let open: PowerEvent | null = null

  for (const event of filtered) {
    if (event.powerOn) {
      if (!open) open = event
      continue
    }
    if (!open) continue

    const deviceSamples = samples.filter((s) => s.deviceId === open!.deviceId)
    const integrated = integrateSamplesKwh(
      deviceSamples,
      open.at,
      event.at,
      fallbackWatts,
    )
    const runSamples = deviceSamples.filter(
      (s) => s.at >= open!.at && s.at <= event.at,
    )

    runs.push({
      id: newId(),
      deviceId: open.deviceId,
      deviceName: open.deviceName,
      siteId: open.siteId,
      startedAt: open.at,
      endedAt: event.at,
      sourceStart: open.source,
      sourceEnd: event.source,
      energyKwh: integrated.kwh,
      avgPowerW: integrated.avgPowerW,
      avgVoltage: averageField(runSamples, 'voltage'),
      avgCurrent: averageField(runSamples, 'current'),
      sampleCount: integrated.sampleCount,
      estimated: integrated.estimated,
    })
    open = null
  }

  if (open) {
    const deviceSamples = samples.filter((s) => s.deviceId === open!.deviceId)
    const integrated = integrateSamplesKwh(
      deviceSamples,
      open.at,
      now,
      fallbackWatts,
    )
    const runSamples = deviceSamples.filter(
      (s) => s.at >= open!.at && s.at <= now,
    )
    runs.push({
      id: newId(),
      deviceId: open.deviceId,
      deviceName: open.deviceName,
      siteId: open.siteId,
      startedAt: open.at,
      endedAt: null,
      sourceStart: open.source,
      energyKwh: integrated.kwh,
      avgPowerW: integrated.avgPowerW,
      avgVoltage: averageField(runSamples, 'voltage'),
      avgCurrent: averageField(runSamples, 'current'),
      sampleCount: integrated.sampleCount,
      estimated: integrated.estimated,
    })
  }

  return runs
}

export function summarizeRuns(runs: UsageRun[], now = Date.now()): UsageTotals {
  if (runs.length === 0) {
    return {
      runCount: 0,
      totalOnMs: 0,
      totalEnergyKwh: 0,
      avgRunMs: 0,
      estimatedShare: 0,
    }
  }

  let totalOnMs = 0
  let totalEnergyKwh = 0
  let estimatedCount = 0

  for (const run of runs) {
    const end = run.endedAt ?? now
    totalOnMs += Math.max(0, end - run.startedAt)
    totalEnergyKwh += run.energyKwh
    if (run.estimated) estimatedCount += 1
  }

  return {
    runCount: runs.length,
    totalOnMs,
    totalEnergyKwh,
    avgRunMs: totalOnMs / runs.length,
    estimatedShare: estimatedCount / runs.length,
  }
}

export function costForEnergy(
  energyKwh: number,
  tariff: ResolvedTariff,
  method: CostBreakdown['method'] = 'mixed',
): CostBreakdown {
  const costExclVat = energyKwh * tariff.rateExclVatPerKwh
  const costInclVat = energyKwh * tariff.rateInclVatPerKwh
  return {
    energyKwh,
    costExclVat,
    vatAmount: costInclVat - costExclVat,
    costInclVat,
    rateInclVatPerKwh: tariff.rateInclVatPerKwh,
    tariff,
    method,
  }
}

export function filterByRange<T extends { startedAt?: number; at?: number }>(
  items: T[],
  fromMs: number | null,
  toMs: number | null,
  getAt: (item: T) => number,
): T[] {
  return items.filter((item) => {
    const at = getAt(item)
    if (fromMs != null && at < fromMs) return false
    if (toMs != null && at > toMs) return false
    return true
  })
}

export function formatDurationHe(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60_000))
  const hours = Math.floor(totalMin / 60)
  const minutes = totalMin % 60
  if (hours === 0) return `${minutes} דק׳`
  if (minutes === 0) return `${hours} שע׳`
  return `${hours} שע׳ ${minutes} דק׳`
}

export function formatKwh(kwh: number): string {
  if (kwh < 0.01) return `${(kwh * 1000).toFixed(0)} וואט־שעה`
  if (kwh < 1) return `${kwh.toFixed(3)} קוט״ש`
  return `${kwh.toFixed(2)} קוט״ש`
}

export function formatMoney(amount: number, symbol: string): string {
  const abs = Math.abs(amount)
  const formatted =
    abs < 0.01 ? abs.toFixed(4) : abs < 1 ? abs.toFixed(3) : abs.toFixed(2)
  return `${symbol}${formatted}`
}
