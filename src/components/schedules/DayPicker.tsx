import { WEEK_DAYS } from '../../lib/timerDays.ts'
import type { DayPickerProps } from '../../types/schedules-ui.ts'
import styles from './DayPicker.module.css'

export function DayPicker({ selected, disabled, onChange }: DayPickerProps) {
  return (
    <div className={styles.row} role="group" aria-label="ימים בשבוע">
      {WEEK_DAYS.map((day) => {
        const active = selected.includes(day.id)
        return (
          <button
            key={day.id}
            type="button"
            className={`${styles.chip} ${active ? styles.chipOn : ''}`}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => {
              if (active) {
                onChange(selected.filter((d) => d !== day.id))
              } else {
                onChange([...selected, day.id])
              }
            }}
          >
            {day.label}
          </button>
        )
      })}
    </div>
  )
}
