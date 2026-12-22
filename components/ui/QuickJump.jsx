'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  FiArrowUpRight,
  FiCommand,
  FiCompass,
  FiCopy,
  FiDownload,
  FiMoon,
  FiPause,
  FiPlay,
  FiSearch,
  FiSun,
  FiX,
  FiZap,
} from 'react-icons/fi'
import profile from '@/data/profile.json'
import styles from '@/styles/ui/QuickJump.module.css'

const SECTIONS = [
  { id: 'works', label: 'WORKS', hint: '8-angle freefall vortex' },
  { id: 'about', label: 'ABOUT', hint: 'Bio, numbers & clay centerpiece' },
  { id: 'work', label: 'WORK', hint: 'Four featured case studies' },
  { id: 'index', label: 'INDEX', hint: 'All 10 projects, experience & skills' },
  { id: 'contact', label: 'CONTACT', hint: 'Get in touch & socials' },
]

export default function QuickJump({
  open,
  projects,
  themeMode,
  zeroGravity,
  musicPlaying,
  onClose,
  onNavigate,
  onSelectProject,
  onToggleTheme,
  onToggleZeroGravity,
  onToggleMusic,
}) {
  const router = useRouter()
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const [copied, setCopied] = useState(false)

  const items = useMemo(() => {
    const navItems = SECTIONS.map((s) => ({
      id: `nav-${s.id}`,
      group: 'SECTIONS',
      label: s.label,
      meta: s.hint,
      icon: 'compass',
      run: () => onNavigate(s.id),
    }))

    const projectItems = projects.map((p) => ({
      id: `proj-${p.id}`,
      group: 'PROJECTS',
      label: p.title,
      meta: p.metrics?.[0] ? `${p.metrics[0].value} ${p.metrics[0].label}` : p.category,
      badge: p.index,
      search: `${p.title} ${p.subtitle} ${p.category} ${(p.tech || []).join(' ')}`,
      icon: 'project',
      run: () => onSelectProject(p),
    }))

    const actionItems = [
      {
        id: 'act-cascade',
        group: 'ACTIONS',
        label: 'Open Cascade RecSys Console',
        meta: '/cascade',
        icon: 'link',
        run: () => router.push('/cascade'),
      },
      {
        id: 'act-mlops',
        group: 'ACTIONS',
        label: 'Visit mlopsde.me',
        meta: 'External',
        icon: 'link',
        run: () => window.open('https://www.mlopsde.me', '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'act-resume',
        group: 'ACTIONS',
        label: 'Download Resume PDF',
        meta: 'CV · 1 Page',
        search: 'resume cv pdf download',
        icon: 'download',
        run: () => {
          const a = document.createElement('a')
          a.href = '/Raghunathareddy_GR_Resume.pdf'
          a.download = 'Raghunathareddy_GR_Resume.pdf'
          a.click()
        },
      },
      {
        id: 'act-email',
        group: 'ACTIONS',
        label: copied ? 'Email Copied!' : 'Copy Email Address',
        meta: profile.email,
        icon: 'copy',
        run: async () => {
          try {
            await navigator.clipboard.writeText(profile.email)
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          } catch {
            window.open(`mailto:${profile.email}`, '_self')
          }
        },
      },
      {
        id: 'act-theme',
        group: 'ACTIONS',
        label: themeMode === 'dark' ? 'Switch to Light Studio Mode' : 'Switch to Dark Mode',
        meta: themeMode === 'dark' ? 'Dark active' : 'Light active',
        icon: themeMode === 'dark' ? 'sun' : 'moon',
        run: () => onToggleTheme(),
      },
      {
        id: 'act-zerog',
        group: 'ACTIONS',
        label: zeroGravity ? 'Disable Zero Gravity Drift' : 'Enable Zero Gravity Drift',
        meta: zeroGravity ? 'On' : 'Off',
        icon: 'zap',
        run: () => onToggleZeroGravity(),
      },
      {
        id: 'act-music',
        group: 'ACTIONS',
        label: musicPlaying ? 'Pause All The Stars' : 'Play All The Stars',
        meta: 'Kendrick Lamar, SZA',
        icon: musicPlaying ? 'pause' : 'play',
        run: () => onToggleMusic(),
      },
    ]

    const all = [...navItems, ...projectItems, ...actionItems]
    const q = query.trim().toLowerCase()
    if (!q) return all
    return all.filter((item) =>
      `${item.label} ${item.meta || ''} ${item.search || ''} ${item.group}`.toLowerCase().includes(q)
    )
  }, [copied, musicPlaying, onNavigate, onSelectProject, onToggleMusic, onToggleTheme, onToggleZeroGravity, projects, query, router, themeMode, zeroGravity])

  useEffect(() => {
    if (!open) return
    const raf = requestAnimationFrame(() => {
      setQuery('')
      setActiveIdx(0)
      inputRef.current?.focus()
    })
    return () => cancelAnimationFrame(raf)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0))
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault()
        const target = items[activeIdx]
        target.run()
        if (target.id !== 'act-email') onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeIdx, items, onClose, open])

  if (!open) return null

  const groups = ['SECTIONS', 'PROJECTS', 'ACTIONS']

  const renderIcon = (kind) => {
    if (kind === 'compass') return <FiCompass size={13} />
    if (kind === 'download') return <FiDownload size={13} />
    if (kind === 'copy') return <FiCopy size={13} />
    if (kind === 'sun') return <FiSun size={13} />
    if (kind === 'moon') return <FiMoon size={13} />
    if (kind === 'zap') return <FiZap size={13} />
    if (kind === 'play') return <FiPlay size={13} />
    if (kind === 'pause') return <FiPause size={13} />
    return <FiArrowUpRight size={13} />
  }

  let flatCursor = 0

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation command palette"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className={styles.panel}>
        <div className={styles.inputRow}>
          <FiSearch size={14} className={styles.searchIcon} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIdx(0) }}
            placeholder="Jump to a section, project, or action..."
            className={styles.input}
            aria-label="Search commands"
          />
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close quick jump">
            <FiX size={14} />
          </button>
        </div>

        <div className={styles.list}>
          {items.length === 0 ? (
            <p className={styles.empty}>No matches for &ldquo;{query}&rdquo;.</p>
          ) : (
            groups.map((grp) => {
              const subset = items.filter((it) => it.group === grp)
              if (!subset.length) return null
              return (
                <div key={grp} className={styles.group}>
                  <span className={styles.groupLabel}>{grp}</span>
                  {subset.map((it) => {
                    const idx = flatCursor++
                    const active = idx === activeIdx
                    return (
                      <button
                        key={it.id}
                        type="button"
                        className={`${styles.row} ${active ? styles.rowActive : ''}`}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => {
                          it.run()
                          if (it.id !== 'act-email') onClose()
                        }}
                      >
                        <span className={styles.rowLead}>
                          {it.badge ? (
                            <span className={styles.badge}>{it.badge}</span>
                          ) : (
                            <span className={styles.iconSlot}>{renderIcon(it.icon)}</span>
                          )}
                          <span className={styles.rowLabel}>{it.label}</span>
                        </span>
                        <span className={styles.rowMeta}>{it.meta}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>

        <div className={styles.foot}>
          <span className={styles.footHint}>
            <FiCommand size={10} />
            <span>K · <kbd>1–5</kbd> · <kbd>M</kbd> · <kbd>G</kbd> · <kbd>T</kbd></span>
          </span>
          <span className={styles.footKeys}>
            <kbd>↑</kbd><kbd>↓</kbd> MOVE · <kbd>↵</kbd> GO · <kbd>ESC</kbd> CLOSE
          </span>
        </div>
      </div>
    </div>
  )
}
