import type { ResolvedTariff, TariffPlan } from '../../types/usage.ts'
import type { LocationHint } from './location.ts'

/**
 * IEC (חברת החשמל) uniform residential energy rates — agorot/kWh.
 * Updated from PUA / IEC published tables (VAT 18% from 2025).
 * Prefer the band whose effectiveFrom <= now; sorted ascending.
 */
type IlRateBand = {
  effectiveFrom: string
  agorotExclVat: number
}

const IL_VAT = 0.18

const IL_RESIDENTIAL_UNIFORM: IlRateBand[] = [
  { effectiveFrom: '2025-01-01', agorotExclVat: 54.25 },
  { effectiveFrom: '2026-01-01', agorotExclVat: 54.51 },
  { effectiveFrom: '2026-07-01', agorotExclVat: 53.83 },
]

/** Sparse fallbacks when outside Israel — approximate residential incl. VAT. */
const FALLBACK_RATES: Record<
  string,
  {
    currency: string
    symbol: string
    name: string
    rateInclVat: number
    vatRate: number
    note: string
  }
> = {
  US: {
    currency: 'USD',
    symbol: '$',
    name: 'United States',
    rateInclVat: 0.17,
    vatRate: 0,
    note: 'Approximate US residential average — replace with local utility rate for accuracy.',
  },
  GB: {
    currency: 'GBP',
    symbol: '£',
    name: 'United Kingdom',
    rateInclVat: 0.28,
    vatRate: 0.05,
    note: 'Approximate UK domestic unit rate — verify with your supplier.',
  },
  DE: {
    currency: 'EUR',
    symbol: '€',
    name: 'Germany',
    rateInclVat: 0.4,
    vatRate: 0.19,
    note: 'Approximate DE household rate incl. taxes — verify locally.',
  },
}

function pickIlBand(at = new Date()): IlRateBand {
  const iso = at.toISOString().slice(0, 10)
  let chosen = IL_RESIDENTIAL_UNIFORM[0]
  for (const band of IL_RESIDENTIAL_UNIFORM) {
    if (band.effectiveFrom <= iso) chosen = band
  }
  return chosen
}

export function resolveTariff(
  hint: LocationHint,
  options?: { plan?: TariffPlan; at?: Date },
): ResolvedTariff {
  const plan = options?.plan ?? 'residential_uniform'
  const at = options?.at ?? new Date()
  const cc = hint.countryCode.toUpperCase()

  if (cc === 'IL' || cc === 'ISR') {
    const band = pickIlBand(at)
    const rateExcl = band.agorotExclVat / 100
    const rateIncl = rateExcl * (1 + IL_VAT)
    return {
      countryCode: 'IL',
      countryName: 'ישראל',
      currency: 'ILS',
      currencySymbol: '₪',
      plan,
      rateExclVatPerKwh: rateExcl,
      rateInclVatPerKwh: rateIncl,
      vatRate: IL_VAT,
      label: 'תעריף ביתי · חברת החשמל',
      effectiveFrom: band.effectiveFrom,
      sourceNote: 'כולל מע״מ 18%. ללא חיוב קבוע של המונה.',
      locationSource: hint.source,
      locationLabel: hint.label === 'default' ? 'ישראל' : hint.label,
    }
  }

  const fallback = FALLBACK_RATES[cc]
  if (fallback) {
    const excl = fallback.rateInclVat / (1 + fallback.vatRate)
    return {
      countryCode: cc,
      countryName: fallback.name,
      currency: fallback.currency,
      currencySymbol: fallback.symbol,
      plan: 'residential_uniform',
      rateExclVatPerKwh: excl,
      rateInclVatPerKwh: fallback.rateInclVat,
      vatRate: fallback.vatRate,
      label: `Residential estimate · ${fallback.name}`,
      effectiveFrom: at.toISOString().slice(0, 10),
      sourceNote: fallback.note,
      locationSource: hint.source,
      locationLabel: hint.label,
    }
  }

  // Unknown country → Israel defaults (app audience) with note
  const band = pickIlBand(at)
  const rateExcl = band.agorotExclVat / 100
  return {
    countryCode: 'IL',
    countryName: 'ישראל',
    currency: 'ILS',
    currencySymbol: '₪',
    plan: 'residential_uniform',
    rateExclVatPerKwh: rateExcl,
    rateInclVatPerKwh: rateExcl * (1 + IL_VAT),
    vatRate: IL_VAT,
    label: 'תעריף ביתי אחיד · חברת החשמל (ברירת מחדל)',
    effectiveFrom: band.effectiveFrom,
    sourceNote:
      'מיקום לא זוהה — משתמשים בתעריף ישראלי ביתי אחיד. אפשר לעדכן ידנית במחשבון.',
    locationSource: hint.source,
    locationLabel: hint.label,
  }
}

/** Override rate manually (ILS/kWh incl. VAT assumed unless specified). */
export function manualTariff(input: {
  rateInclVatPerKwh: number
  vatRate?: number
  currencySymbol?: string
  label?: string
  locationLabel?: string
}): ResolvedTariff {
  const vatRate = input.vatRate ?? IL_VAT
  const incl = input.rateInclVatPerKwh
  const excl = incl / (1 + vatRate)
  return {
    countryCode: 'IL',
    countryName: 'ישראל',
    currency: 'ILS',
    currencySymbol: input.currencySymbol ?? '₪',
    plan: 'residential_uniform',
    rateExclVatPerKwh: excl,
    rateInclVatPerKwh: incl,
    vatRate,
    label: input.label ?? 'תעריף ידני',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    sourceNote: 'תעריף שהוזן ידנית.',
    locationSource: 'default',
    locationLabel: input.locationLabel ?? 'ידני',
  }
}
