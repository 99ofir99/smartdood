import { formatSiteLabel } from '../../lib/siteLabel.ts'
import type { SitePickerProps } from '../../types/devices-ui.ts'
import styles from './SitePicker.module.css'

export function SitePicker({
  sites,
  selectedSiteId,
  loading,
  onSelect,
}: SitePickerProps) {
  if (loading && sites.length === 0) {
    return (
      <div className={styles.wrap} aria-busy="true">
        <span className="text-secondary">טוען אתרים…</span>
      </div>
    )
  }

  if (sites.length === 0) {
    return (
      <div className={styles.wrap}>
        <p className="text-muted">אין אתרים בחשבון.</p>
      </div>
    )
  }

  // Single home site — no banner; site is already selected
  if (sites.length === 1) {
    return null
  }

  return (
    <div className={styles.wrap}>
      <label className={styles.label} htmlFor="site-picker">
        אתר
      </label>
      <select
        id="site-picker"
        className={styles.select}
        value={selectedSiteId ?? ''}
        onChange={(e) => onSelect(e.target.value)}
        disabled={loading}
      >
        {sites.map((site) => (
          <option key={site.id} value={site.id}>
            {formatSiteLabel(site)}
          </option>
        ))}
      </select>
    </div>
  )
}
