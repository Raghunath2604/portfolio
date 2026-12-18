'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { FiArrowUpRight } from 'react-icons/fi'
import profile from '@/data/profile.json'
import styles from '@/styles/sections/AboutSection.module.css'

const THESIS_WORDS = profile.thesis.split(' ')

export default function AboutSection({ onOpenCredentials }) {
  const sectionRef = useRef(null)
  const wordRefs = useRef([])
  const apertureRef = useRef(null)
  const colorImgRef = useRef(null)
  const haloCanvasRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    const aperture = apertureRef.current
    const colorImg = colorImgRef.current
    if (!section || !aperture || !colorImg) return

    const ctx = gsap.context(() => {
      // Word-by-word opacity reveal (vivianrosenthal.com editorial rhythm)
      const validWords = wordRefs.current.filter(Boolean)
      if (validWords.length) {
        gsap.set(validWords, { opacity: 0.14 })
        gsap.to(validWords, {
          opacity: 1,
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            end: 'top 18%',
            scrub: 0.6,
          },
        })
      }

      // Scroll-opening clip-path portrait portal + archival monochrome → color blend
      gsap.fromTo(
        aperture,
        { clipPath: 'inset(12% 10% 12% 10% round 14px)', scale: 0.96 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 6px)',
          scale: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: aperture,
            start: 'top 84%',
            end: 'center 48%',
            scrub: 0.7,
          },
        }
      )

      gsap.fromTo(
        colorImg,
        { opacity: 0 },
        {
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: aperture,
            start: 'top 66%',
            end: 'center 36%',
            scrub: 0.6,
          },
        }
      )
    }, section)

    return () => ctx.revert()
  }, [])

  // Subtle concentric harmonic contour rings drawn strictly BEHIND the transparent portrait cutout
  useEffect(() => {
    const canvas = haloCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let visible = false
    let rafId = 0
    const t0 = performance.now()

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth || 400
      const h = canvas.clientHeight || 500
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !rafId) rafId = requestAnimationFrame(draw)
      },
      { threshold: 0.05 }
    )
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    const draw = (now) => {
      if (!visible) {
        rafId = 0
        return
      }
      const w = canvas.clientWidth || 400
      const h = canvas.clientHeight || 500
      const t = (now - t0) / 1000
      ctx.clearRect(0, 0, w, h)

      const cx = w * 0.5
      const cy = h * 0.42
      const rings = 9
      for (let i = 0; i < rings; i++) {
        const baseR = 46 + i * 28 + Math.sin(t * 0.65 + i * 0.5) * 4.5
        ctx.beginPath()
        for (let a = 0; a <= Math.PI * 2 + 0.08; a += 0.08) {
          const wobble = Math.sin(a * 3 + t * 0.45 + i * 0.4) * (2.2 + i * 0.4)
          const r = baseR + wobble
          const x = cx + Math.cos(a) * r
          const y = cy + Math.sin(a) * r * 0.94
          if (a === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        ctx.strokeStyle = i === 2 ? 'rgba(201, 59, 43, 0.34)' : `rgba(20, 18, 16, ${Math.max(0.05, 0.16 - i * 0.013)})`
        ctx.lineWidth = i === 2 ? 1.1 : 0.85
        ctx.stroke()
      }

      // Horizontal datum hairline sweeping softly behind shoulders
      const datumY = h * 0.64 + Math.sin(t * 0.5) * 5
      ctx.beginPath()
      ctx.moveTo(0, datumY)
      ctx.lineTo(w, datumY)
      ctx.strokeStyle = 'rgba(20, 18, 16, 0.12)'
      ctx.lineWidth = 0.8
      ctx.stroke()

      rafId = requestAnimationFrame(draw)
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <section id="about" ref={sectionRef} className={styles.section} aria-label="About and engineering philosophy">
      <div className={styles.inner}>
        {/* Word-by-word manifesto */}
        <div className={styles.thesisWrap}>
          <p className={styles.eyebrow}>[02 · ENGINEERING THESIS]</p>
          <h2 className={`font-editorial ${styles.thesis}`}>
            {THESIS_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                ref={(el) => { wordRefs.current[idx] = el }}
                className={styles.word}
              >
                {word}{' '}
              </span>
            ))}
          </h2>
        </div>

        {/* Sculptural Portrait Aperture + Verified Bio Grid */}
        <div className={styles.grid}>
          <div className={styles.portraitCol}>
            <div ref={apertureRef} className={styles.aperture}>
              <canvas ref={haloCanvasRef} className={styles.haloCanvas} aria-hidden="true" />
              <div className={styles.plateLayers}>
                <Image
                  src="/assets/portrait-sculpture.png"
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 900px) 90vw, 420px"
                  className={styles.portraitImg}
                />
                <div ref={colorImgRef} className={styles.colorOverlay}>
                  <Image
                    src="/assets/portrait-cutout.png"
                    alt={profile.name.full}
                    fill
                    sizes="(max-width: 900px) 90vw, 420px"
                    className={styles.portraitImg}
                  />
                </div>
              </div>
              <div className={styles.plateCaption}>
                <span>FIG. 01 — {profile.name.full.toUpperCase()}</span>
                <span>{profile.location.based.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <div className={styles.copyCol}>
            <p className={styles.bio}>{profile.bio}</p>

            {/* Key measured proof points */}
            <div className={styles.statsGrid}>
              {profile.stats.map((s) => (
                <div key={s.label} className={styles.statCell}>
                  <span className={styles.statVal}>{s.value}</span>
                  <span className={styles.statLbl}>{s.label}</span>
                </div>
              ))}
            </div>

            {/* Experience & Education */}
            <div className={styles.block}>
              <p className={styles.blockLabel}>[EXPERIENCE &amp; EDUCATION]</p>
              {profile.experience.map((exp) => (
                <div key={exp.id} className={styles.expItem}>
                  <div className={styles.expHead}>
                    <strong>{exp.role}</strong>
                    <span className={styles.expDate}>{exp.period} — {exp.periodEnd}</span>
                  </div>
                  <p className={styles.expOrg}>{exp.company} · {exp.location}</p>
                  <ul className={styles.expBullets}>
                    {exp.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Core Stack */}
            <div className={styles.block}>
              <p className={styles.blockLabel}>[TECHNICAL STACK]</p>
              <div className={styles.stackGroups}>
                {profile.skills.map((grp) => (
                  <div key={grp.group} className={styles.stackRow}>
                    <span className={styles.stackGroup}>{grp.group}</span>
                    <span className={styles.stackItems}>{grp.items.join(' · ')}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className={styles.credBtn}
              onClick={onOpenCredentials}
            >
              <span>Inspect {profile.publications.length} Verified Credentials</span>
              <FiArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
