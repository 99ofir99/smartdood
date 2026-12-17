import { useState } from 'react'
import { formatKwh, formatMoney } from '../../lib/energy/calcEnergy.ts'
import type { WhatIfInputs, WhatIfResult } from '../../types/cost-ui.ts'
import type { ResolvedTariff } from '../../types/usage.ts'
import styles from './CostWhatIf.module.css'

type Props = {
  inputs: WhatIfInputs
  result: WhatIfResult | null
  tariff: ResolvedTariff | null
  onChange: (partial: Partial<WhatIfInputs>) => void
}

export function CostWhatIf({ inputs, result, tariff, onChange }: Props) {
  const [advanced, setAdvanced] = useState(false)
  const v = inputs.voltage
  const i = inputs.current
  const derived =
    v != null && i != null && v > 0 && i > 0 ? Math.round(v * i) : null

  return (
    <section className={styles.block} aria-label="תכנון עלות">
      <h2 className={styles.title}>כמה יעלה הפעלה?</h2>
      <p className={styles.hint}>הזן כמה דקות והספק הדוד — והעלות מחושבת מיד.</p>

      <div className={styles.grid}>
        <label className={styles.field}>
          <span>דקות</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            dir="ltr"
            value={inputs.minutes}
            onChange={(e) => onChange({ minutes: Number(e.target.value) || 0 })}
          />
        </label>

        <label className={styles.field}>
          <span>הספק הדוד (וואט)</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            dir="ltr"
            value={derived ?? inputs.watts}
            disabled={derived != null}
            onChange={(e) => onChange({ watts: Number(e.target.value) || 0 })}
          />
        </label>
      </div>

      <button
        type="button"
        className={styles.advancedToggle}
        aria-expanded={advanced}
        onClick={() => setAdvanced((o) => !o)}
      >
        {advanced ? 'הסתר חישוב ממתח וזרם' : 'חישוב מדויק ממתח וזרם'}
      </button>

      {advanced ? (
        <div className={styles.grid}>
          <label className={styles.field}>
            <span>מתח (V)</span>
            <input
              type="number"
              inputMode="decimal"
              dir="ltr"
              placeholder="230"
              value={v ?? ''}
              onChange={(e) => {
                const raw = e.target.value
                onChange({ voltage: raw === '' ? null : Number(raw) })
              }}
            />
          </label>
          <label className={styles.field}>
            <span>זרם (A)</span>
            <input
              type="number"
              inputMode="decimal"
              dir="ltr"
              placeholder="8.7"
              value={i ?? ''}
              onChange={(e) => {
                const raw = e.target.value
                onChange({ current: raw === '' ? null : Number(raw) })
              }}
            />
          </label>
        </div>
      ) : null}

      {derived != null ? (
        <p className={styles.derived}>הספק מחושב: {derived}W (מתח × זרם)</p>
      ) : null}

      {result && tariff ? (
        <div className={styles.result}>
          <p className={styles.cost}>
            {formatMoney(result.costInclVat, tariff.currencySymbol)}
          </p>
          <p className={styles.sub}>
            {formatKwh(result.energyKwh)} · כולל מע״מ
          </p>
        </div>
      ) : null}
    </section>
  )
}
