'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  FiArrowUpRight,
  FiCheck,
  FiCopy,
  FiDownload,
  FiLock,
  FiPause,
  FiPhone,
  FiPlay,
} from 'react-icons/fi'
import profile from '@/data/profile.json'
import { gsap } from '@/lib/gsap'
import { SPOTIFY_ALL_THE_STARS } from '@/lib/musicPlayer'
import styles from '@/styles/sections/StudioStage.module.css'

const HERO_FILTERS = [
  { id: 'ALL', label: 'FEATURED WORK' },
  { id: 'RECSYS & AI', label: 'RECSYS & AI' },
  { id: 'EDGE & MLOPS', label: 'EDGE & MLOPS' },
  { id: 'K8S & DATA', label: 'K8S & DATA' },
  { id: 'RL RESEARCH', label: 'RL RESEARCH' },
]

function cleanHost(url) {
  if (!url) return ''
  if (url.startsWith('/')) return `${profile.siteDomain}${url}`
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

export default function StudioStage({
  liveProjects,
  allProjects,
  activeCategory,
  onSelectCategory,
  hoveredProject,
  onSelectProject,
  musicPlaying,
  onToggleMusic,
}) {
  const rootRef = useRef(null)
  const aboutRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [indexFilter, setIndexFilter] = useState('ALL')
  const [rowPreview, setRowPreview] = useState({ project: null, x: 0, y: 0 })

  const featuredCases = useMemo(
    () => allProjects.filter((p) => p.featured && p.image).slice(0, 4),
    [allProjects]
  )

  const filteredAll = useMemo(
    () => (indexFilter === 'ALL' ? allProjects : allProjects.filter((p) => p.category === indexFilter)),
    [allProjects, indexFilter]
  )

  // Subtle directed scroll-reveal motion across case spreads & sections
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((node) => {
        gsap.fromTo(
          node,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: node,
              start: 'top 90%',
              once: true,
            },
          }
        )
      })
    }, el)
    return () => ctx.revert()
  }, [])

  // Pointer-driven subtle depth parallax on floating #about text columns
  useEffect(() => {
    const el = aboutRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    let tx = 0
    let ty = 0
    let cx = 0
    let cy = 0
    let raf = 0

    const onMove = (e) => {
      tx = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 2
      ty = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * 2
    }
    const tick = () => {
      cx += (tx - cx) * 0.08
      cy += (ty - cy) * 0.08
      el.style.setProperty('--px', cx.toFixed(4))
      el.style.setProperty('--py', cy.toFixed(4))
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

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
    <div ref={rootRef} className={styles.wrapper}>
      {/* ── 01. WORKS: Pure 6g-studio Free-Falling 360° Vortex Runway (240vh) ── */}
      <section id="works" className={styles.worksSection} aria-label="3D free-falling portfolio vortex">
        <div className={styles.worksSticky}>
          <div className={styles.leftBare}>
            <span className={styles.microLabel}>PORTFOLIO</span>
            <p className={styles.bareName}>{profile.name.full.toUpperCase()}</p>
            <p className={styles.bareMeta}>BENGALURU · AI/ML &apos;27</p>
            <p className={styles.bareStack}>PYTORCH · GO · K8S · REDIS</p>
            <div className={styles.bareLinks}>
              <Link href="/cascade" className={styles.bareLink}>
                <span>CASCADE DEMO</span>
                <FiArrowUpRight size={11} />
              </Link>
              <a href="https://www.mlopsde.me" target="_blank" rel="noopener noreferrer" className={styles.bareLink}>
                <span>MLOPSDE.ME</span>
                <FiArrowUpRight size={11} />
              </a>
            </div>
          </div>

          <nav className={styles.rightFilter} aria-label="Filter flying projects">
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
              <span className={styles.hUrl}>{cleanHost(hoveredProject.link)}</span>
              <FiArrowUpRight size={13} />
            </button>
          )}

          <div className={styles.mobileLinks}>
            {liveProjects.slice(0, 4).map((p) => (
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

      {/* ── 02. ABOUT: Pure 6g-studio Luminous White-Clay Centerpiece (NO boxes!) ── */}
      <section ref={aboutRef} id="about" className={styles.aboutSection} aria-label="About Raghunathareddy GR">
        <div className={styles.aboutGrid}>
          <div className={styles.aboutColLeft}>
            <div className={styles.floatBlock}>
              <span className={styles.bracketLabel}>[ABOUT]</span>
              <p className={styles.aboutLead}>
                I&apos;M RAGHUNATH, A B.TECH AI/ML STUDENT AT REVA UNIVERSITY IN BENGALURU (CGPA 8.2, 2027).
                I WORK ON RECOMMENDER SYSTEMS, DATA PIPELINES, AND EDGE MLOPS — MOSTLY IN PYTHON, GO, AND PYTORCH.
              </p>
            </div>

            <div className={`${styles.floatBlock} ${styles.staggerRight}`}>
              <span className={styles.bracketLabel}>[EXPERIENCE]</span>
              <ul className={styles.cascadeList}>
                <li>BLUESTOCK · INTERN (JUN–DEC 2026)</li>
                <li className={styles.step1}>MLOPS.DEV · CREATOR</li>
                <li className={styles.step2}>CAREER-OPS · PR #5404</li>
                <li className={styles.step3}>REVA UNIVERSITY · 2023–2027</li>
              </ul>
            </div>
          </div>

          <div className={styles.aboutCenterSpacer} aria-hidden="true" />

          <div className={styles.aboutColRight}>
            <div className={styles.floatBlock}>
              <span className={styles.bracketLabel}>[NUMBERS]</span>
              <ul className={styles.cascadeListRight}>
                <li>1.70M EVENTS</li>
                <li>654,683 NAV ROWS</li>
                <li>7.4 MB GO BINARY</li>
                <li>3.3 MS P50 LATENCY</li>
              </ul>
            </div>

            <div className={`${styles.floatBlock} ${styles.staggerLeft}`}>
              <span className={styles.bracketLabel}>[CLUBS &amp; STACK]</span>
              <ul className={styles.cascadeListRight}>
                <li>VP, AIMI × AERO</li>
                <li>AWS CLUB &amp; GDG</li>
                <li>PYTHON · GO · SQL · JAVA</li>
                <li>PYTORCH · LIGHTGBM · QDRANT</li>
                <li>REDIS · DOCKER · K8S</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 03. WORK: Alternating Featured Case Studies ── */}
      <section id="work" className={styles.workSection} aria-label="Selected projects">
        <div className={styles.sectionInner}>
          <div className={styles.sectionMasthead} data-reveal="">
            <div>
              <span className={styles.microLabel}>SELECTED WORK · 2024–2026</span>
              <h2 className={styles.displayHeading}>Four projects</h2>
            </div>
            <p className={styles.thesisCopy}>Click any screenshot for the full breakdown, metrics, and links.</p>
          </div>

          <div className={styles.caseStack}>
            {featuredCases.map((proj, idx) => {
              const isInternal = proj.link.startsWith('/')
              const reversed = idx % 2 === 1
              return (
                <article
                  key={proj.id}
                  data-reveal=""
                  className={`${styles.caseSpread} ${reversed ? styles.caseReversed : ''}`}
                >
                  <button
                    type="button"
                    className={styles.caseMediaBtn}
                    data-cursor="CASE"
                    onClick={() => onSelectProject(proj)}
                    aria-label={`Inspect ${proj.title} case study`}
                  >
                    <div className={`${styles.browserFrame} ${reversed ? styles.tiltRight : styles.tiltLeft}`}>
                      <div className={styles.browserBar}>
                        <span className={styles.browserDots} aria-hidden="true">
                          <i /><i /><i />
                        </span>
                        <span className={styles.browserUrl}>{cleanHost(proj.link)}</span>
                        <span className={styles.frameIdx}>{proj.index}</span>
                      </div>
                      <div className={styles.shotWrap}>
                        <Image
                          src={proj.image}
                          alt={`${proj.title} live interface preview`}
                          width={1440}
                          height={900}
                          className={styles.shotImg}
                          sizes="(max-width: 960px) 100vw, 56vw"
                          priority={idx === 0}
                        />
                      </div>
                    </div>
                  </button>

                  <div className={styles.caseBody}>
                    <div className={styles.caseEyebrow}>
                      <span className={styles.caseIndex}>{`${String(idx + 1).padStart(2, '0')} / ${String(featuredCases.length).padStart(2, '0')}`}</span>
                      <span className={styles.caseType}>{proj.type}</span>
                      {proj.repoPrivate && (
                        <span className={styles.privatePill}>
                          <FiLock size={10} />
                          Private Repo · Demo Live
                        </span>
                      )}
                    </div>

                    <h3 className={styles.caseTitle}>{proj.title}</h3>
                    <p className={styles.caseSubtitle}>{proj.subtitle}</p>

                    <div className={styles.caseNotes}>
                      <div className={styles.noteBlock}>
                        <span className={styles.noteLabel}>WHY</span>
                        <p>{proj.problem}</p>
                      </div>
                      <div className={styles.noteBlock}>
                        <span className={styles.noteLabel}>BUILD</span>
                        <p>{proj.architecture}</p>
                      </div>
                    </div>

                    <div className={styles.caseMetrics}>
                      {proj.metrics.map((m) => (
                        <div key={m.label} className={styles.caseMetricCell}>
                          <strong>{m.value}</strong>
                          <span>{m.label}</span>
                        </div>
                      ))}
                    </div>

                    <div className={styles.caseTech}>
                      {proj.tech.slice(0, 6).map((t) => (
                        <span key={t} className={styles.techTag}>{t}</span>
                      ))}
                    </div>

                    <div className={styles.caseActions}>
                      {isInternal ? (
                        <Link href={proj.link} className={styles.primaryCta}>
                          <span>{proj.linkLabel || 'Open Live Console'}</span>
                          <FiArrowUpRight size={13} />
                        </Link>
                      ) : (
                        <a
                          href={proj.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.primaryCta}
                        >
                          <span>{proj.linkLabel || 'Live App'}</span>
                          <FiArrowUpRight size={13} />
                        </a>
                      )}
                      <button
                        type="button"
                        className={styles.ghostCta}
                        onClick={() => onSelectProject(proj)}
                      >
                        <span>Read Case Study</span>
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── 04. INDEX: Complete 10-Project Ledger + Experience Detail + Skills + Certs ── */}
      <section id="index" className={styles.indexSection} aria-label="Project archive, experience, skills, and certifications">
        <div className={styles.sectionInner}>
          <div className={styles.indexHead}>
            <div>
              <span className={styles.microLabel}>INDEX</span>
              <h2 className={styles.sectionHeading}>{`All projects (${allProjects.length})`}</h2>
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

          <div
            className={styles.ledger}
            onMouseLeave={() => setRowPreview((s) => ({ ...s, project: null }))}
            onMouseMove={(e) => {
              if (!rowPreview.project) return
              setRowPreview((s) => ({ ...s, x: e.clientX, y: e.clientY }))
            }}
          >
            {filteredAll.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.ledgerRow}
                onMouseEnter={(e) => setRowPreview({ project: p.image ? p : null, x: e.clientX, y: e.clientY })}
                onClick={() => onSelectProject(p)}
              >
                <span className={styles.rowIdx}>{p.index}</span>
                <span className={styles.rowMain}>
                  <strong>
                    {p.title}
                    {p.repoPrivate && <em className={styles.rowBadge}>PRIVATE</em>}
                  </strong>
                  <span>{p.subtitle}</span>
                </span>
                <span className={styles.rowStack}>{p.tech.slice(0, 4).join(' · ')}</span>
                <span className={styles.rowMetric}>
                  {p.metrics?.[0] ? `${p.metrics[0].value} ${p.metrics[0].label}` : p.year}
                </span>
                <span className={styles.rowAct}>
                  {p.linkLabel || 'Inspect'}
                  <FiArrowUpRight size={13} />
                </span>
              </button>
            ))}
          </div>

          {rowPreview.project && (
            <div
              className={styles.rowPreviewCard}
              aria-hidden="true"
              style={{
                transform: (() => {
                  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440
                  const vh = typeof window !== 'undefined' ? window.innerHeight : 900
                  const cardW = 236
                  const cardH = 180
                  const placeLeft = rowPreview.x > vw * 0.56
                  const rawX = placeLeft ? rowPreview.x - cardW - 44 : Math.max(vw * 0.54, rowPreview.x + 56)
                  const px = Math.max(20, Math.min(vw - cardW - 24, rawX))
                  const py = Math.max(84, Math.min(vh - cardH - 64, rowPreview.y - cardH * 0.5))
                  return `translate3d(${px}px, ${py}px, 0)`
                })(),
              }}
            >
              <Image
                src={rowPreview.project.image}
                alt=""
                width={236}
                height={148}
                loading="eager"
                unoptimized
                className={styles.rowPreviewImg}
              />
              <span className={styles.rowPreviewMeta}>
                <span>{rowPreview.project.index}</span>
                <strong>{rowPreview.project.title}</strong>
              </span>
            </div>
          )}

          <div className={styles.expDetailsGrid}>
            <div>
              <span className={styles.microLabel}>EXPERIENCE</span>
              <div className={styles.expRows}>
                {profile.experience.map((exp) => (
                  <article key={exp.id} className={styles.expRow}>
                    <div className={styles.expMeta}>
                      <span>{`${exp.period} – ${exp.periodEnd}`}</span>
                      <span>{exp.location}</span>
                    </div>
                    <h3 className={styles.expRole}>{exp.role}</h3>
                    <p className={styles.expOrg}>{exp.company}</p>
                    <ul className={styles.expBullets}>
                      {exp.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>

            <div>
              <span className={styles.microLabel}>{`CERTIFICATES (${profile.publications.length})`}</span>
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

              <div className={styles.leadMini}>
                <span className={styles.microLabel}>LEADERSHIP &amp; COMMUNITY</span>
                {profile.leadership.map((l) => (
                  <div key={l.title} className={styles.leadMiniRow}>
                    <strong>{l.title}</strong>
                    <p>{l.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.skillsSection}>
            <span className={styles.microLabel}>SKILLS</span>
            <div className={styles.skillsGrid}>
              {profile.skills.map((group) => (
                <div key={group.group} className={styles.skillCol}>
                  <h4 className={styles.skillGroupTitle}>{group.group}</h4>
                  <ul className={styles.skillList}>
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 05. CONTACT: Open Floating Closing (NO white card box!) ── */}
      <section id="contact" className={styles.contactSection} aria-label="Contact information">
        <div className={styles.contactBareGrid}>
          <div className={styles.contactLeft} data-reveal="">
            <div className={styles.contactTopLine}>
              <span className={styles.bracketLabel}>[CONTACT]</span>
              <span className={styles.availPill}>
                <i className={styles.availDot} aria-hidden="true" />
                OPEN FOR ROLES
              </span>
            </div>
            <h2 className={styles.contactTitle}>GET IN TOUCH.</h2>
            <p className={styles.contactNote}>
              Looking for ML, analytics, or backend roles in Bengaluru or remote.
            </p>
            <div className={styles.contactBtns}>
              <button type="button" onClick={copyEmail} className={styles.primaryAction}>
                <span>{copied ? 'EMAIL COPIED' : 'COPY EMAIL'}</span>
                {copied ? <FiCheck size={14} /> : <FiCopy size={14} />}
              </button>
              <a href={`mailto:${profile.email}`} className={styles.ghostAction}>
                <span>SEND EMAIL</span>
                <FiArrowUpRight size={14} />
              </a>
              <a
                href="/Raghunathareddy_GR_Resume.pdf"
                download="Raghunathareddy_GR_Resume.pdf"
                className={styles.ghostAction}
              >
                <FiDownload size={13} />
                <span>RESUME PDF</span>
              </a>
              <a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`} className={styles.ghostAction}>
                <FiPhone size={13} />
                <span>{profile.phone}</span>
              </a>
            </div>
            <p className={styles.emailTxt}>{profile.email}</p>

            <div className={styles.contactLinksRow}>
              {profile.socials.map((s) =>
                s.href.startsWith('/') ? (
                  <Link key={s.label} href={s.href} className={styles.inlineLink}>
                    <span>{s.label.toUpperCase()}</span>
                    <FiArrowUpRight size={12} />
                  </Link>
                ) : (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.inlineLink}
                  >
                    <span>{s.label.toUpperCase()}</span>
                    <FiArrowUpRight size={12} />
                  </a>
                )
              )}
              <button type="button" onClick={onToggleMusic} className={styles.trackAction}>
                {musicPlaying ? <FiPause size={12} /> : <FiPlay size={12} />}
                <span>{musicPlaying ? 'PAUSE ALL THE STARS' : 'PLAY ALL THE STARS'}</span>
              </button>
              <a
                href={SPOTIFY_ALL_THE_STARS}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.trackRow}
              >
                <span>SPOTIFY</span>
                <FiArrowUpRight size={12} />
              </a>
            </div>
          </div>

          <div className={styles.aboutCenterSpacer} aria-hidden="true" />
        </div>
      </section>
    </div>
  )
}
