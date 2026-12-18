'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import { FiArrowUpRight, FiArrowLeft, FiArrowRight, FiX } from 'react-icons/fi'
import { audioEngine } from '@/lib/audioEngine'
import styles from '@/styles/sections/ProjectModal.module.css'

export default function ProjectModal({ project, total, onClose, onPrev, onNext }) {
  useEffect(() => {
    if (!project) return
    function onKey(e) {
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

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audioEngine.pluck(1, 0.14)
          onClose()
        }
      }}
    >
      <div className={styles.sheet}>
        <div className={styles.topRow}>
          <div className={styles.metaLine}>
            <span className={styles.indexTag}>{project.index} / {String(total).padStart(2, '0')}</span>
            <span>{project.category}</span>
            <span>·</span>
            <span>{project.year}</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => {
              audioEngine.pluck(1, 0.14)
              onClose()
            }}
            aria-label="Close case study"
          >
            <span>CLOSE</span>
            <FiX size={16} />
          </button>
        </div>

        <div className={styles.grid}>
          <div className={styles.visualCol}>
            <div className={styles.plateWrap}>
              <Image
                src={project.image}
                alt={`${project.title} architecture and telemetry board`}
                width={1600}
                height={1000}
                className={styles.plateImg}
                priority
              />
            </div>

            <div className={styles.metricsRow}>
              {project.metrics.map((m) => (
                <div key={m.label} className={styles.metricCell}>
                  <span className={styles.metricVal}>{m.value}</span>
                  <span className={styles.metricLbl}>{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.infoCol}>
            <div>
              <p className={styles.eyebrow}>{project.type}</p>
              <h2 id="case-study-title" className={`font-editorial ${styles.title}`}>
                {project.title}
              </h2>
              <p className={styles.subtitle}>{project.subtitle}</p>
              <p className={styles.desc}>{project.desc}</p>

              <div className={styles.techList}>
                {project.tech.map((t) => (
                  <span key={t} className={styles.techChip}>{t}</span>
                ))}
              </div>
            </div>

            <div className={styles.actionsBlock}>
              <div className={styles.linksRow}>
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.primaryBtn}
                >
                  <span>{project.linkLabel}</span>
                  <FiArrowUpRight size={15} />
                </a>
                {project.repo && project.repo !== project.link && (
                  <a
                    href={project.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryBtn}
                  >
                    <span>Source Code</span>
                    <FiArrowUpRight size={15} />
                  </a>
                )}
              </div>

              <div className={styles.stepNav}>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.pluck(3, 0.14, -0.25)
                    onPrev()
                  }}
                  className={styles.stepBtn}
                >
                  <FiArrowLeft size={14} />
                  <span>PREVIOUS WORK</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.pluck(5, 0.14, 0.25)
                    onNext()
                  }}
                  className={styles.stepBtn}
                >
                  <span>NEXT WORK</span>
                  <FiArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
