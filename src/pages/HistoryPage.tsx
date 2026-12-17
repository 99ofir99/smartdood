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
  } = useHistoryPage()

  return (
    <AppShell title="היסטוריה">
      {!selectedDeviceId ? (
        <p className={styles.hint}>טוען מכשיר…</p>
      ) : (
        <>
          {device ? (
            <p className={styles.deviceLabel}>{device.name}</p>
          ) : null}

          <HistoryFilters
            range={range}
            onRangeChange={setRange}
            hasClearableData={hasData}
            onClearRequest={handleClearRequest}
          />

          {!hasData ? (
            <div className={styles.noData}>
              <p className={styles.noDataTitle}>עדיין אין נתוני שימוש</p>
              <p className={styles.noDataHint}>
                ההיסטוריה נבנית אוטומטית כשמדליקים וכובים את המכשיר ממסך הבית.
                {' '}כשנתוני MQTT זמינים, גם צריכת אנרגיה מחושבת.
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
