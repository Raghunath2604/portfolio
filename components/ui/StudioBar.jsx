'use client'

import { useEffect, useState } from 'react'
import { FiArrowUpRight } from 'react-icons/fi'
import { ambientAudio } from '@/lib/ambientAudio'
import profile from '@/data/profile.json'
import styles from '@/styles/ui/StudioBar.module.css'

const SPOTIFY_TIMELESS = 'https://open.spotify.com/track/0FIDCNYYjNvPVimz5icugS'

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
  onToggleZeroGravity,
  onNavigate,
}) {
  const [time, setTime] = useState('')
  const [soundOn, setSoundOn] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setTime(getIST()))
    const id = setInterval(() => setTime(getIST()), 20000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(id)
    }
  }, [])

  async function handleSound() {
    const playing = await ambientAudio.toggle()
    setSoundOn(playing)
  }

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
          <a
            href={SPOTIFY_TIMELESS}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.trackLink}
            title="Play The Weeknd & Playboi Carti — Timeless on Spotify"
          >
            <span>TIMELESS</span>
            <FiArrowUpRight size={12} />
          </a>

          <button
            type="button"
            onClick={handleSound}
            className={styles.soundBtn}
            aria-pressed={soundOn}
          >
            <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
            <span className={`${styles.line} ${soundOn ? styles.lineOn : ''}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      <footer className={styles.footer}>
        <span className={styles.copy}>{`2026 © ${profile.name.full.toUpperCase()}`}</span>

        <span className={styles.hint}>
          {activeView === 'works' ? 'SCROLL TO ORBIT · CLICK ANY SITE' : 'SCROLL OR USE TOP NAV'}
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
