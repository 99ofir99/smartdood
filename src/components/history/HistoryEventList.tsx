import type { PowerEventSource } from '../../types/usage.ts'
import type { HistoryEventListProps } from '../../types/history-ui.ts'
import styles from './HistoryEventList.module.css'

function formatWhen(ts: number): string {
  return new Date(ts).toLocaleString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

const SOURCE_LABELS: Record<string, string> = {
  manual: 'ידני / כפתור',
  mqtt: 'חי',
  bootstrap: 'פתיחה',
  schedule: 'תזמון',
  cloud: 'ענן',
  action: 'פעולה',
  normal: 'תזמון',
  pattern: 'תבנית',
  recurring: 'חוזר',
}

function sourceLabel(source: PowerEventSource): string {
  return SOURCE_LABELS[source] ?? source
}

export function HistoryEventList({
  events,
  open,
  onToggle,
}: HistoryEventListProps) {
  if (!open) {
    if (!onToggle) return null
    return (
      <button type="button" className={styles.toggle} onClick={onToggle}>
        הצג אירועים גולמיים ({events.length})
      </button>
    )
  }

  return (
    <div className={styles.section}>
      {onToggle ? (
        <button type="button" className={styles.toggle} onClick={onToggle}>
          הסתר אירועים
        </button>
      ) : null}
      {events.length === 0 ? (
        <p className={styles.empty}>אין אירועים.</p>
      ) : (
        <ul className={styles.list}>
          {events.map((e) => (
            <li key={e.id} className={styles.item}>
              <span className={e.powerOn ? styles.on : styles.off}>
                {e.powerOn ? 'הדלקה' : 'כיבוי'}
              </span>
              <span className={styles.when}>{formatWhen(e.at)}</span>
              <span className={styles.source}>{sourceLabel(e.source)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
