import { formatKwh } from '../../lib/energy/calcEnergy.ts'
import type { StatsBreakdownProps } from '../../types/statistics-ui.ts'
import styles from './StatsBreakdown.module.css'

export function StatsBreakdown({ days }: StatsBreakdownProps) {
  if (days.length === 0) {
    return (
      <p className={styles.empty}>אין מספיק נתונים לגרף יומי בטווח שנבחר.</p>
    )
  }

  const max = Math.max(...days.map((d) => d.energyKwh), 0.001)

  return (
    <section aria-label="לפי יום">
      <h2 className={styles.title}>צריכה לפי יום</h2>
      <ul className={styles.bars}>
        {days.map((day) => {
          const pct = Math.max(4, (day.energyKwh / max) * 100)
          return (
            <li key={day.key} className={styles.row}>
              <span className={styles.day}>{day.label}</span>
              <div className={styles.track} aria-hidden>
                <div className={styles.fill} style={{ width: `${pct}%` }} />
              </div>
              <span className={styles.kwh}>{formatKwh(day.energyKwh)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
