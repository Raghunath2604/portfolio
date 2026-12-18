'use client'

import { useEffect, useRef } from 'react'
import { FiArrowUpRight, FiMusic, FiPause, FiPlay, FiX } from 'react-icons/fi'
import { ambientAudio } from '@/lib/ambientAudio'
import styles from '@/styles/ui/MusicDock.module.css'

const SPOTIFY_EMBED = 'https://open.spotify.com/embed/track/0FIDCNYYjNvPVimz5icugS?utm_source=generator&theme=0'
const SPOTIFY_LINK = 'https://open.spotify.com/track/0FIDCNYYjNvPVimz5icugS'

export default function MusicDock({ open, soundOn, onToggleSound, onClose }) {
  const barRefs = useRef([])

  useEffect(() => {
    if (!open) return
    let raf = 0
    const pump = () => {
      const { bars } = ambientAudio.getLevels()
      barRefs.current.forEach((el, i) => {
        if (!el) return
        const h = soundOn ? Math.max(0.18, Math.min(1, bars[i] * 1.15 + 0.12)) : 0.14
        el.style.transform = `scaleY(${h.toFixed(3)})`
      })
      raf = requestAnimationFrame(pump)
    }
    raf = requestAnimationFrame(pump)
    return () => cancelAnimationFrame(raf)
  }, [open, soundOn])

  if (!open) return null

  return (
    <aside className={styles.dock} aria-label="Music player">
      <div className={styles.top}>
        <div className={styles.titleRow}>
          <FiMusic size={12} className={styles.icon} />
          <span>NOW PLAYING · TIMELESS</span>
        </div>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close music player">
          <FiX size={14} />
        </button>
      </div>

      {/* Official Spotify embed: plays The Weeknd & Playboi Carti — Timeless legally in-page */}
      <div className={styles.embedWrap}>
        <iframe
          src={SPOTIFY_EMBED}
          width="100%"
          height="152"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          title="The Weeknd, Playboi Carti — Timeless on Spotify"
          className={styles.iframe}
        />
      </div>

      <div className={styles.synthRow}>
        <button type="button" onClick={onToggleSound} className={`${styles.beatBtn} ${soundOn ? styles.beatOn : ''}`}>
          {soundOn ? <FiPause size={12} /> : <FiPlay size={12} />}
          <span>{soundOn ? 'PAUSE 118 BPM BEAT' : 'PLAY 118 BPM BEAT'}</span>
        </button>

        <div className={styles.eq} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              ref={(el) => { barRefs.current[i] = el }}
              className={styles.bar}
            />
          ))}
        </div>
      </div>

      <div className={styles.metaRow}>
        <span className={styles.note}>Original audio-reactive synth beat + official Spotify preview</span>
        <a href={SPOTIFY_LINK} target="_blank" rel="noopener noreferrer" className={styles.extLink}>
          <span>SPOTIFY</span>
          <FiArrowUpRight size={11} />
        </a>
      </div>
    </aside>
  )
}
