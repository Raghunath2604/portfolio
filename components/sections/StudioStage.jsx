'use client'

import { useMemo, useState } from 'react'
import { FiArrowRight, FiArrowUpRight, FiAward, FiBriefcase, FiCheck, FiCopy, FiCpu, FiExternalLink } from 'react-icons/fi'
import profile from '@/data/profile.json'
import { SPOTIFY_STARS_LINK } from '@/components/ui/MusicDock'
import styles from '@/styles/sections/StudioStage.module.css'

const HERO_FILTERS = [
  { id: 'ALL', label: 'FEATURED WORK' },
  { id: 'EDGE & MLOPS', label: 'EDGE & MLOPS' },
  { id: 'APPLIED AI & RL', label: 'AI & ANALYTICS' },
]

const TABS = [
  { id: 'experience', label: 'EXPERIENCE & EDU', icon: FiBriefcase },
  { id: 'systems', label: 'ALL SYSTEMS (8)', icon: FiCpu },
  { id: 'credentials', label: 'CREDENTIALS (8)', icon: FiAward },
]

const GUIDE_LINES = {
  experience: {
    tag: 'MINI-RAGHU // 3D GUIDE · CHAPTER 01',
    copy: 'Tracking my engineering arc from edge runtime development (mlopsde.me) to AI/ML foundations at REVA University.',
    nextTab: 'systems',
    nextLabel: 'NEXT: ALL 8 SYSTEMS',
  },
  systems: {
    tag: 'MINI-RAGHU // 3D GUIDE · CHAPTER 02',
    copy: 'Pointing to all 8 deployed apps & infrastructure pipelines. Click any system card to open its full architecture brief.',
    nextTab: 'credentials',
    nextLabel: 'NEXT: 8 CREDENTIALS',
  },
  credentials: {
    tag: 'MINI-RAGHU // 3D GUIDE · CHAPTER 03',
    copy: 'Verified engineering management, MLOps, Databricks GenAI, and algorithmic credentials with direct verification links.',
    nextTab: 'experience',
    nextLabel: 'BACK TO EXPERIENCE',
  },
}

export default function StudioStage({
  liveProjects,
  repoProjects,
  allProjects,
  activeCategory,
  onSelectCategory,
  hoveredProject,
  onSelectProject,
  onOpenPlayer,
}) {
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState('experience')
  const [sysCategory, setSysCategory] = useState('ALL')

  const filteredSystems = useMemo(
    () => (sysCategory === 'ALL' ? allProjects : allProjects.filter((p) => p.category === sysCategory)),
    [allProjects, sysCategory]
  )

  const guide = GUIDE_LINES[tab] || GUIDE_LINES.experience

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
      {/* ── 01. WORKS: Open Spatial Stage + Floating Likeness Avatar ── */}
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

      {/* ── 02. SYSTEMS: Mini-3D Animated Guide Stage + Experience, All 8 Repos & Credentials ── */}
      <section id="systems" className={styles.systemsSection} aria-label="Engineering dossier">
        <div className={styles.systemsSplit}>
          {/* Left column intentionally open above for 3D Animated Mini-Raghunath */}
          <div className={styles.guideLane}>
            <div className={styles.guideBriefing}>
              <div className={styles.guideHeader}>
                <span className={styles.pulseDot} aria-hidden="true" />
                <span>{guide.tag}</span>
              </div>
              <p className={styles.guideCopy}>{guide.copy}</p>
              <button
                type="button"
                className={styles.guideNextBtn}
                onClick={() => setTab(guide.nextTab)}
              >
                <span>{guide.nextLabel}</span>
                <FiArrowRight size={12} />
              </button>
            </div>
          </div>

          <div className={styles.dossierCard}>
            <div className={styles.tabRow} role="tablist" aria-label="Portfolio details">
              {TABS.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    className={`${styles.tabBtn} ${tab === item.id ? styles.tabActive : ''}`}
                    onClick={() => setTab(item.id)}
                  >
                    <Icon size={13} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>

            {tab === 'experience' && (
              <div className={styles.tabBody}>
                <div className={styles.expList}>
                  {profile.experience.map((exp) => (
                    <article key={exp.id} className={styles.expCard}>
                      <div className={styles.expTop}>
                        <div>
                          <h3 className={styles.expRole}>{exp.role}</h3>
                          <p className={styles.expOrg}>{`${exp.company} · ${exp.location}`}</p>
                        </div>
                        <span className={styles.expPeriod}>{`${exp.period} – ${exp.periodEnd}`}</span>
                      </div>
                      <ul className={styles.expBullets}>
                        {exp.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>

                <div className={styles.statsBar}>
                  {profile.stats.map((s) => (
                    <div key={s.label} className={styles.statBox}>
                      <strong>{s.value}</strong>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'systems' && (
              <div className={styles.tabBody}>
                <div className={styles.sysFilterRow}>
                  {profile.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSysCategory(cat)}
                      className={`${styles.sysFilterBtn} ${sysCategory === cat ? styles.sysFilterActive : ''}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className={styles.sysGrid}>
                  {filteredSystems.map((p) => {
                    const isRepo = p.link.includes('github.com')
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={styles.sysCard}
                        onClick={() => onSelectProject(p)}
                      >
                        <div className={styles.sysCardTop}>
                          <span className={styles.sysIdx}>{p.index}</span>
                          <span className={styles.sysKind}>{isRepo ? 'INFRA REPO' : 'LIVE APP'}</span>
                        </div>
                        <strong className={styles.sysTitle}>{p.title}</strong>
                        <span className={styles.sysSub}>{p.subtitle}</span>
                        <div className={styles.sysFoot}>
                          <span>{p.metrics?.[0]?.value}</span>
                          <FiArrowUpRight size={13} />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {tab === 'credentials' && (
              <div className={styles.tabBody}>
                <div className={styles.credGrid}>
                  {profile.publications.map((pub) => (
                    <a
                      key={pub.id}
                      href={pub.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.credCard}
                    >
                      <div className={styles.credTop}>
                        <span className={styles.credIssuer}>{pub.platform}</span>
                        {pub.year ? <span className={styles.credYear}>{pub.year}</span> : null}
                      </div>
                      <strong className={styles.credTitle}>{pub.title}</strong>
                      <div className={styles.credFoot}>
                        <span>{pub.desc}</span>
                        <FiExternalLink size={12} />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── 03. ABOUT: Asymmetric Bio Flanking White-Clay Likeness Twin ── */}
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

      {/* ── 04. CONTACT: Minimal Action Split Flanking Waving 3D Mini-Guide ── */}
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
                    <span>♫ ALL THE STARS PLAYER</span>
                    <FiArrowUpRight size={12} />
                  </button>
                </li>
                <li>
                  <a href={SPOTIFY_STARS_LINK} target="_blank" rel="noopener noreferrer" className={styles.trackRow}>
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
