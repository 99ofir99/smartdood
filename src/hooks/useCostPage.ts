import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDeviceStore } from '../store/deviceStore.ts'
import { useUsageStore } from '../store/usageStore.ts'
import { detectLocation } from '../lib/energy/location.ts'
import { resolveTariff } from '../lib/energy/tariffs.ts'
import {
  summarizeRuns,
  costForEnergy,
  resolveInstantWatts,
} from '../lib/energy/calcEnergy.ts'
import { DEFAULT_BOILER_WATTS } from '../lib/energy/defaults.ts'
import type { ResolvedTariff } from '../types/usage.ts'
import type {
  DateRange,
  WhatIfInputs,
  WhatIfResult,
  CostPageState,
} from '../types/cost-ui.ts'
import { useCloudUsage } from './useCloudUsage.ts'
import { useEnsureDeviceSelection } from './useEnsureDeviceSelection.ts'
import * as api from '../api/smartgradeApi.ts'

function rangeStart(range: DateRange): number | null {
  if (range === 'all') return null
  const now = Date.now()
  if (range === 'today') {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  }
  if (range === '7d') return now - 7 * 24 * 60 * 60 * 1000
  if (range === '30d') return now - 30 * 24 * 60 * 60 * 1000
  return null
}

function computeWhatIfResult(
  inputs: WhatIfInputs,
  tariff: ResolvedTariff,
): WhatIfResult {
  let resolvedWatts = inputs.watts
  let derivedFromVI = false

  const v = inputs.voltage != null && inputs.voltage > 0 ? inputs.voltage : null
  const i = inputs.current != null && inputs.current > 0 ? inputs.current : null

  if (v !== null && i !== null) {
    resolvedWatts = v * i
    derivedFromVI = true
  } else if (i !== null) {
    const resolved = resolveInstantWatts({ current: inputs.current ?? undefined })
    resolvedWatts = resolved.watts
    derivedFromVI = true
  }

  const hours = Math.max(0, inputs.minutes) / 60
  const energyKwh = (resolvedWatts * hours) / 1000
  const costInclVat = energyKwh * tariff.rateInclVatPerKwh
  const costExclVat = energyKwh * tariff.rateExclVatPerKwh
  return {
    energyKwh,
    costInclVat,
    costExclVat,
    vatAmount: costInclVat - costExclVat,
    derivedFromVI,
  }
}

export function useCostPage() {
  useEnsureDeviceSelection()
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId)
  const sites = useDeviceStore((s) => s.sites)
  const selectedSiteId = useDeviceStore((s) => s.selectedSiteId)
  const devices = useDeviceStore((s) => s.devices)
  const liveElectrical = useUsageStore((s) => s.liveElectrical)

  const device = devices.find((d) => d.id === selectedDeviceId)

  const [range, setRange] = useState<DateRange>('30d')
  const [tariff, setTariff] = useState<ResolvedTariff | null>(null)
  const [locationLoading, setLocationLoading] = useState(true)
  const [ratedWatts, setRatedWatts] = useState(DEFAULT_BOILER_WATTS)
  const [whatIf, setWhatIf] = useState<WhatIfInputs>({
    minutes: 60,
    watts: DEFAULT_BOILER_WATTS,
  })

  const fromMs = useMemo(() => rangeStart(range), [range])

  const cloud = useCloudUsage(selectedDeviceId, {
    deviceName: device?.name,
    siteId: selectedSiteId,
    fromMs,
    // Rated watts for run estimates — keep stable default; live stats update separately.
    fallbackWatts: DEFAULT_BOILER_WATTS,
  })

  useEffect(() => {
    const site = sites.find((s) => s.id === selectedSiteId) ?? null
    setLocationLoading(true)
    void detectLocation({ site: site ?? undefined }).then((hint) => {
      setTariff(resolveTariff(hint))
      setLocationLoading(false)
    })
  }, [selectedSiteId, sites])

  // Prefer cloud last_usage_stats for rated watts when MQTT is unavailable
  useEffect(() => {
    if (!selectedDeviceId) return
    let cancelled = false
    void api.getDeviceLastUsageStats(selectedDeviceId).then((stats) => {
      if (cancelled) return
      if (stats.watt != null && stats.watt > 0) {
        const watts = Math.round(stats.watt)
        setRatedWatts(watts)
        setWhatIf((prev) => ({
          ...prev,
          watts,
          voltage: stats.volt ?? prev.voltage,
          current: stats.amper ?? prev.current,
        }))
      }
    }).catch(() => {
      /* optional */
    })
    return () => {
      cancelled = true
    }
  }, [selectedDeviceId])

  const liveDevice = selectedDeviceId ? liveElectrical[selectedDeviceId] : null
  useEffect(() => {
    if (!liveDevice) return
    const resolved = resolveInstantWatts({
      powerW: liveDevice.powerW,
      voltage: liveDevice.voltage,
      current: liveDevice.current,
      fallbackWatts: DEFAULT_BOILER_WATTS,
    })
    const watts = Math.round(resolved.watts)
    setWhatIf((prev) => ({ ...prev, watts }))
    setRatedWatts(watts)
  }, [liveDevice])

  const { breakdown, estimatedShare, runCount, totalOnMs } = useMemo(() => {
    if (!tariff) {
      return { breakdown: null, estimatedShare: 0, runCount: 0, totalOnMs: 0 }
    }

    const now = Date.now()
    const totals = summarizeRuns(cloud.runs, now)
    const energyKwh =
      cloud.totalKwh > 0 ? cloud.totalKwh : totals.totalEnergyKwh
    const method =
      cloud.totalKwh > 0
        ? 'samples'
        : totals.estimatedShare > 0.5
          ? 'rated'
          : totals.estimatedShare > 0
            ? 'mixed'
            : 'samples'

    const bd =
      (totals.runCount > 0 || energyKwh > 0) && energyKwh > 0
        ? costForEnergy(energyKwh, tariff, method)
        : null

    return {
      breakdown: bd,
      estimatedShare: cloud.totalKwh > 0 ? 0 : totals.estimatedShare,
      runCount: totals.runCount,
      totalOnMs: totals.totalOnMs,
    }
  }, [tariff, cloud.runs, cloud.totalKwh])

  const whatIfResult = useMemo<WhatIfResult | null>(() => {
    if (!tariff) return null
    return computeWhatIfResult(whatIf, tariff)
  }, [whatIf, tariff])

  const handleRangeChange = useCallback((r: DateRange) => setRange(r), [])

  const handleWhatIfChange = useCallback((partial: Partial<WhatIfInputs>) => {
    setWhatIf((prev) => {
      const next = { ...prev, ...partial }
      if (partial.watts != null) setRatedWatts(partial.watts)
      return next
    })
  }, [])

  const state: CostPageState = {
    range,
    tariff,
    locationLoading,
    breakdown,
    estimatedShare,
    runCount,
    totalOnMs,
    whatIf,
    whatIfResult,
  }

  return {
    state,
    selectedDeviceId,
    liveDevice,
    handleRangeChange,
    handleWhatIfChange,
    loading: cloud.loading,
    error: cloud.error,
  }
}
