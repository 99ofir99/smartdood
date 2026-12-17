import type { UsageTotals } from './usage.ts'

export type StatsRangeKey = 'today' | '7d' | '30d' | 'all'

export type StatsRangePickerProps = {
  range: StatsRangeKey
  onRangeChange: (range: StatsRangeKey) => void
}

export type StatsSummaryProps = {
  totals: UsageTotals
  deviceName?: string
}

export type DayStat = {
  key: string
  label: string
  onMs: number
  energyKwh: number
}

export type StatsBreakdownProps = {
  days: DayStat[]
}

export type StatsInsightProps = {
  text: string | null
}
