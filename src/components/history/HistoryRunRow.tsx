import { formatDurationHe, formatKwh } from '../../lib/energy/calcEnergy.ts'
import type { HistoryRunRowProps } from '../../types/history-ui.ts'
import { HistoryEventList } from './HistoryEventList.tsx'
import styles from './HistoryRunRow.module.css'

const timeFmt = new Intl.DateTimeFormat('he-IL', {
  hour: '2-digit',
  minute: '2-digit',
})

const dateFmt = new Intl.DateTimeFormat('he-IL', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

function isSameDay(a: number, b: number): boolean {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

export function HistoryRunRow({ run, expanded, onToggle, runEvents }: HistoryRunRowProps) {
  const isActive = run.endedAt == null
  const durationMs = (run.endedAt ?? Date.now()) - run.startedAt

  const startLabel = timeFmt.format(new Date(run.startedAt))
  const endLabel = isActive ? 'פעיל עכשיו' : timeFmt.format(new Date(run.endedAt!))

  const dateLabel = dateFmt.format(new Date(run.startedAt))
  const showEndDate =
    !isActive && !isSameDay(run.startedAt, run.endedAt!)
      ? dateFmt.format(new Date(run.endedAt!))
      : null

  return (
    <li className={`${styles.row} ${isActive ? styles.rowActive : ''}`}>
      <button
        type="button"
        className={styles.main}
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`הצג פרטי ריצה מ-${startLabel}`}
      >
        {/* Date header */}
        <span className={styles.date}>{dateLabel}</span>

        {/* Time range */}
        <div className={styles.timeRow}>
          <span className={styles.time}>{startLabel}</span>
          <span className={styles.timeSep}>→</span>
          <span className={`${styles.time} ${isActive ? styles.timeActive : ''}`}>
            {endLabel}
          </span>
          {showEndDate && (
            <span className={styles.dateSecondary}>{showEndDate}</span>
          )}
        </div>

        {/* Meta row */}
        <div className={styles.meta}>
          <span className={styles.duration}>{formatDurationHe(durationMs)}</span>
          <span className={styles.energy}>{formatKwh(run.energyKwh)}</span>
          {run.estimated && (
            <span className={styles.badge} title="ערכי אנרגיה משוערים — אין נתוני MQTT">
              ～ משוער
            </span>
          )}
          {isActive && (
            <span className={`${styles.badge} ${styles.badgeActive}`}>פעיל</span>
          )}
        </div>

        {/* Expand chevron */}
        <span className={`${styles.chevron} ${expanded ? styles.chevronOpen : ''}`} aria-hidden>
          ›
        </span>
      </button>

      <HistoryEventList events={runEvents} open={expanded} />
    </li>
  )
}
