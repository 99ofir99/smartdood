import { AppShell } from '../components/layout/AppShell.tsx'
import { ScheduleList } from '../components/schedules/ScheduleList.tsx'
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx'
import { useSchedulesPage } from '../hooks/useSchedulesPage.ts'
import styles from './SchedulesPage.module.css'

export function SchedulesPage() {
  const {
    device,
    selectedDeviceId,
    timers,
    loading,
    error,
    busyTimerId,
    creating,
    formOpen,
    pendingDelete,
    deleting,
    handleRefresh,
    handleToggleForm,
    handleToggleEnabled,
    requestDelete,
    cancelDelete,
    confirmDelete,
    handleCreate,
  } = useSchedulesPage()

  return (
    <AppShell title="תזמונים">
      {!selectedDeviceId ? (
        <p className={styles.hint}>בחר מכשיר במסך הבית כדי לנהל תזמונים.</p>
      ) : (
        <>
          {device ? (
            <p className={styles.deviceLabel}>{device.name}</p>
          ) : null}
          <ScheduleList
            timers={timers}
            loading={loading}
            error={error}
            busyTimerId={busyTimerId}
            creating={creating}
            formOpen={formOpen}
            onRefresh={handleRefresh}
            onToggleForm={handleToggleForm}
            onToggleEnabled={handleToggleEnabled}
            onDelete={requestDelete}
            onCreate={handleCreate}
          />
        </>
      )}

      <ConfirmDialog
        open={pendingDelete != null}
        title="למחוק תזמון?"
        description={
          pendingDelete
            ? `התזמון ${pendingDelete.label}${pendingDelete.detail ? ` (${pendingDelete.detail})` : ''} יימחק לצמיתות ולא ניתן לשחזר.`
            : ''
        }
        confirmLabel="מחק"
        cancelLabel="ביטול"
        danger
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={cancelDelete}
      />
    </AppShell>
  )
}
