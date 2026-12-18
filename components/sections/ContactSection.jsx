'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { FiArrowUpRight, FiCheck, FiCopy } from 'react-icons/fi'
import { audioEngine } from '@/lib/audioEngine'
import profile from '@/data/profile.json'
import styles from '@/styles/sections/ContactSection.module.css'

const ManifestoShader = dynamic(() => import('@/components/three/ManifestoShader'), { ssr: false })

export default function ContactSection() {
  const [copied, setCopied] = useState(false)

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      audioEngine.pluck(7, 0.16)
      setTimeout(() => setCopied(false), 2400)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <section id="contact" className={styles.section} aria-label="Contact and closing">
      <ManifestoShader className={styles.shaderBg} />

      <div className={styles.inner}>
        <p className={styles.eyebrow}>[03 · OPEN TO ENGINEERING ROLES &amp; COLLABORATIONS]</p>

        <h2 className={`font-editorial ${styles.headline}`}>
          Building ML systems
          <br />
          that ship, measure, and{' '}
          <span className={styles.italic}>hold steady.</span>
        </h2>

        <p className={styles.sub}>
          Currently based in {profile.location.based} ({profile.location.availability}).
          Reach out directly for MLOps, edge runtime, or AI infrastructure roles.
        </p>

        <div className={styles.ctaRow}>
          <button
            type="button"
            onClick={handleCopyEmail}
            className={styles.emailBtn}
            aria-label={`Copy email address ${profile.email}`}
          >
            <span>{copied ? 'EMAIL COPIED' : profile.email}</span>
            {copied ? <FiCheck size={15} /> : <FiCopy size={15} />}
          </button>

          <a href={`mailto:${profile.email}`} className={styles.mailLink}>
            <span>Send Mail</span>
            <FiArrowUpRight size={15} />
          </a>
        </div>

        <div className={styles.socialsRow}>
          {profile.socials.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
            >
              <span>{s.label}</span>
              <FiArrowUpRight size={14} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
