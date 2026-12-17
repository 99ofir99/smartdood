import type { StatsInsightProps } from '../../types/statistics-ui.ts'
import styles from './StatsInsight.module.css'

export function StatsInsight({ text }: StatsInsightProps) {
  if (!text) return null
  return <p className={styles.insight}>{text}</p>
}
