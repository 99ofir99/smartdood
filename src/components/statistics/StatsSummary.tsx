import {
  formatDurationHe,
  formatKwh,
} from '../../lib/energy/calcEnergy.ts'
import type { StatsSummaryProps } from '../../types/statistics-ui.ts'
import styles from './StatsSummary.module.css'

export function StatsSummary({ totals, deviceName }: StatsSummaryProps) {
  return (
    <section className={styles.grid} aria-label="סיכום">
      {deviceName ? <p className={styles.device}>{deviceName}</p> : null}
      <div className={styles.metric}>
        <span className={styles.value}>{totals.runCount}</span>
        <span className={styles.label}>הפעלות</span>
      </div>
      <div className={styles.metric}>
        <span className={styles.value}>{formatDurationHe(totals.totalOnMs)}</span>
        <span className={styles.label}>זמן דלוק</span>
      </div>
      <div className={styles.metric}>
        <span className={styles.value}>{formatKwh(totals.totalEnergyKwh)}</span>
        <span className={styles.label}>צריכה</span>
      </div>
      <div className={styles.metric}>
        <span className={styles.value}>
          {totals.runCount ? formatDurationHe(totals.avgRunMs) : '—'}
        </span>
        <span className={styles.label}>ממוצע להפעלה</span>
      </div>
      {totals.runCount > 0 ? (
        <p className={styles.note}>
          {Math.round(totals.estimatedShare * 100)}% מההפעלות מבוססות על הספק משוער
        </p>
      ) : null}
    </section>
  )
}
