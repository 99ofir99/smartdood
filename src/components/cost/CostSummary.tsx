import { formatKwh, formatMoney, formatDurationHe } from '../../lib/energy/calcEnergy.ts'
import type { CostBreakdown } from '../../types/usage.ts'
import styles from './CostSummary.module.css'

type Props = {
  breakdown: CostBreakdown | null
  estimatedShare: number
  runCount: number
  totalOnMs: number
}

const METHOD_LABELS: Record<CostBreakdown['method'], string> = {
  samples: 'מדידה חיה',
  rated: 'לפי הספק הדוד',
  mixed: 'מדידה חלקית',
}

export function CostSummary({ breakdown, estimatedShare, runCount, totalOnMs }: Props) {
  if (!breakdown) {
    return (
      <div className={styles.empty} dir="rtl">
        <p>אין הפעלות בטווח. הדלק את הדוד — והעלות תופיע כאן.</p>
      </div>
    )
  }

  const { costInclVat, costExclVat, vatAmount, energyKwh, tariff, method } = breakdown
  const estimatedPct = Math.round(estimatedShare * 100)

  return (
    <div className={styles.root} dir="rtl">
      {/* Primary cost */}
      <div className={styles.primaryBlock}>
        <span className={styles.primaryLabel}>עלות כוללת (כולל מע״מ)</span>
        <span className={styles.primaryValue}>
          {formatMoney(costInclVat, tariff.currencySymbol)}
        </span>
      </div>

      {/* Breakdown rows */}
      <div className={styles.breakdown}>
        <div className={styles.row}>
          <span className={styles.rowLabel}>עלות ללא מע״מ</span>
          <span className={styles.rowValue}>{formatMoney(costExclVat, tariff.currencySymbol)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.rowLabel}>מע״מ ({(tariff.vatRate * 100).toFixed(0)}%)</span>
          <span className={styles.rowValue}>{formatMoney(vatAmount, tariff.currencySymbol)}</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.row}>
          <span className={styles.rowLabel}>צריכת אנרגיה</span>
          <span className={styles.rowValue}>{formatKwh(energyKwh)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.rowLabel}>זמן פעיל</span>
          <span className={styles.rowValue}>{formatDurationHe(totalOnMs)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.rowLabel}>מספר הפעלות</span>
          <span className={styles.rowValue}>{runCount}</span>
        </div>
      </div>

      {/* Method badge */}
      <div className={styles.meta}>
        <span
          className={`${styles.badge} ${method === 'rated' ? styles.badgeEstimated : method === 'mixed' ? styles.badgeMixed : styles.badgeMeasured}`}
        >
          {METHOD_LABELS[method]}
        </span>
        {estimatedShare > 0 && (
          <span className={styles.estimatedNote}>
            {estimatedPct}% מההפעלות לפי הספק משוער
          </span>
        )}
      </div>
    </div>
  )
}
