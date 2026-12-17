/** UI state types for the cost calculator page. */

import type { CostBreakdown, ResolvedTariff } from './usage.ts'

export type DateRange = 'today' | '7d' | '30d' | 'all'

export type WhatIfInputs = {
  minutes: number
  /** Rated or derived (V×I) watts. */
  watts: number
  /** Optional — with current, watts = voltage × current. */
  voltage?: number | null
  current?: number | null
}

export type WhatIfResult = {
  energyKwh: number
  costExclVat: number
  costInclVat: number
  vatAmount: number
  derivedFromVI: boolean
}

export type CostPageState = {
  range: DateRange
  tariff: ResolvedTariff | null
  locationLoading: boolean
  breakdown: CostBreakdown | null
  estimatedShare: number
  runCount: number
  totalOnMs: number
  whatIf: WhatIfInputs
  whatIfResult: WhatIfResult | null
}
