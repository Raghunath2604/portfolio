'use client'

import { useEffect, useState } from 'react'
import { audioEngine } from '@/lib/audioEngine'
import profile from '@/data/profile.json'
import styles from '@/styles/ui/StudioHud.module.css'

function formatIST() {
  return new Date().toLocaleTimeString('en-US', {
    timeZone: profile.location.timezone || 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export default function StudioHud({
  activeSection,
  isDarkSurface,
  scrollPct,
  zeroGravity,
  onToggleZeroGravity,
  onNavigate,
  onOpenCredentials,
}) {
  const [istTime, setIstTime] = useState('')
  const [soundOn, setSoundOn] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setIstTime(formatIST()))
    const id = setInterval(() => setIstTime(formatIST()), 15000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(id)
    }
  }, [])

  async function handleToggleSound() {
    const next = await audioEngine.toggle()
    setSoundOn(next)
  }

  return (
    <>
      <div
        className={styles.progressBar}
        aria-hidden="true"
        style={{ transform: `scaleX(${Math.max(0.01, Math.min(1, scrollPct))})` }}
      />
      <header className={`${styles.header} ${isDarkSurface ? styles.dark : ''}`}>
        <div className={styles.leftGroup}>
          <button
            type="button"
            className={styles.markBtn}
            onClick={() => onNavigate('works')}
            aria-label={`${profile.name.full} — back to top`}
          >
            <svg width="28" height="18" viewBox="0 0 28 18" fill="none" aria-hidden="true">
              <ellipse cx="14" cy="9" rx="12" ry="6.8" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="14" cy="9" r="2.2" fill="#c93b2b" />
            </svg>
            <span className={styles.wordmark}>RG</span>
          </button>

          <span className={styles.clock}>
            <span className={styles.clockCity}>BENGALURU [{profile.location.code}]</span>{' '}
            <strong className={styles.clockTime}>{istTime || '--:--'}</strong>{' '}
            <span className={styles.clockZone}>IST</span>
          </span>
        </div>

        <nav className={styles.nav} aria-label="Primary navigation">
          {[
            { id: 'works', label: 'WORKS' },
            { id: 'about', label: 'ABOUT' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`${styles.navBtn} ${activeSection === item.id ? styles.navActive : ''}`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenCredentials}
            className={styles.navBtn}
          >
            CREDENTIALS
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className={`${styles.navBtn} ${activeSection === 'contact' ? styles.navActive : ''}`}
          >
            CONTACT
          </button>
        </nav>

        <div className={styles.rightGroup}>
          <button
            type="button"
            onClick={handleToggleSound}
            className={styles.soundBtn}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute ambient string audio' : 'Enable ambient string audio'}
          >
            <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
            <span className={styles.eq} aria-hidden="true">
              <i className={soundOn ? styles.eqActive : ''} />
              <i className={soundOn ? styles.eqActive : ''} />
              <i className={soundOn ? styles.eqActive : ''} />
              <i className={soundOn ? styles.eqActive : ''} />
            </span>
          </button>
        </div>
      </header>

      <footer className={`${styles.footerBar} ${isDarkSurface ? styles.dark : ''}`}>
        <div className={styles.copy}>
          <span>2026 © {profile.name.full.toUpperCase()}</span>
          <span className={styles.sep}>·</span>
          <span className={styles.pct}>{String(Math.round(scrollPct * 100)).padStart(3, '0')}%</span>
        </div>

        <button
          type="button"
          className={`${styles.gravityBtn} ${activeSection !== 'works' ? styles.gravityHidden : ''}`}
          onClick={onToggleZeroGravity}
          aria-pressed={zeroGravity}
        >
          <span>ZERO GRAVITY</span>
          <span className={`${styles.switchTrack} ${zeroGravity ? styles.switchOn : ''}`} aria-hidden="true">
            <span className={styles.switchThumb} />
          </span>
        </button>
      </footer>
    </>
  )
}
