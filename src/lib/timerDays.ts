export const WEEK_DAYS = [
  { id: 'sun', label: 'א׳' },
  { id: 'mon', label: 'ב׳' },
  { id: 'tue', label: 'ג׳' },
  { id: 'wed', label: 'ד׳' },
  { id: 'thu', label: 'ה׳' },
  { id: 'fri', label: 'ו׳' },
  { id: 'sat', label: 'ש׳' },
] as const

export type WeekDayId = (typeof WEEK_DAYS)[number]['id']

const DAY_ORDER: Record<string, number> = Object.fromEntries(
  WEEK_DAYS.map((d, i) => [d.id, i]),
)

const DAY_LABEL: Record<string, string> = Object.fromEntries(
  WEEK_DAYS.map((d) => [d.id, d.label]),
)

export const ALL_WEEK_DAYS: WeekDayId[] = WEEK_DAYS.map((d) => d.id)

export function normalizeDayCodes(
  days: Array<number | string> | undefined,
): WeekDayId[] {
  if (!days?.length) return []

  const out: WeekDayId[] = []
  for (const d of days) {
    if (typeof d === 'string') {
      const key = d.toLowerCase()
      if (key === 'once') continue
      if (WEEK_DAYS.some((w) => w.id === key)) {
        out.push(key as WeekDayId)
      }
      continue
    }
    const mapped = WEEK_DAYS[d % 7]
    if (mapped) out.push(mapped.id)
  }
  return sortDayCodes(out) as WeekDayId[]
}

export function formatDayCodes(days: Array<number | string> | undefined): string {
  if (!days?.length) return ''

  const hasOnce = days.some(
    (d) => typeof d === 'string' && d.toLowerCase() === 'once',
  )
  if (hasOnce) return 'חד־פעמי'

  const codes = normalizeDayCodes(days).map((id) => DAY_LABEL[id] ?? id)
  if (codes.length >= 7) return 'כל יום'
  return codes.join(' ')
}

export function sortDayCodes(days: string[]): string[] {
  return [...days].sort(
    (a, b) => (DAY_ORDER[a] ?? 99) - (DAY_ORDER[b] ?? 99),
  )
}

export function todayWeekDayId(): WeekDayId {
  // JS: 0=Sun … matches our WEEK_DAYS order
  return WEEK_DAYS[new Date().getDay()]!.id
}
