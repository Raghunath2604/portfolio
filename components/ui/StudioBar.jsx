'use client'

import { useEffect, useRef, useState } from 'react'
import { FiDisc, FiMoon, FiSun } from 'react-icons/fi'
import { ambientAudio } from '@/lib/ambientAudio'
import profile from '@/data/profile.json'
import styles from '@/styles/ui/StudioBar.module.css'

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
  soundOn,
  playerOpen,
  onToggleZeroGravity,
  onToggleTheme,
  onToggleSound,
  onTogglePlayer,
  onNavigate,
}) {
  const [time, setTime] = useState('')
  const eqRefs = useRef([])

  useEffect(() => {
    const raf = requestAnimationFrame(() => setTime(getIST()))
    const id = setInterval(() => setTime(getIST()), 20000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(id)
    }
  }, [])

  useEffect(() => {
    let raf = 0
    const pump = () => {
      const { bars } = ambientAudio.getLevels()
      const idleWave = [0.34, 0.62, 0.9, 0.54, 0.3]
      eqRefs.current.forEach((el, i) => {
        if (!el) return
        const h = soundOn ? Math.max(0.22, Math.min(1, bars[i] * 1.2 + 0.14)) : idleWave[i]
        el.style.transform = `scaleY(${h.toFixed(3)})`
      })
      raf = requestAnimationFrame(pump)
    }
    raf = requestAnimationFrame(pump)
    return () => cancelAnimationFrame(raf)
  }, [soundOn])

  return (
    <>
      <header className={styles.header}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.logoBtn}
            onClick={() => onNavigate('works')}
            aria-label={profile.name.full}
          >
            <svg width="32" height="18" viewBox="0 0 32 18" fill="none" aria-hidden="true">
              <ellipse cx="16" cy="9" rx="14" ry="7" stroke="currentColor" strokeWidth="2.1" />
              <circle cx="16" cy="9" r="2.6" fill="#E11D48" />
            </svg>
          </button>

          <span className={styles.clock}>
            {`BENGALURU [IN] `}
            <strong>{time || '--:--'}</strong>
            {` IST`}
          </span>
        </div>

        <nav className={styles.nav} aria-label="Main navigation">
          {['works', 'about', 'contact'].map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => onNavigate(view)}
              className={`${styles.navLink} ${activeView === view ? styles.active : ''}`}
            >
              {view.toUpperCase()}
            </button>
          ))}
        </nav>

        <div className={styles.right}>
          <button
            type="button"
            onClick={onToggleTheme}
            className={styles.modeBtn}
            aria-label={themeMode === 'noir' ? 'Switch to light studio mode' : 'Switch to noir dark mode'}
            title={themeMode === 'noir' ? 'Light Studio Mode' : 'Noir Midnight Mode'}
          >
            {themeMode === 'noir' ? <FiSun size={13} /> : <FiMoon size={13} />}
          </button>

          <button
            type="button"
            onClick={onTogglePlayer}
            className={`${styles.trackBtn} ${playerOpen ? styles.trackBtnOn : ''}`}
            aria-expanded={playerOpen}
            title="Open official Timeless Spotify player & 118 BPM reactive beat"
          >
            <FiDisc size={12} className={playerOpen || soundOn ? styles.spin : ''} />
            <span>TIMELESS</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={styles.soundBtn}
            aria-pressed={soundOn}
            title="Toggle original 118 BPM audio-reactive nocturnal synth beat"
          >
            <span className={styles.soundLabel}>{soundOn ? 'BEAT ON' : 'PLAY BEAT'}</span>
            <span className={styles.eq} aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <i
                  key={i}
                  ref={(el) => { eqRefs.current[i] = el }}
                  className={`${styles.eqBar} ${soundOn ? styles.eqBarOn : ''}`}
                />
              ))}
            </span>
          </button>
        </div>
      </header>

      <footer className={styles.footer}>
        <span className={styles.copy}>{`2026 © ${profile.name.full.toUpperCase()}`}</span>

        <span className={styles.hint}>
          {activeView === 'works' ? 'DRAG TO ORBIT · SCROLL TO MORPH · CLICK ANY SITE' : 'SCROLL OR USE TOP NAV'}
        </span>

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
