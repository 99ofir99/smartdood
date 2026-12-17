import { WEEK_DAYS } from '../../lib/timerDays.ts'
import type { DayDotsProps } from '../../types/schedules-ui.ts'
import styles from './DayDots.module.css'

export function DayDots({ activeDays, enabled, once }: DayDotsProps) {
  if (once) {
    return <span className={styles.once}>חד־פעמי</span>
  }

  return (
    <div className={styles.row} aria-label="ימים פעילים">
      {WEEK_DAYS.map((day) => {
        const on = activeDays.includes(day.id)
        return (
          <span
            key={day.id}
            className={`${styles.dot} ${on ? styles.dotOn : ''} ${enabled ? '' : styles.dotDisabled}`}
            title={day.id}
          >
            {day.label.replace('׳', '')}
          </span>
        )
      })}
    </div>
  )
}
