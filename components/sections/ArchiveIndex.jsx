'use client'

import { useState } from 'react'
import Image from 'next/image'
import { FiArrowUpRight } from 'react-icons/fi'
import { audioEngine } from '@/lib/audioEngine'
import profile from '@/data/profile.json'
import styles from '@/styles/sections/ArchiveIndex.module.css'

export default function ArchiveIndex({ onSelectProject }) {
  const [hovered, setHovered] = useState(null)
  const [pointer, setPointer] = useState({ x: 0, y: 0 })

  function handleMove(e) {
    setPointer({ x: e.clientX, y: e.clientY })
  }

  return (
    <section
      id="archive"
      className={styles.section}
      aria-label="Selected works archive"
      onMouseMove={handleMove}
      onMouseLeave={() => setHovered(null)}
    >
      <div className={styles.inner}>
        <div className={styles.headRow}>
          <div>
            <p className={styles.eyebrow}>[01 · SELECTED ARCHIVE]</p>
            <h2 className={`font-editorial ${styles.title}`}>
              Live Systems &amp; <span className={styles.italic}>Real Captures</span>
            </h2>
          </div>
          <span className={styles.statusChip}>
            <span className={styles.dot} aria-hidden="true" />
            {`${String(profile.projects.length).padStart(2, '0')} PRODUCTION & OPEN-SOURCE`}
          </span>
        </div>

        <div className={styles.tableHead} aria-hidden="true">
          <span>NO.</span>
          <span>SYSTEM</span>
          <span>DISCIPLINE</span>
          <span>DOMAIN</span>
          <span>YEAR</span>
          <span />
        </div>

        <ul className={styles.rows}>
          {profile.projects.map((proj) => {
            const isLive = !proj.link.includes('github.com')
            const domainLabel = proj.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')
            return (
              <li key={proj.id} className={styles.rowItem}>
                <button
                  type="button"
                  className={styles.rowBtn}
                  onMouseEnter={() => {
                    setHovered(proj)
                    audioEngine.pluck(proj.id, 0.09)
                  }}
                  onFocus={() => setHovered(proj)}
                  onBlur={() => setHovered(null)}
                  onClick={() => {
                    audioEngine.pluck(proj.id + 2, 0.16)
                    onSelectProject(proj)
                  }}
                >
                  <span className={styles.colIdx}>{proj.index}</span>
                  <span className={styles.colTitleWrap}>
                    <strong className={`font-editorial ${styles.colTitle}`}>{proj.title}</strong>
                    <span className={styles.colSub}>{proj.subtitle}</span>
                  </span>
                  <span className={styles.colType}>{proj.category}</span>
                  <span className={styles.colDomain}>
                    {isLive && <span className={styles.liveDot} aria-hidden="true" />}
                    {domainLabel}
                  </span>
                  <span className={styles.colYear}>{proj.year}</span>
                  <span className={styles.colArrow} aria-hidden="true">
                    <FiArrowUpRight size={16} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Refero-style floating real website preview following pointer */}
      {hovered && (
        <div
          className={styles.previewFloat}
          aria-hidden="true"
          style={{
            transform: `translate3d(${Math.min(Math.max(pointer.x + 28, 24), (typeof window !== 'undefined' ? window.innerWidth - 410 : 600))}px, ${Math.min(Math.max(pointer.y - 125, 84), (typeof window !== 'undefined' ? window.innerHeight - 280 : 400))}px, 0)`,
          }}
        >
          <div className={styles.previewChrome}>
            <span className={styles.chromeDots}>
              <i /><i /><i />
            </span>
            <span className={styles.chromeUrl}>
              {hovered.link.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </span>
          </div>
          <div className={styles.previewImgWrap}>
            <Image
              src={hovered.image}
              alt=""
              width={1440}
              height={900}
              className={styles.previewImg}
            />
          </div>
        </div>
      )}
    </section>
  )
}
