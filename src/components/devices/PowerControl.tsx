import type { PowerControlProps } from '../../types/devices-ui.ts'
import styles from './PowerControl.module.css'

export function PowerControl({
  deviceName,
  online,
  powerOn,
  busy,
  powerWatts,
  onToggle,
}: PowerControlProps) {
  const statusText = !online
    ? 'המכשיר לא מחובר לרשת'
    : powerOn
      ? 'הדוד דולק'
      : 'הדוד כבוי'

  return (
    <section className={styles.hero} aria-label="שליטה בהסקה">
      <h2 className={styles.deviceName}>{deviceName}</h2>
      <p className={styles.statusLine}>{statusText}</p>

      <button
        type="button"
        className={`${styles.bigButton} ${powerOn ? styles.bigOn : styles.bigOff}`}
        disabled={busy || !online}
        aria-pressed={powerOn}
        aria-label={powerOn ? 'כיבוי הדוד' : 'הדלקת הדוד'}
        onClick={onToggle}
      >
        <span>{powerOn ? 'דלוק' : 'כבוי'}</span>
        <span className={styles.stateLabel}>{powerOn ? 'לחץ לכיבוי' : 'לחץ להדלקה'}</span>
      </button>

      <p className={styles.hint}>
        {busy ? 'שולח פקודה…' : 'לחיצה אחת להדלקה או כיבוי מרחוק'}
      </p>

      {powerWatts != null && powerWatts > 0 ? (
        <p className={styles.watts}>{Math.round(powerWatts)}W</p>
      ) : null}
    </section>
  )
}