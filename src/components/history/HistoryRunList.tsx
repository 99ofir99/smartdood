import type { HistoryRunListProps } from '../../types/history-ui.ts'
import { HistoryRunRow } from './HistoryRunRow.tsx'
import styles from './HistoryRunList.module.css'

export function HistoryRunList({
  runs,
  allDeviceEvents,
  expandedRunId,
  onToggleExpanded,
}: HistoryRunListProps) {
  if (runs.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyTitle}>אין ריצות בטווח הזמן הנבחר</p>
        <p className={styles.emptyHint}>
          ההיסטוריה נבנית כשמדליקים וכובים את המכשיר. כאשר MQTT זמין, גם דגימות צריכה נשמרות.
        </p>
      </div>
    )
  }

  // For each run, collect the events that belong to it
  function runEvents(run: { startedAt: number; endedAt: number | null }) {
    const end = run.endedAt ?? Date.now()
    return allDeviceEvents.filter((e) => e.at >= run.startedAt && e.at <= end)
  }

  // Show newest runs first
  const sorted = [...runs].sort((a, b) => b.startedAt - a.startedAt)

  return (
    <ul className={styles.list}>
      {sorted.map((run) => (
        <HistoryRunRow
          key={run.id}
          run={run}
          expanded={expandedRunId === run.id}
          onToggle={() => onToggleExpanded(run.id)}
          runEvents={runEvents(run)}
        />
      ))}
    </ul>
  )
}
