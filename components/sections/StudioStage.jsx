'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  FiArrowDown,
  FiArrowUpRight,
  FiCheck,
  FiCopy,
  FiLock,
  FiPause,
  FiPhone,
  FiPlay,
} from 'react-icons/fi'
import profile from '@/data/profile.json'
import { SPOTIFY_ALL_THE_STARS } from '@/lib/musicPlayer'
import styles from '@/styles/sections/StudioStage.module.css'

const HERO_FILTERS = [
  { id: 'ALL', label: 'ALL WORK' },
  { id: 'RECSYS & AI', label: 'RECSYS & AI' },
  { id: 'EDGE & MLOPS', label: 'EDGE & MLOPS' },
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
  onNavigate,
  musicPlaying,
  onToggleMusic,
}) {
  const [copied, setCopied] = useState(false)
  const [indexFilter, setIndexFilter] = useState('ALL')

  const featuredCases = useMemo(
    () => allProjects.filter((p) => p.featured && p.image).slice(0, 4),
    [allProjects]
  )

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
      {/* ── 01. WORKS: 3D Orbital Hero (Color Avatar + 6 Orbiting Website Plates) ── */}
      <section id="works" className={styles.worksSection} aria-label="Introduction and 3D work gallery">
        <div className={styles.worksSticky}>
          <div className={styles.heroTopRow}>
            <div className={styles.heroIdentity}>
              <span className={styles.microLabel}>
                BENGALURU · B.TECH AI/ML &apos;27 · CGPA 8.2
              </span>
              <h1 className={styles.heroName}>{profile.name.full}</h1>
              <p className={styles.heroRole}>{profile.roles.detailed}</p>
            </div>

            <nav className={styles.rightFilter} aria-label="Filter orbiting projects">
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
          </div>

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

          <div className={styles.heroFooterStack}>
            <div className={styles.heroBottomRow}>
              <div className={styles.heroActions}>
                <button
                  type="button"
                  className={styles.primaryCta}
                  onClick={() => onNavigate('work')}
                >
                  <span>Explore Work</span>
                  <FiArrowDown size={13} />
                </button>
                <Link href="/cascade" className={styles.ghostCta}>
                  <span>Open RecSys Console</span>
                  <FiArrowUpRight size={13} />
                </Link>
              </div>

              <div className={styles.heroStats} aria-label="Key engineering metrics">
                {profile.stats.map((s) => (
                  <div key={s.label} className={styles.heroStatItem}>
                    <strong>{s.value}</strong>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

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
        </div>
      </section>

      {/* ── 02. WORK: Alternating Editorial Case Studies with 3D Frame Perspective ── */}
      <section id="work" className={styles.workSection} aria-label="Featured engineering case studies">
        <div className={styles.sectionInner}>
          <div className={styles.sectionMasthead}>
            <div>
              <span className={styles.microLabel}>01 / FEATURED CASE STUDIES</span>
              <h2 className={styles.displayHeading}>
                Systems measured against time splits, cold starts &amp; real budgets.
              </h2>
            </div>
            <p className={styles.thesisCopy}>{profile.thesis}</p>
          </div>

          <div className={styles.mobileStatsBar}>
            {profile.stats.map((s) => (
              <div key={s.label} className={styles.mobileStatCell}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className={styles.caseStack}>
            {featuredCases.map((proj, idx) => {
              const isInternal = proj.link.startsWith('/')
              const reversed = idx % 2 === 1
              return (
                <article
                  key={proj.id}
                  className={`${styles.caseSpread} ${reversed ? styles.caseReversed : ''}`}
                >
                  <button
                    type="button"
                    className={styles.caseMediaBtn}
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
                      <span className={styles.caseIndex}>{proj.index}</span>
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
                        <span className={styles.noteLabel}>PROBLEM</span>
                        <p>{proj.problem}</p>
                      </div>
                      <div className={styles.noteBlock}>
                        <span className={styles.noteLabel}>ARCHITECTURE</span>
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

      {/* ── 03. EXPERIENCE: Timeline & Leadership Flanking Right-Corridor White-Clay Twin ── */}
      <section
        id="experience"
        className={styles.experienceSection}
        aria-label="Experience, education, and leadership"
      >
        <div className={styles.corridorGrid}>
          <div className={styles.corridorLeft}>
            <div className={styles.expCard}>
              <div className={styles.expIntro}>
                <span className={styles.microLabel}>02 / EXPERIENCE, EDUCATION &amp; LEADERSHIP</span>
                <h2 className={styles.sectionHeading}>Track record in applied ML &amp; systems</h2>
                <p className={styles.bioText}>{profile.bio}</p>
              </div>

              <div className={styles.timeline}>
                {profile.experience.map((exp) => (
                  <article key={exp.id} className={styles.timelineItem}>
                    <div className={styles.timelineMeta}>
                      <span>{`${exp.period} – ${exp.periodEnd}`}</span>
                      <span>{exp.location}</span>
                    </div>
                    <div className={styles.timelineHead}>
                      <div>
                        <h3 className={styles.expRole}>{exp.role}</h3>
                        <p className={styles.expOrg}>{exp.company}</p>
                      </div>
                      {exp.link && (
                        <a
                          href={exp.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.expExtLink}
                        >
                          <span>Visit</span>
                          <FiArrowUpRight size={12} />
                        </a>
                      )}
                    </div>
                    <ul className={styles.expBullets}>
                      {exp.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>

              <div className={styles.leadershipBlock}>
                <span className={styles.microLabel}>LEADERSHIP &amp; COMMUNITY</span>
                <div className={styles.leadershipGrid}>
                  {profile.leadership.map((item) => (
                    <div key={item.title} className={styles.leadershipItem}>
                      <strong>{item.title}</strong>
                      <p>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.corridorRight} aria-hidden="true">
            <span className={styles.twinCaption}>
              {profile.name.full.toUpperCase()} · BENGALURU
            </span>
          </div>
        </div>
      </section>

      {/* ── 04. INDEX: Full 10-Project Ledger, 4-Col Skills Matrix & 8 Certifications ── */}
      <section id="index" className={styles.indexSection} aria-label="Project archive, skills, and certifications">
        <div className={styles.sectionInner}>
          <div className={styles.indexHead}>
            <div>
              <span className={styles.microLabel}>03 / COMPLETE ARCHIVE ({allProjects.length} SYSTEMS)</span>
              <h2 className={styles.sectionHeading}>Production deployments, pipelines &amp; research</h2>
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

          <div className={styles.skillsSection}>
            <div className={styles.subHead}>
              <span className={styles.microLabel}>04 / TECHNICAL STACK</span>
              <h3 className={styles.subHeading}>Tools &amp; engineering disciplines</h3>
            </div>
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

          <div className={styles.certsSection}>
            <div className={styles.subHead}>
              <span className={styles.microLabel}>05 / VERIFIED CERTIFICATIONS ({profile.publications.length})</span>
              <h3 className={styles.subHeading}>Credentials &amp; specializations</h3>
            </div>
            <div className={styles.credGrid}>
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
      </section>

      {/* ── 05. CONTACT: Closing Horizon + Right-Corridor Clay Companion ── */}
      <section id="contact" className={styles.contactSection} aria-label="Contact information">
        <div className={styles.corridorGrid}>
          <div className={styles.corridorLeft}>
            <div className={styles.contactCard}>
              <span className={styles.microLabel}>06 / CONTACT</span>
              <h2 className={styles.contactTitle}>
                Let&apos;s build ML systems
                <br />
                that hold up.
              </h2>
              <p className={styles.contactNote}>
                Available for ML Engineering, Recommender Systems, Data Analytics &amp; Edge MLOps roles in Bengaluru or remote.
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
                  href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`}
                  className={styles.ghostAction}
                >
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
          </div>

          <div className={styles.corridorRight} aria-hidden="true" />
        </div>
      </section>
    </div>
  )
}
