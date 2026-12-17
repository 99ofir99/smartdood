export type TimeRangeKey = 'today' | '7d' | '30d' | 'all'

export function rangeStartMs(key: TimeRangeKey, now = Date.now()): number | null {
  if (key === 'all') return null
  const d = new Date(now)
  if (key === 'today') {
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  }
  const days = key === '7d' ? 7 : 30
  return now - days * 24 * 60 * 60 * 1000
}

export const RANGE_OPTIONS: { key: TimeRangeKey; label: string }[] = [
  { key: 'today', label: 'היום' },
  { key: '7d', label: '7 ימים' },
  { key: '30d', label: '30 ימים' },
  { key: 'all', label: 'הכל' },
]
