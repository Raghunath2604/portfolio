'use client'

import { FiArrowUpRight } from 'react-icons/fi'
import { audioEngine } from '@/lib/audioEngine'
import profile from '@/data/profile.json'
import styles from '@/styles/sections/WorksOverlay.module.css'

export default function WorksOverlay({
  projects,
  activeCategory,
  onSelectCategory,
  hoveredProject,
  onSelectProject,
  hasWebGL,
}) {
  const filtered = activeCategory === 'ALL'
    ? projects
    : projects.filter((p) => p.category === activeCategory)

  return (
    <section id="works" className={styles.stage} aria-label="Selected engineering systems">
      <div className={styles.stickyFrame}>
        {/* Left editorial identity anchor */}
        <div className={styles.brandBlock}>
          <p className={styles.eyebrow}>{profile.roles.short}</p>
          <h1 className={`font-editorial ${styles.title}`}>
            {profile.name.first}
            <br />
            <span className={styles.titleItalic}>{profile.name.last}</span>
          </h1>
          <p className={styles.subline}>
            Edge runtimes, Kubernetes serving &amp; feature systems — Bengaluru.
          </p>
        </div>

        {/* Right vertical filter rail (6g-studio inspired) */}
        <nav className={styles.filterRail} aria-label="Filter projects by domain">
          {profile.categories.map((cat) => {
            const active = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                className={`${styles.filterBtn} ${active ? styles.filterActive : ''}`}
                onClick={() => {
                  audioEngine.pluck(active ? 0 : 4, 0.14)
                  onSelectCategory(cat)
                }}
              >
                <span className={styles.filterArrow} aria-hidden="true">▸</span>
                <span>{cat}</span>
              </button>
            )
          })}
        </nav>

        {/* Bottom-center hover readout / scroll cue */}
        <div className={styles.readoutWrap}>
          {hoveredProject ? (
            <button
              type="button"
              className={styles.hoverPill}
              onClick={() => onSelectProject(hoveredProject)}
            >
              <span className={styles.hoverIdx}>{hoveredProject.index}</span>
              <span className={styles.hoverTitle}>{hoveredProject.title}</span>
              <span className={styles.hoverCat}>{hoveredProject.subtitle}</span>
              <FiArrowUpRight size={14} />
            </button>
          ) : (
            <div className={styles.scrollCue}>
              <span>SCROLL TO ORBIT</span>
              <span className={styles.cueLine} aria-hidden="true" />
              <span>CLICK ANY PLATE</span>
            </div>
          )}
        </div>

        {/* Compact keyboard & screen-reader index + WebGL fallback */}
        {!hasWebGL ? (
          <div className={styles.fallbackGrid}>
            {filtered.map((proj) => (
              <button
                key={proj.id}
                type="button"
                className={styles.fallbackCard}
                onClick={() => onSelectProject(proj)}
              >
                <span className={styles.fallbackIdx}>{proj.index} · {proj.category}</span>
                <strong className="font-editorial">{proj.title}</strong>
                <span>{proj.subtitle}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.quickIndex} aria-label="Direct project index">
            <span className={styles.indexLabel}>INDEX ({filtered.length})</span>
            <div className={styles.indexDots}>
              {filtered.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  className={styles.indexChip}
                  onClick={() => {
                    audioEngine.pluck(proj.id, 0.16)
                    onSelectProject(proj)
                  }}
                >
                  {proj.index} {proj.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
