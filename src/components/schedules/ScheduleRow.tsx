import { describeTimer } from '../../utils/formatTimer.ts'
import type { ScheduleRowProps } from '../../types/schedules-ui.ts'
import { DayDots } from './DayDots.tsx'
import styles from './ScheduleRow.module.css'

export function ScheduleRow({
  timer,
  busy,
  isRunning,
  onToggleEnabled,
  onDelete,
}: ScheduleRowProps) {
  const view = describeTimer(timer)

  return (
    <li
      className={[
        styles.row,
        view.enabled ? '' : styles.rowOff,
        isRunning ? styles.rowRunning : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.main}>
        <div className={styles.labels}>
          <span className={styles.op}>{view.operationLabel}</span>
          <span className={styles.kind}>{view.kindLabel}</span>
          {isRunning ? (
            <span className={styles.running} aria-live="polite">
              פעיל עכשיו
            </span>
          ) : null}
        </div>
        <p className={styles.time}>{view.timeLabel}</p>
        <DayDots
          activeDays={view.activeDays}
          enabled={view.enabled}
          once={view.isOnce}
        />
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          role="switch"
          aria-checked={view.enabled}
          aria-label={view.enabled ? 'השבת תזמון' : 'הפעל תזמון'}
          className={`${styles.switch} ${view.enabled ? styles.switchOn : ''}`}
          disabled={busy}
          onClick={() => onToggleEnabled(!view.enabled)}
        >
          <span className={styles.knob} />
        </button>
        <button
          type="button"
          className={styles.delete}
          disabled={busy}
          onClick={onDelete}
          aria-label="מחק תזמון"
        >
          מחק
        </button>
      </div>
    </li>
  )
}
