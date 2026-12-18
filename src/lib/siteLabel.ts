import type { Site } from '../types/api.ts'

const PLACEHOLDER = /^(default|null|undefined|\s*)$/i

function isPlaceholder(value?: string): boolean {
  return !value || PLACEHOLDER.test(value.trim())
}

/** Human label — SmartGrade often stores literal "default" for name/city. */
export function formatSiteLabel(site: Site): string {
  const name = site.name?.trim()
  const city = site.city?.trim()

  let base: string
  if (!isPlaceholder(name)) {
    if (!isPlaceholder(city) && city !== name) {
      base = `${name} · ${city}`
    } else {
      base = name!
    }
  } else if (!isPlaceholder(city)) {
    base = city!
  } else {
    base = 'הבית'
  }

  return site.shared ? `${base} (משותף)` : base
}
