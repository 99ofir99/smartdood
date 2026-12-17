import { AppShell } from '../components/layout/AppShell.tsx'
import { StatsBreakdown } from '../components/statistics/StatsBreakdown.tsx'
import { StatsInsight } from '../components/statistics/StatsInsight.tsx'
import { StatsRangePicker } from '../components/statistics/StatsRangePicker.tsx'
import { StatsSummary } from '../components/statistics/StatsSummary.tsx'
import { useStatisticsPage } from '../hooks/useStatisticsPage.ts'
import styles from './StatisticsPage.module.css'

export function StatisticsPage() {
  const {
    selectedDeviceId,
    deviceName,
    range,
    setRange,
    totals,
    days,
    insight,
  } = useStatisticsPage()

  return (
    <AppShell title="סטטיסטיקה">
      {!selectedDeviceId ? (
        <p className={styles.hint}>טוען מכשיר…</p>
      ) : (
        <>
          <StatsRangePicker range={range} onRangeChange={setRange} />
          <StatsSummary totals={totals} deviceName={deviceName} />
          <StatsBreakdown days={days} />
          <StatsInsight text={insight} />
        </>
      )}
    </AppShell>
  )
}
