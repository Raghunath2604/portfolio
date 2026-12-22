'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiCheck, FiLink, FiLock, FiX } from 'react-icons/fi'
import styles from '@/styles/sections/CaseModal.module.css'

function projectSlug(project) {
  return String(project?.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export default function CaseModal({ project, total, onClose, onPrev, onNext }) {
  const [linkCopied, setLinkCopied] = useState(false)

  useEffect(() => {
    if (!project) return
    const raf = requestAnimationFrame(() => setLinkCopied(false))
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onPrev()
      if (e.key === 'ArrowRight') onNext()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [project, onClose, onPrev, onNext])

  if (!project) return null

  const copyShareUrl = async () => {
    const shareUrl = `${window.location.origin}/?project=${projectSlug(project)}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setLinkCopied(true)
      setTimeout(() => setLinkCopied(false), 1800)
    } catch {}
  }

  const isInternal = project.link.startsWith('/')
  const cleanUrl = isInternal
    ? `raghunath-portfolio-beta.vercel.app${project.link}`
    : project.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className={styles.card}>
        <div className={styles.top}>
          <span className={styles.counter}>
            <strong>{project.index}</strong>
            {` / ${String(total).padStart(2, '0')} · ${project.type}`}
          </span>
          <div className={styles.topRight}>
            <span className={styles.escHint}><kbd>ESC</kbd> TO CLOSE</span>
            <button type="button" className={styles.shareBtn} onClick={copyShareUrl} aria-label="Copy direct link to this case study">
              {linkCopied ? <FiCheck size={12} /> : <FiLink size={12} />}
              <span>{linkCopied ? 'COPIED' : 'SHARE'}</span>
            </button>
            <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close modal">
              <span>CLOSE</span>
              <FiX size={14} />
            </button>
          </div>
        </div>

        <div className={styles.grid}>
          <div className={styles.mediaCol}>
            {project.image ? (
              <div className={styles.shotWrap}>
                <div className={styles.browserBar}>
                  <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
                  <span className={styles.url}>{cleanUrl}</span>
                  <span className={styles.frameYear}>{project.year}</span>
                </div>
                <Image
                  src={project.image}
                  alt={`${project.title} preview`}
                  width={1440}
                  height={900}
                  className={styles.shot}
                  priority
                />
              </div>
            ) : (
              <div className={styles.specSheet}>
                <div className={styles.specHead}>
                  <span>{cleanUrl}</span>
                  <span>{project.year}</span>
                </div>
                <div className={styles.specMetrics}>
                  {project.metrics.map((m) => (
                    <div key={m.label} className={styles.specRow}>
                      <span>{m.label}</span>
                      <strong>{m.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {project.image && (
              <div className={styles.metrics}>
                {project.metrics.map((m) => (
                  <div key={m.label} className={styles.metric}>
                    <strong>{m.value}</strong>
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.tags}>
              {project.tech.slice(0, 8).map((t) => (
                <span key={t} className={styles.tag}>{t}</span>
              ))}
            </div>
          </div>

          <div className={styles.info}>
            <div className={styles.infoBody}>
              <h2 id="modal-title" className={styles.title}>{project.title}</h2>
              <p className={styles.subtitle}>{`${project.subtitle} · ${project.year}`}</p>
              <p className={styles.desc}>{project.desc}</p>

              {(project.problem || project.architecture) && (
                <div className={styles.detailSplit}>
                  {project.problem && (
                    <div className={styles.detailBlock}>
                      <span className={styles.detailLabel}>WHY</span>
                      <p className={styles.detailText}>{project.problem}</p>
                    </div>
                  )}
                  {project.architecture && (
                    <div className={styles.detailBlock}>
                      <span className={styles.detailLabel}>HOW IT WORKS</span>
                      <p className={styles.detailText}>{project.architecture}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className={styles.bottom}>
              <div className={styles.links}>
                {isInternal ? (
                  <Link href={project.link} className={styles.primaryBtn}>
                    <span>{project.linkLabel || 'Open Live Console'}</span>
                    <FiArrowUpRight size={14} />
                  </Link>
                ) : (
                  <a href={project.link} target="_blank" rel="noopener noreferrer" className={styles.primaryBtn}>
                    <span>{project.linkLabel || 'Visit Live Site'}</span>
                    <FiArrowUpRight size={14} />
                  </a>
                )}
                {project.repo && project.repo !== project.link && !project.repoPrivate && (
                  <a href={project.repo} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                    <span>GitHub</span>
                    <FiArrowUpRight size={14} />
                  </a>
                )}
                {project.repoPrivate && (
                  <span className={styles.privateNote}>
                    <FiLock size={11} />
                    <span>Private Repo · Demo Live</span>
                  </span>
                )}
              </div>

              <div className={styles.stepRow}>
                <button type="button" onClick={onPrev} className={styles.stepBtn}>
                  <FiArrowLeft size={13} />
                  <span>PREV</span>
                  <kbd>←</kbd>
                </button>
                <button type="button" onClick={onNext} className={styles.stepBtn}>
                  <kbd>→</kbd>
                  <span>NEXT</span>
                  <FiArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
