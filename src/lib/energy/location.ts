import type { Site } from '../../types/api.ts'
import { formatSiteLabel } from '../siteLabel.ts'

export type LocationHint = {
  countryCode: string
  label: string
  source: 'site' | 'geolocation' | 'locale' | 'default'
  latitude?: number
  longitude?: number
  city?: string
}

const COUNTRY_ALIASES: Record<string, string> = {
  israel: 'IL',
  ישראל: 'IL',
  il: 'IL',
  isr: 'IL',
  'united states': 'US',
  usa: 'US',
  us: 'US',
  germany: 'DE',
  de: 'DE',
  deutschland: 'DE',
  'united kingdom': 'GB',
  uk: 'GB',
  gb: 'GB',
}

const PLACEHOLDER = /^(default|null|undefined|\s*)$/i

function cleanPart(value?: string | null): string | null {
  if (!value) return null
  const t = value.trim()
  if (!t || PLACEHOLDER.test(t)) return null
  return t
}

export function normalizeCountryCode(raw?: string | null): string | null {
  const cleaned = cleanPart(raw)
  if (!cleaned) return null
  if (cleaned.length === 2) return cleaned.toUpperCase()
  return COUNTRY_ALIASES[cleaned.toLowerCase()] ?? null
}

export function hintFromSite(site: Site | null | undefined): LocationHint | null {
  if (!site) return null
  const code = normalizeCountryCode(site.country)
  return {
    countryCode: code ?? 'IL',
    label: formatSiteLabel(site),
    source: 'site',
    city: cleanPart(site.city) ?? undefined,
  }
}

export function hintFromLocale(): LocationHint {
  const locale =
    typeof navigator !== 'undefined' ? navigator.language || 'he-IL' : 'he-IL'
  if (locale.toLowerCase().startsWith('he')) {
    return { countryCode: 'IL', label: 'ישראל', source: 'locale' }
  }
  const region = locale.includes('-')
    ? locale.split('-')[1]?.toUpperCase()
    : null
  return {
    countryCode: region || 'IL',
    label: region === 'IL' || !region ? 'ישראל' : locale,
    source: 'locale',
  }
}

function inIsrael(lat: number, lon: number): boolean {
  return lat >= 29.4 && lat <= 33.5 && lon >= 34.2 && lon <= 35.9
}

export async function detectLocation(options?: {
  site?: Site | null
  timeoutMs?: number
}): Promise<LocationHint> {
  const fromSite = hintFromSite(options?.site)
  const explicitForeign =
    fromSite &&
    fromSite.countryCode !== 'IL' &&
    Boolean(normalizeCountryCode(options?.site?.country))

  if (explicitForeign && fromSite) return fromSite
  if (fromSite) {
    return { ...fromSite, countryCode: 'IL', label: fromSite.label || 'ישראל' }
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return hintFromLocale()
  }

  const timeoutMs = options?.timeoutMs ?? 6000

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 6 * 60 * 60 * 1000,
      })
    })

    const { latitude, longitude } = position.coords
    if (inIsrael(latitude, longitude)) {
      return {
        countryCode: 'IL',
        label: 'ישראל',
        source: 'geolocation',
        latitude,
        longitude,
      }
    }

    return hintFromLocale()
  } catch {
    return fromSite ?? hintFromLocale()
  }
}
