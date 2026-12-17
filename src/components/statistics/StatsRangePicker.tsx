import { RANGE_OPTIONS } from '../../lib/energy/range.ts'
import type { StatsRangePickerProps } from '../../types/statistics-ui.ts'
import styles from './StatsRangePicker.module.css'

export function StatsRangePicker({ range, onRangeChange }: StatsRangePickerProps) {
  return (
    <div className={styles.segments} role="tablist" aria-label="טווח זמן">
      {RANGE_OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          role="tab"
          aria-selected={range === opt.key}
          className={range === opt.key ? styles.segActive : styles.seg}
          onClick={() => onRangeChange(opt.key)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
