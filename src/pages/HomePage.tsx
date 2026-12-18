import { AppShell } from '../components/layout/AppShell.tsx'
import { DeviceCard } from '../components/devices/DeviceCard.tsx'
import { PowerControl } from '../components/devices/PowerControl.tsx'
import { SitePicker } from '../components/sites/SitePicker.tsx'
import { useHomePage } from '../hooks/useHomePage.ts'
import styles from './HomePage.module.css'

export function HomePage() {
  const {
    sites,
    devices,
    selectedSiteId,
    selectedDeviceId,
    selectedDevice,
    loading,
    error,
    powerBusy,
    handleSelectSite,
    selectDevice,
    resolveOnline,
    resolvePower,
    handleToggleDevice,
    handleHeroToggle,
  } = useHomePage()

  return (
    <AppShell title="שליטה בדוד">
      <SitePicker
        sites={sites}
        selectedSiteId={selectedSiteId}
        loading={loading}
        onSelect={handleSelectSite}
      />

      {error ? (
        <div className={styles.error} role="alert">
          {error}
        </div>
      ) : null}

      {selectedDevice ? (
        <PowerControl
          deviceName={selectedDevice.name}
          online={resolveOnline(
            selectedDevice.id,
            selectedDevice.online,
          )}
          powerOn={resolvePower(
            selectedDevice.id,
            selectedDevice.power_on ?? selectedDevice.switch_1,
          )}
          busy={powerBusy}
          onToggle={handleHeroToggle}
        />
      ) : (
        <p className={styles.placeholder}>
          {sites.some((s) => s.shared) && !sites.some((s) => !s.shared)
            ? 'יש מכשירים משותפים — בחר אתר מהרשימה כדי לפתוח אותם.'
            : sites.some((s) => s.shared) && devices.length === 0
              ? 'אין מכשירים באתר שלך. אפשר לבחור אתר משותף מהרשימה.'
              : 'בחר מכשיר להפעלה מרחוק'}
        </p>
      )}

      <section aria-label="מכשירים באתר">
        <h2 className={styles.sectionTitle}>מכשירים</h2>
        <ul className={styles.deviceList}>
          {devices.map((device) => (
            <li key={device.id}>
              <DeviceCard
                device={device}
                selected={device.id === selectedDeviceId}
                online={resolveOnline(device.id, device.online)}
                powerOn={resolvePower(
                  device.id,
                  device.power_on ?? device.switch_1,
                )}
                busy={powerBusy && device.id === selectedDeviceId}
                onSelect={() => void selectDevice(device.id)}
                onTogglePower={() => handleToggleDevice(device.id)}
              />
            </li>
          ))}
        </ul>
        {!loading && devices.length === 0 ? (
          <p className="text-muted">אין מכשירים באתר זה.</p>
        ) : null}
      </section>
    </AppShell>
  )
}