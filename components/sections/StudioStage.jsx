'use client'

import { useState } from 'react'
import { FiArrowUpRight, FiCheck, FiCopy } from 'react-icons/fi'
import profile from '@/data/profile.json'
import styles from '@/styles/sections/StudioStage.module.css'

const SPOTIFY_TIMELESS = 'https://open.spotify.com/track/0FIDCNYYjNvPVimz5icugS'

const FILTER_OPTIONS = [
  { id: 'ALL', label: 'FEATURED WORK' },
  { id: 'EDGE & MLOPS', label: 'EDGE & MLOPS' },
  { id: 'APPLIED AI & RL', label: 'AI & ANALYTICS' },
]

export default function StudioStage({
  liveProjects,
  repoProjects,
  activeCategory,
  onSelectCategory,
  hoveredProject,
  onSelectProject,
  onOpenPlayer,
}) {
  const [copied, setCopied] = useState(false)

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <div className={styles.wrapper}>
      {/* ── WORKS: Open White Spatial Studio Flanking Floating Clone Avatar ── */}
      <section id="works" className={styles.worksSection} aria-label="Featured live projects">
        <div className={styles.worksSticky}>
          <div className={styles.leftTag}>
            <span className={styles.microLabel}>BUILT WITH</span>
            <div className={styles.techPills}>
              <span>PYTHON</span>
              <span>GO</span>
              <span>K8S</span>
              <span>PYTORCH</span>
            </div>
            <p className={styles.roleTag}>
              {profile.name.full.toUpperCase()}
              <br />
              AI/ML &amp; MLOPS ENGINEER
            </p>
          </div>

          <nav className={styles.rightFilter} aria-label="Filter projects">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`${styles.filterBtn} ${activeCategory === opt.id ? styles.filterActive : ''}`}
                onClick={() => onSelectCategory(opt.id)}
              >
                <span className={styles.tri} aria-hidden="true">▸</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </nav>

          {hoveredProject && (
            <button
              type="button"
              className={styles.hoverPill}
              onClick={() => onSelectProject(hoveredProject)}
            >
              <span className={styles.hIdx}>{hoveredProject.index}</span>
              <strong>{hoveredProject.title}</strong>
              <span className={styles.hUrl}>
                {hoveredProject.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
              </span>
              <FiArrowUpRight size={13} />
            </button>
          )}

          {/* Direct mobile/keyboard quick buttons without overlapping the avatar */}
          <div className={styles.mobileLinks}>
            {liveProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.mobileChip}
                onClick={() => onSelectProject(p)}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT: Asymmetric Uppercase Bio Flanking the White-Clay Avatar ── */}
      <section id="about" className={styles.aboutSection} aria-label="About Raghunathareddy GR">
        <div className={styles.split}>
          <div className={styles.splitLeft}>
            <p className={styles.microLabel}>[ABOUT]</p>
            <p className={styles.aboutBio}>
              I&apos;M AN AI/ML &amp; MLOPS ENGINEER BASED IN BENGALURU, BUILDING
              EDGE DEPLOYMENT RUNTIMES, AUTOSCALED KUBERNETES INFERENCE, AND
              HONEST ML BENCHMARKS. CURRENTLY PURSUING B.TECH AI/ML AT REVA
              UNIVERSITY (CGPA 8.2) AND SHIPPING MLOPSDE.ME — A &lt;8 MB STATIC
              GO DAEMON FOR SIGNED DELTA OTA UPDATES AND SUB-300MS ROLLBACK.
            </p>
            <div className={styles.statGrid}>
              {profile.stats.map((s) => (
                <div key={s.label} className={styles.statCell}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.splitSpacer} aria-hidden="true" />

          <div className={styles.splitRight}>
            <div className={styles.listGroup}>
              <p className={styles.microLabel}>[CORE STACK]</p>
              <ul className={styles.cleanList}>
                <li>PYTHON · GO · TYPESCRIPT · C++17</li>
                <li>PYTORCH · ONNX · TENSORRT · MLFLOW</li>
                <li>KUBERNETES · DOCKER · AWS · FEAST</li>
                <li>FASTAPI · FLASK · POSTGRES · REDIS</li>
              </ul>
            </div>

            <div className={styles.listGroup}>
              <p className={styles.microLabel}>[OPEN-SOURCE PIPELINES]</p>
              <ul className={styles.linkList}>
                {repoProjects.map((r) => (
                  <li key={r.id}>
                    <a href={r.link} target="_blank" rel="noopener noreferrer">
                      <span>{r.title.toUpperCase()}</span>
                      <FiArrowUpRight size={12} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── CONTACT: Minimal Action Split Flanking the Clay Avatar ── */}
      <section id="contact" className={styles.contactSection} aria-label="Contact">
        <div className={styles.split}>
          <div className={styles.splitLeft}>
            <p className={styles.microLabel}>[CONTACT]</p>
            <h2 className={styles.contactTitle}>
              OPEN FOR MLOPS,
              <br />
              ML SYSTEMS &amp;
              <br />
              EDGE ROLES.
            </h2>
            <div className={styles.contactBtns}>
              <button type="button" onClick={copyEmail} className={styles.primaryAction}>
                <span>{copied ? 'EMAIL COPIED' : 'COPY EMAIL'}</span>
                {copied ? <FiCheck size={14} /> : <FiCopy size={14} />}
              </button>
              <a href={`mailto:${profile.email}`} className={styles.ghostAction}>
                <span>SEND EMAIL</span>
                <FiArrowUpRight size={14} />
              </a>
            </div>
            <p className={styles.emailTxt}>{profile.email}</p>
          </div>

          <div className={styles.splitSpacer} aria-hidden="true" />

          <div className={styles.splitRight}>
            <div className={styles.listGroup}>
              <p className={styles.microLabel}>[LINKS]</p>
              <ul className={styles.linkList}>
                {profile.socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer">
                      <span>{s.label.toUpperCase()}</span>
                      <FiArrowUpRight size={12} />
                    </a>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={onOpenPlayer} className={styles.trackAction}>
                    <span>♫ TIMELESS PLAYER</span>
                    <FiArrowUpRight size={12} />
                  </button>
                </li>
                <li>
                  <a href={SPOTIFY_TIMELESS} target="_blank" rel="noopener noreferrer" className={styles.trackRow}>
                    <span>OPEN ON SPOTIFY</span>
                    <FiArrowUpRight size={12} />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
