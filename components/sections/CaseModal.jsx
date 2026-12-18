'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiTerminal, FiX } from 'react-icons/fi'
import styles from '@/styles/sections/CaseModal.module.css'

export default function CaseModal({ project, total, onClose, onPrev, onNext }) {
  useEffect(() => {
    if (!project) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onPrev()
      if (e.key === 'ArrowRight') onNext()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [project, onClose, onPrev, onNext])

  if (!project) return null

  const cleanUrl = project.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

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
          <span className={styles.counter}>{`${project.index} / ${String(total).padStart(2, '0')} · ${project.type}`}</span>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close modal">
            <span>CLOSE</span>
            <FiX size={15} />
          </button>
        </div>

        <div className={styles.grid}>
          {project.image ? (
            <div className={styles.shotWrap}>
              <div className={styles.browserBar}>
                <span className={styles.dots}><i /><i /><i /></span>
                <span className={styles.url}>{cleanUrl}</span>
              </div>
              <Image
                src={project.image}
                alt={`${project.title} live website`}
                width={1440}
                height={900}
                className={styles.shot}
                priority
              />
            </div>
          ) : (
            <div className={styles.archPanel}>
              <div className={styles.browserBar}>
                <span className={styles.dots}><i /><i /><i /></span>
                <span className={styles.url}>{cleanUrl}</span>
              </div>
              <div className={styles.archBody}>
                <div className={styles.archHead}>
                  <FiTerminal size={15} />
                  <span>{`INFRASTRUCTURE SPEC // ${project.category}`}</span>
                </div>
                <div className={styles.archGrid}>
                  {project.metrics.map((m) => (
                    <div key={m.label} className={styles.archCard}>
                      <strong>{m.value}</strong>
                      <span>{m.label}</span>
                    </div>
                  ))}
                </div>
                <div className={styles.archStack}>
                  <span className={styles.archSub}>VERIFIED SYSTEM COMPONENTS</span>
                  <div className={styles.archTags}>
                    {project.tech.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className={styles.info}>
            <div>
              <h2 id="modal-title" className={styles.title}>{project.title}</h2>
              <p className={styles.subtitle}>{`${project.subtitle} · ${project.year}`}</p>
              <p className={styles.desc}>{project.desc}</p>

              <div className={styles.metrics}>
                {project.metrics.map((m) => (
                  <div key={m.label} className={styles.metric}>
                    <strong>{m.value}</strong>
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>

              <div className={styles.tags}>
                {project.tech.slice(0, 6).map((t) => (
                  <span key={t} className={styles.tag}>{t}</span>
                ))}
              </div>
            </div>

            <div className={styles.bottom}>
              <div className={styles.links}>
                <a href={project.link} target="_blank" rel="noopener noreferrer" className={styles.primaryBtn}>
                  <span>{project.linkLabel || 'Visit Live Site'}</span>
                  <FiArrowUpRight size={14} />
                </a>
                {project.repo && project.repo !== project.link && (
                  <a href={project.repo} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                    <span>GitHub</span>
                    <FiArrowUpRight size={14} />
                  </a>
                )}
              </div>

              <div className={styles.stepRow}>
                <button type="button" onClick={onPrev} className={styles.stepBtn}>
                  <FiArrowLeft size={13} />
                  <span>PREV</span>
                </button>
                <button type="button" onClick={onNext} className={styles.stepBtn}>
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
