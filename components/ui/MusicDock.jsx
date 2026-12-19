'use client'

import { FiArrowUpRight, FiPause, FiPlay, FiX } from 'react-icons/fi'
import { SPOTIFY_ALL_THE_STARS, YT_ALL_THE_STARS_EMBED } from '@/lib/musicPlayer'
import styles from '@/styles/ui/MusicDock.module.css'

export default function MusicDock({
  open,
  playing,
  loading,
  progress,
  onTogglePlay,
  onClose,
}) {
  if (!open) return null

  return (
    <aside className={styles.dock} aria-label="Track player">
      <div className={styles.top}>
        <div className={styles.meta}>
          <strong>All The Stars</strong>
          <span>Kendrick Lamar, SZA</span>
        </div>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close player">
          <FiX size={14} />
        </button>
      </div>

      {/* Direct HTML5 instant studio preview */}
      <div className={styles.previewRow}>
        <button type="button" onClick={onTogglePlay} className={styles.playBtn}>
          {playing ? <FiPause size={13} /> : <FiPlay size={13} />}
          <span>{loading ? 'LOADING...' : playing ? 'PAUSE TRACK' : 'PLAY PREVIEW'}</span>
        </button>
        <div className={styles.progressTrack} aria-hidden="true">
          <div className={styles.progressFill} style={{ width: `${Math.min(100, progress * 100).toFixed(1)}%` }} />
        </div>
      </div>

      {/* Official full-length KendrickLamarVEVO YouTube embed (eager load on open) */}
      <div className={styles.embedWrap}>
        <iframe
          src={YT_ALL_THE_STARS_EMBED}
          title="Kendrick Lamar, SZA - All The Stars"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className={styles.iframe}
        />
      </div>

      <div className={styles.foot}>
        <span>Full track via VEVO embed or Spotify</span>
        <a href={SPOTIFY_ALL_THE_STARS} target="_blank" rel="noopener noreferrer" className={styles.ext}>
          <span>SPOTIFY</span>
          <FiArrowUpRight size={11} />
        </a>
      </div>
    </aside>
  )
}
