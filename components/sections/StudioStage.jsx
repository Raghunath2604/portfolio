'use client'

import { useMemo, useState } from 'react'
import { FiArrowUpRight, FiCheck, FiCopy, FiPause, FiPlay } from 'react-icons/fi'
import profile from '@/data/profile.json'
import { SPOTIFY_ALL_THE_STARS } from '@/lib/musicPlayer'
import styles from '@/styles/sections/StudioStage.module.css'

const HERO_FILTERS = [
  { id: 'ALL', label: 'FEATURED WORK' },
  { id: 'EDGE & MLOPS', label: 'EDGE & MLOPS' },
  { id: 'APPLIED AI & RL', label: 'AI & ANALYTICS' },
]

export default function StudioStage({
  liveProjects,
  repoProjects,
  allProjects,
  activeCategory,
  onSelectCategory,
  hoveredProject,
  onSelectProject,
  musicPlaying,
  onToggleMusic,
}) {
  const [copied, setCopied] = useState(false)
  const [indexFilter, setIndexFilter] = useState('ALL')

  const filteredAll = useMemo(
    () => (indexFilter === 'ALL' ? allProjects : allProjects.filter((p) => p.category === indexFilter)),
    [allProjects, indexFilter]
  )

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
      {/* ── 01. WORKS: Pure 6g-studio Bright Perspective Space ── */}
      <section id="works" className={styles.worksSection} aria-label="Featured live projects">
        <div className={styles.worksSticky}>
          <div className={styles.leftTag}>
            <span className={styles.microLabel}>BUILT WITH</span>
            <p className={styles.plainStack}>PYTHON · GO · K8S · PYTORCH</p>
            <p className={styles.roleTag}>
              {profile.name.full.toUpperCase()}
              <br />
              AI/ML &amp; MLOPS ENGINEER
            </p>
          </div>

          <nav className={styles.rightFilter} aria-label="Filter projects">
            {HERO_FILTERS.map((opt) => (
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

      {/* ── 02. INDEX: Clean Swiss Hairline Ledger (All 8 Systems + Experience + Credentials) ── */}
      <section id="index" className={styles.indexSection} aria-label="Selected systems, experience, and credentials">
        <div className={styles.indexInner}>
          <div className={styles.indexHead}>
            <div>
              <span className={styles.microLabel}>01 / SELECTED SYSTEMS &amp; INFRASTRUCTURE</span>
              <h2 className={styles.sectionHeading}>Production deployments &amp; systems work</h2>
            </div>
            <div className={styles.indexFilters}>
              {profile.categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setIndexFilter(cat)}
                  className={`${styles.idxFilterBtn} ${indexFilter === cat ? styles.idxFilterActive : ''}`}
                >
                  {cat === 'ALL' ? `ALL (${allProjects.length})` : cat}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.ledger}>
            {filteredAll.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.ledgerRow}
                onClick={() => onSelectProject(p)}
              >
                <span className={styles.rowIdx}>{p.index}</span>
                <span className={styles.rowMain}>
                  <strong>{p.title}</strong>
                  <span>{p.subtitle}</span>
                </span>
                <span className={styles.rowStack}>{p.tech.slice(0, 4).join(' · ')}</span>
                <span className={styles.rowMetric}>{p.metrics?.[0] ? `${p.metrics[0].value} ${p.metrics[0].label}` : p.year}</span>
                <span className={styles.rowAct}>
                  {p.linkLabel || 'Inspect'}
                  <FiArrowUpRight size={13} />
                </span>
              </button>
            ))}
          </div>

          <div className={styles.editorialCols}>
            <div>
              <span className={styles.microLabel}>02 / EXPERIENCE &amp; EDUCATION</span>
              <div className={styles.expRows}>
                {profile.experience.map((exp) => (
                  <div key={exp.id} className={styles.expRow}>
                    <div className={styles.expMeta}>
                      <span>{`${exp.period} – ${exp.periodEnd}`}</span>
                      <span>{exp.location}</span>
                    </div>
                    <h3 className={styles.expTitle}>{exp.role}</h3>
                    <p className={styles.expOrg}>{exp.company}</p>
                    <ul className={styles.expList}>
                      {exp.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <span className={styles.microLabel}>03 / VERIFIED CREDENTIALS</span>
              <div className={styles.credList}>
                {profile.publications.map((pub) => (
                  <a
                    key={pub.id}
                    href={pub.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.credRow}
                  >
                    <div>
                      <strong>{pub.title}</strong>
                      <span>{`${pub.platform}${pub.year ? ` · ${pub.year}` : ''} — ${pub.desc}`}</span>
                    </div>
                    <FiArrowUpRight size={13} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 03. ABOUT: White-Clay Twin Flanked by Bio, Stats & Open-Source Pipelines ── */}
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
                    <button type="button" onClick={() => onSelectProject(r)} className={styles.pipelineBtn}>
                      <span>{r.title.toUpperCase()}</span>
                      <FiArrowUpRight size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 04. CONTACT ── */}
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
                  <button type="button" onClick={onToggleMusic} className={styles.trackAction}>
                    {musicPlaying ? <FiPause size={12} /> : <FiPlay size={12} />}
                    <span>{musicPlaying ? 'PAUSE ALL THE STARS' : 'PLAY ALL THE STARS'}</span>
                  </button>
                </li>
                <li>
                  <a href={SPOTIFY_ALL_THE_STARS} target="_blank" rel="noopener noreferrer" className={styles.trackRow}>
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
