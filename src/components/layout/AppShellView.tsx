import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { takePendingSwipeEnter } from '../../lib/swipeTransition.ts'
import type { AppShellViewProps } from '../../types/layout.ts'
import styles from './AppShell.module.css'

export function AppShellView({
  children,
  title,
  userLabel,
  onLogout,
  logoutLabel = 'יציאה',
  navItems,
  swipe,
}: AppShellViewProps) {
  const [enterDir, setEnterDir] = useState<'next' | 'prev' | null>(() =>
    takePendingSwipeEnter(),
  )

  useEffect(() => {
    if (!enterDir) return
    const id = window.setTimeout(() => setEnterDir(null), 260)
    return () => window.clearTimeout(id)
  }, [enterDir])

  const dragging = Boolean(swipe?.dragging)
  const dx = swipe?.dx ?? 0
  const opacity = dragging
    ? Math.max(0.72, 1 - Math.abs(dx) / (window.innerWidth || 390) / 2.4)
    : 1

  const mainClass = [
    styles.main,
    enterDir === 'next' ? styles.enterFromNext : '',
    enterDir === 'prev' ? styles.enterFromPrev : '',
    dragging ? styles.mainDragging : '',
  ]
    .filter(Boolean)
    .join(' ')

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

      <main
        className={mainClass}
        style={
          dragging
            ? { transform: `translate3d(${dx}px, 0, 0)`, opacity }
            : undefined
        }
      >
        {children}
      </main>
    </div>
  )
}

function BrandBlock({ title }: { title?: string }) {
  return (
    <div>
      <p className={styles.appName}>SmartDood</p>
      {title ? <h1 className={styles.pageTitle}>{title}</h1> : null}
    </div>
  )
}
