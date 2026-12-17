import type { DeviceCardProps } from '../../types/devices-ui.ts'
import styles from './DeviceCard.module.css'

export function DeviceCard({
  device,
  selected,
  online,
  powerOn,
  busy,
  onSelect,
  onTogglePower,
}: DeviceCardProps) {
  return (
    <article
      className={`${styles.card} ${selected ? styles.selected : ''}`}
      aria-current={selected ? 'true' : undefined}
    >
      <button type="button" className={styles.info} onClick={onSelect}>
        <div className={styles.nameRow}>
          <span className={styles.name}>{device.name}</span>
          <span
            className={`${styles.pill} ${online ? styles.online : styles.offline}`}
          >
            {online ? 'מחובר' : 'לא מחובר'}
          </span>
        </div>
        <p className={styles.meta}>{powerOn ? 'דלוק' : 'כבוי'}</p>
      </button>
      <button
        type="button"
        className={`${styles.toggle} ${powerOn ? styles.toggleOn : styles.toggleOff}`}
        disabled={busy || !online}
        aria-label={powerOn ? 'כיבוי מהיר' : 'הדלקה מהירה'}
        onClick={(e) => {
          e.stopPropagation()
          onTogglePower()
        }}
      >
        {powerOn ? 'ON' : 'OFF'}
      </button>
    </article>
  )
}