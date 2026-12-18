import { AppShell } from '../components/layout/AppShell.tsx'
import { CostSummary } from '../components/cost/CostSummary.tsx'
import { CostWhatIf } from '../components/cost/CostWhatIf.tsx'
import { LiveElectrical } from '../components/cost/LiveElectrical.tsx'
import { TariffInfo } from '../components/cost/TariffInfo.tsx'
import { StatsRangePicker } from '../components/statistics/StatsRangePicker.tsx'
import { useCostPage } from '../hooks/useCostPage.ts'
import { useDeviceStore } from '../store/deviceStore.ts'
import styles from './CostPage.module.css'

export function CostPage() {
  const {
    state,
    selectedDeviceId,
    liveDevice,
    handleRangeChange,
    handleWhatIfChange,
    loading,
    error,
  } = useCostPage()

  const devices = useDeviceStore((s) => s.devices)
  const deviceName = devices.find((d) => d.id === selectedDeviceId)?.name
  const friendlyName =
    !deviceName || /^default$/i.test(deviceName.trim()) ? 'הדוד' : deviceName

  return (
    <AppShell title="עלות">
      <div className={styles.page}>
        {!selectedDeviceId ? (
          <p className={styles.hint}>בחר מכשיר במסך הבית כדי לחשב עלות.</p>
        ) : (
          <>
            <p className={styles.deviceLabel}>{friendlyName}</p>

            <LiveElectrical
              voltage={liveDevice?.voltage}
              current={liveDevice?.current}
              powerW={liveDevice?.powerW}
            />

            {state.tariff ? (
              <TariffInfo
                tariff={state.tariff}
                locationLoading={state.locationLoading}
              />
            ) : (
              <p className={styles.hint}>טוען תעריף…</p>
            )}

            <h2 className={styles.sectionTitle}>עלות מההיסטוריה</h2>
            <StatsRangePicker
              range={state.range}
              onRangeChange={handleRangeChange}
            />
            {error ? (
              <p className={styles.hint} role="alert">
                {error}
              </p>
            ) : null}
            {loading ? <p className={styles.hint}>טוען צריכה מהענן…</p> : null}
            <CostSummary
              breakdown={state.breakdown}
              estimatedShare={state.estimatedShare}
              runCount={state.runCount}
              totalOnMs={state.totalOnMs}
            />

            <CostWhatIf
              inputs={state.whatIf}
              result={state.whatIfResult}
              tariff={state.tariff}
              onChange={handleWhatIfChange}
            />
          </>
        )}
      </div>
    </AppShell>
  )
}
