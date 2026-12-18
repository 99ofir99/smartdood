import { AppShell } from '../components/layout/AppShell.tsx'
import { HistoryFilters } from '../components/history/HistoryFilters.tsx'
import { HistoryRunList } from '../components/history/HistoryRunList.tsx'
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx'
import { useHistoryPage } from '../hooks/useHistoryPage.ts'
import styles from './HistoryPage.module.css'

export function HistoryPage() {
  const {
    device,
    selectedDeviceId,
    range,
    setRange,
    filteredRuns,
    filteredEvents,
    expandedRunId,
    handleToggleExpanded,
    confirmClear,
    clearing,
    handleClearRequest,
    handleClearCancel,
    handleClearConfirm,
    hasData,
    hasClearableData,
    loading,
    error,
  } = useHistoryPage()

  return (
    <AppShell title="היסטוריה">
      {!selectedDeviceId ? (
        <p className={styles.hint}>בחר מכשיר במסך הבית כדי לראות היסטוריה.</p>
      ) : (
        <>
          {device ? (
            <p className={styles.deviceLabel}>{device.name}</p>
          ) : null}

          <HistoryFilters
            range={range}
            onRangeChange={setRange}
            hasClearableData={hasClearableData}
            onClearRequest={handleClearRequest}
          />

          {error ? (
            <p className={styles.hint} role="alert">
              {error}
            </p>
          ) : null}

          {loading && !hasData ? (
            <p className={styles.hint}>טוען היסטוריה מהענן…</p>
          ) : !hasData ? (
            <div className={styles.noData}>
              <p className={styles.noDataTitle}>עדיין אין נתוני שימוש</p>
              <p className={styles.noDataHint}>
                ההיסטוריה מגיעה מהענן לכל הדלקה — ידנית, מתזמון, או מאפליקציה
                אחרת — ברגע שהדוד היה דולק.
              </p>
            </div>
          ) : (
            <HistoryRunList
              runs={filteredRuns}
              allDeviceEvents={filteredEvents}
              expandedRunId={expandedRunId}
              onToggleExpanded={handleToggleExpanded}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="לנקות היסטוריה?"
        description={
          device
            ? `כל נתוני השימוש של "${device.name}" יימחקו לצמיתות מהמכשיר הזה ולא ניתן לשחזר.`
            : 'כל נתוני השימוש של המכשיר יימחקו לצמיתות ולא ניתן לשחזר.'
        }
        confirmLabel="נקה"
        cancelLabel="ביטול"
        danger
        busy={clearing}
        onConfirm={handleClearConfirm}
        onCancel={handleClearCancel}
      />
    </AppShell>
  )
}
