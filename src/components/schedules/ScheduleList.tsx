import type { ScheduleListProps } from '../../types/schedules-ui.ts'
import { ScheduleCreateForm } from './ScheduleCreateForm.tsx'
import { ScheduleRow } from './ScheduleRow.tsx'
import styles from './ScheduleList.module.css'

function sortTimersByTime(
  timers: ScheduleListProps['timers'],
): ScheduleListProps['timers'] {
  return [...timers].sort((a, b) => {
    const aOn = a.timer_detail?.on_time ?? ''
    const bOn = b.timer_detail?.on_time ?? ''
    return aOn.localeCompare(bOn)
  })
}

export function ScheduleList({
  timers,
  runningTimerIds,
  loading,
  error,
  busyTimerId,
  creating,
  formOpen,
  onRefresh,
  onToggleForm,
  onToggleEnabled,
  onDelete,
  onCreate,
}: ScheduleListProps) {
  const sorted = sortTimersByTime(timers)

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <h2 className={styles.title}>תזמונים</h2>
        <div className={styles.toolbarActions}>
          <button
            type="button"
            className={styles.refresh}
            disabled={loading || creating}
            onClick={onRefresh}
          >
            {loading ? 'מרענן…' : 'רענון'}
          </button>
          <button
            type="button"
            className={styles.add}
            disabled={creating}
            onClick={onToggleForm}
          >
            {formOpen ? 'סגור' : 'הוסף'}
          </button>
        </div>
      </div>

      {formOpen ? (
        <ScheduleCreateForm
          busy={creating}
          error={null}
          onSubmit={onCreate}
          onCancel={onToggleForm}
        />
      ) : null}

      {error ? (
        <div className={styles.error} role="alert">
          {error}
        </div>
      ) : null}

      {!loading && sorted.length === 0 && !formOpen ? (
        <p className={styles.empty}>
          אין תזמונים. לחץ על <strong>הוסף</strong> ליצירת תזמון חדש.
        </p>
      ) : (
        <ul className={styles.list}>
          {sorted.map((timer) => (
            <ScheduleRow
              key={timer.id}
              timer={timer}
              busy={busyTimerId === timer.id}
              isRunning={runningTimerIds.has(timer.id)}
              onToggleEnabled={(enabled) => onToggleEnabled(timer.id, enabled)}
              onDelete={() => onDelete(timer.id)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
