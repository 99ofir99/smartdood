import type { PowerEvent, UsageRun } from './usage.ts'

export type TimeRange = 'today' | '7d' | '30d' | 'all'

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  today: 'היום',
  '7d': '7 ימים',
  '30d': '30 ימים',
  all: 'הכל',
}

export type HistoryFiltersProps = {
  range: TimeRange
  onRangeChange: (range: TimeRange) => void
  hasClearableData: boolean
  onClearRequest: () => void
}

export type HistoryRunRowProps = {
  run: UsageRun
  expanded: boolean
  onToggle: () => void
  runEvents: PowerEvent[]
}

export type HistoryRunListProps = {
  runs: UsageRun[]
  allDeviceEvents: PowerEvent[]
  expandedRunId: string | null
  onToggleExpanded: (id: string) => void
}

export type HistoryEventListProps = {
  events: PowerEvent[]
  open: boolean
  onToggle?: () => void
}
