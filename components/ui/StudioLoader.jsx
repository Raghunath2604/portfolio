'use client'

import { useEffect, useState } from 'react'
import styles from '@/styles/ui/StudioLoader.module.css'

const PRELOAD_URLS = [
  '/assets/fall-000.webp',
  '/assets/fall-045.webp',
  '/assets/fall-090.webp',
  '/assets/fall-135.webp',
  '/assets/fall-180.webp',
  '/assets/fall-225.webp',
  '/assets/fall-270.webp',
  '/assets/fall-315.webp',
  '/assets/fall-clay.webp',
]

export default function StudioLoader({ onReady }) {
  const [pct, setPct] = useState(0)
  const [phase, setPhase] = useState('loading') // 'loading' | 'exiting' | 'done'

  useEffect(() => {
    let active = true
    let finished = false
    let loaded = 0
    const total = PRELOAD_URLS.length

    const finish = () => {
      if (!active || finished) return
      finished = true
      setPct(100)
      onReady?.()
      setTimeout(() => {
        if (!active) return
        setPhase('exiting')
        setTimeout(() => {
          if (active) setPhase('done')
        }, 620)
      }, 120)
    }

    // Never stall first paint past 1.5s even on slow networks
    const cap = setTimeout(finish, 1500)

    PRELOAD_URLS.forEach((url) => {
      const img = new window.Image()
      const done = () => {
        if (!active || finished) return
        loaded += 1
        setPct(Math.round((loaded / total) * 100))
        if (loaded >= total) {
          clearTimeout(cap)
          finish()
        }
      }
      img.onload = done
      img.onerror = done
      img.src = url
    })

    return () => {
      active = false
      clearTimeout(cap)
    }
  }, [onReady])

  if (phase === 'done') return null

  return (
    <div
      className={`${styles.curtain} ${phase === 'exiting' ? styles.exiting : ''}`}
      aria-hidden={phase === 'exiting'}
      role="status"
      aria-label="Loading portfolio"
    >
      <div className={styles.inner}>
        <div className={styles.markWrap}>
          <svg width="56" height="32" viewBox="0 0 32 18" fill="none" aria-hidden="true" className={styles.mark}>
            <ellipse cx="16" cy="9" rx="14" ry="7" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="16" cy="9" r="2.7" fill="#E11D48" className={styles.iris} />
          </svg>
        </div>
        <div className={styles.barTrack} aria-hidden="true">
          <div className={styles.barFill} style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <div className={styles.meta}>
          <span>RAGHUNATHAREDDY GR</span>
          <span className={styles.num}>{String(pct).padStart(3, '0')}</span>
        </div>
      </div>
    </div>
  )
}
