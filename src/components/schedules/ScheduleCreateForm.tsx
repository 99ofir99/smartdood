import { useScheduleCreateForm } from '../../hooks/useScheduleCreateForm.ts'
import type { ScheduleCreateFormProps } from '../../types/schedules-ui.ts'
import { DayPicker } from './DayPicker.tsx'
import styles from './ScheduleCreateForm.module.css'

export function ScheduleCreateForm({
  busy,
  error,
  onSubmit,
  onCancel,
}: ScheduleCreateFormProps) {
  const form = useScheduleCreateForm({ busy, onSubmit })
  const displayError = form.error ?? error

  return (
    <form className={styles.form} onSubmit={form.handleSubmit}>
      <div className={styles.section}>
        <span className={styles.sectionLabel}>פעולה</span>
        <div className={styles.segment} role="group" aria-label="פעולה">
          <button
            type="button"
            className={`${styles.segBtn} ${form.operation === 'on' ? styles.segOn : ''}`}
            disabled={busy}
            onClick={() => form.setOperation('on')}
          >
            הדלקה
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${form.operation === 'off' ? styles.segOn : ''}`}
            disabled={busy}
            onClick={() => form.setOperation('off')}
          >
            כיבוי
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${form.operation === 'on_off' ? styles.segOn : ''}`}
            disabled={busy}
            onClick={() => form.setOperation('on_off')}
          >
            הדלקה וכיבוי
          </button>
        </div>
      </div>

      <div className={styles.section}>
        <span className={styles.sectionLabel}>תדירות</span>
        <div className={styles.segment} role="group" aria-label="תדירות">
          <button
            type="button"
            className={`${styles.segBtn} ${form.period === 'once' ? styles.segOn : ''}`}
            disabled={busy}
            onClick={() => form.setPeriod('once')}
          >
            חד־פעמי
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${form.period === 'recurring' ? styles.segOn : ''}`}
            disabled={busy}
            onClick={() => form.setPeriod('recurring')}
          >
            מחזורי
          </button>
        </div>
      </div>

      <div className={styles.times}>
        {form.needsOn ? (
          <label className={styles.field}>
            <span className={styles.label}>
              {form.operation === 'on' ? 'בשעה' : 'הדלקה'}
            </span>
            <input
              type="time"
              className={styles.input}
              value={form.onTime}
              disabled={busy}
              required
              onChange={(e) => form.setOnTime(e.target.value)}
            />
          </label>
        ) : null}
        {form.needsOff ? (
          <label className={styles.field}>
            <span className={styles.label}>
              {form.operation === 'off' ? 'בשעה' : 'כיבוי'}
            </span>
            <input
              type="time"
              className={styles.input}
              value={form.offTime}
              disabled={busy}
              required
              onChange={(e) => form.setOffTime(e.target.value)}
            />
          </label>
        ) : null}
      </div>

      {form.period === 'recurring' ? (
        <div className={styles.field}>
          <span className={styles.label}>ימים</span>
          <DayPicker
            selected={form.days}
            disabled={busy}
            onChange={form.setDays}
          />
        </div>
      ) : (
        <p className={styles.hint}>יופעל פעם אחת בלבד.</p>
      )}

      {displayError ? (
        <p className={styles.error} role="alert">
          {displayError}
        </p>
      ) : null}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.cancel}
          disabled={busy}
          onClick={onCancel}
        >
          ביטול
        </button>
        <button type="submit" className={styles.submit} disabled={busy}>
          {busy ? 'שומר…' : 'צור תזמון'}
        </button>
      </div>
    </form>
  )
}
