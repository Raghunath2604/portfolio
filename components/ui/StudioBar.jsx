'use client'

import { useEffect, useState } from 'react'
import { FiList, FiMoon, FiPlay, FiSun } from 'react-icons/fi'
import profile from '@/data/profile.json'
import styles from '@/styles/ui/StudioBar.module.css'

const VIEWS = [
  { id: 'works', label: 'WORKS', short: 'WORKS' },
  { id: 'about', label: 'ABOUT', short: 'ABOUT' },
  { id: 'work', label: 'WORK', short: 'WORK' },
  { id: 'index', label: 'INDEX', short: 'INDEX' },
  { id: 'contact', label: 'CONTACT', short: 'CONTACT' },
]

function getIST() {
  return new Date().toLocaleTimeString('en-US', {
    timeZone: profile.location.timezone || 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export default function StudioBar({
  activeView,
  zeroGravity,
  themeMode,
  musicPlaying,
  musicLoading,
  dockOpen,
  onToggleZeroGravity,
  onToggleTheme,
  onToggleMusic,
  onToggleDock,
  onOpenPalette,
  onNavigate,
}) {
  const [time, setTime] = useState('')

  useEffect(() => {
    const raf = requestAnimationFrame(() => setTime(getIST()))
    const id = setInterval(() => setTime(getIST()), 20000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(id)
    }
  }, [])

  return (
    <>
      <header className={styles.header}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.logoBtn}
            onClick={() => onNavigate('works')}
            aria-label={profile.name.full}
            data-cursor="TOP"
          >
            <svg width="34" height="19" viewBox="0 0 32 18" fill="none" aria-hidden="true" className={styles.eyeSvg}>
              <ellipse cx="16" cy="9" rx="14" ry="7" stroke="currentColor" strokeWidth="2.1" className={styles.eyeLid} />
              <circle cx="16" cy="9" r="2.6" fill="#E11D48" className={styles.eyeIris} />
            </svg>
          </button>

          <span className={styles.clock}>
            {`BENGALURU [IN] `}
            <strong>{time || '--:--'}</strong>
            {` IST`}
          </span>
        </div>

        <nav className={styles.nav} aria-label="Main navigation">
          {VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => onNavigate(view.id)}
              className={`${styles.navLink} ${activeView === view.id ? styles.active : ''}`}
            >
              <span className={styles.navLabelFull}>{view.label}</span>
              <span className={styles.navLabelShort}>{view.short}</span>
            </button>
          ))}
        </nav>

        <div className={styles.right}>
          <button
            type="button"
            onClick={onToggleTheme}
            className={styles.iconBtn}
            aria-label={themeMode === 'dark' ? 'Switch to light studio mode' : 'Switch to dark mode'}
            title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {themeMode === 'dark' ? <FiSun size={13} /> : <FiMoon size={13} />}
          </button>

          <div className={styles.musicGroup}>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`${styles.musicBtn} ${musicPlaying ? styles.musicPlaying : ''}`}
              aria-pressed={musicPlaying}
              data-cursor={musicPlaying ? 'PAUSE' : 'PLAY'}
              title="Play/Pause Kendrick Lamar, SZA — All The Stars"
            >
              <span>{musicLoading ? 'LOADING' : musicPlaying ? 'SOUND ON' : 'ALL THE STARS'}</span>
              {musicPlaying ? (
                <span className={styles.eqBars} aria-hidden="true">
                  <i /><i /><i />
                </span>
              ) : (
                <>
                  <span className={styles.soundDash} aria-hidden="true" />
                  <FiPlay size={11} className={styles.mobilePlayIcon} aria-hidden="true" />
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleDock}
              className={`${styles.dockBtn} ${dockOpen ? styles.dockBtnOpen : ''}`}
              aria-expanded={dockOpen}
              aria-label="Open full song embed"
              title="Open full YouTube/Spotify player"
            >
              <FiList size={12} />
            </button>
          </div>
        </div>
      </header>

      <footer className={styles.footer}>
        <span className={styles.copy}>{`2026 © ${profile.name.full.toUpperCase()}`}</span>

        <button
          type="button"
          className={styles.hintBtn}
          onClick={onOpenPalette}
          title="Open quick jump command palette (Cmd+K / Ctrl+K)"
        >
          <span>{activeView === 'works' ? 'DRAG TO SPIN · SCROLL TO FALL' : 'SCROLL THROUGH CHAPTERS'}</span>
          <kbd className={styles.cmdKey}>⌘K</kbd>
        </button>

        <button
          type="button"
          className={`${styles.gravityBtn} ${activeView !== 'works' ? styles.hidden : ''}`}
          onClick={onToggleZeroGravity}
          aria-pressed={zeroGravity}
        >
          <span>ZERO GRAVITY</span>
          <span className={`${styles.track} ${zeroGravity ? styles.trackOn : ''}`} aria-hidden="true">
            <span className={styles.thumb} />
          </span>
        </button>
      </footer>
    </>
  )
}
