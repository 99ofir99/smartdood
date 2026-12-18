import { NavLink } from 'react-router-dom'
import type { AppShellViewProps } from '../../types/layout.ts'
import styles from './AppShell.module.css'

export function AppShellView({
  children,
  title,
  userLabel,
  onLogout,
  logoutLabel = 'יציאה',
  navItems,
}: AppShellViewProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.logoMark} aria-hidden />
          <BrandBlock title={title} />
        </div>
        <div className={styles.headerActions}>
          {userLabel ? (
            <span className={styles.user}>{userLabel}</span>
          ) : null}
          {onLogout ? (
            <button type="button" className={styles.logout} onClick={onLogout}>
              {logoutLabel}
            </button>
          ) : null}
        </div>
      </header>

      <nav className={styles.nav} aria-label="ניווט ראשי">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <main className={styles.main}>{children}</main>
    </div>
  )
}

function BrandBlock({ title }: { title?: string }) {
  return (
    <div>
      <p className={styles.appName}>SmartDood</p>
      {title ? (
        <h1 className={styles.pageTitle} key={title}>
          {title}
        </h1>
      ) : null}
    </div>
  )
}
