import { TIME_RANGE_LABELS, type HistoryFiltersProps } from '../../types/history-ui.ts'
import styles from './HistoryFilters.module.css'

const RANGE_KEYS = Object.keys(TIME_RANGE_LABELS) as Array<
  keyof typeof TIME_RANGE_LABELS
>

export function HistoryFilters({
  range,
  onRangeChange,
  onClearRequest,
  hasClearableData,
}: HistoryFiltersProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.segments} role="tablist" aria-label="טווח זמן">
        {RANGE_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={range === key}
            className={range === key ? styles.segActive : styles.seg}
            onClick={() => onRangeChange(key)}
          >
            {TIME_RANGE_LABELS[key]}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={styles.clear}
        disabled={!hasClearableData}
        onClick={onClearRequest}
      >
        נקה היסטוריה
      </button>
    </div>
  )
}
