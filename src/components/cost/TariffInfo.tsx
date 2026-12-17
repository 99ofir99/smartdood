import type { ResolvedTariff } from '../../types/usage.ts'
import styles from './TariffInfo.module.css'

type Props = {
  tariff: ResolvedTariff
  locationLoading?: boolean
}

/** Israelis read residential rates in agorot/kWh. */
function formatRateDisplay(tariff: ResolvedTariff): string {
  if (tariff.currency === 'ILS') {
    const agorot = Math.round(tariff.rateInclVatPerKwh * 100)
    return `${agorot} אג׳`
  }
  return `${tariff.currencySymbol}${tariff.rateInclVatPerKwh.toFixed(3)}`
}

export function TariffInfo({ tariff, locationLoading }: Props) {
  if (locationLoading && !tariff) {
    return <p className={styles.loading}>טוען תעריף…</p>
  }

  return (
    <section className={styles.root} aria-label="תעריף חשמל">
      <div className={styles.rateBlock}>
        <p className={styles.rate}>{formatRateDisplay(tariff)}</p>
        <p className={styles.unit}>לקוט״ש כולל מע״מ</p>
      </div>
      <p className={styles.label}>{tariff.label}</p>
      {tariff.currency === 'ILS' ? (
        <p className={styles.meta}>
          {tariff.rateExclVatPerKwh.toFixed(4)} ₪ לפני מע״מ · בתוקף מ־
          {tariff.effectiveFrom}
        </p>
      ) : (
        <p className={styles.meta}>{tariff.sourceNote}</p>
      )}
    </section>
  )
}
