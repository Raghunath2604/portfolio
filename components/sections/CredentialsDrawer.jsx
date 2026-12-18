'use client'

import { useEffect } from 'react'
import { FiArrowUpRight, FiX } from 'react-icons/fi'
import profile from '@/data/profile.json'
import styles from '@/styles/sections/CredentialsDrawer.module.css'

export default function CredentialsDrawer({ open, onClose }) {
  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="credentials-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className={styles.drawer}>
        <div className={styles.head}>
          <div>
            <p className={styles.eyebrow}>[CREDENTIALS]</p>
            <h2 id="credentials-heading" className={`font-editorial ${styles.title}`}>
              Verified Study &amp; Training
            </h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close credentials drawer">
            <FiX size={18} />
          </button>
        </div>

        <ul className={styles.list}>
          {profile.publications.map((item, idx) => (
            <li key={item.id} className={styles.item}>
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.rowLink}
              >
                <span className={styles.idx}>{String(idx + 1).padStart(2, '0')}</span>
                <div className={styles.body}>
                  <span className={styles.itemTitle}>{item.title}</span>
                  <span className={styles.itemMeta}>
                    {item.platform}
                    {item.year ? ` · ${item.year}` : ''}
                    {item.desc ? ` — ${item.desc}` : ''}
                  </span>
                </div>
                <FiArrowUpRight size={15} className={styles.arrow} />
              </a>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
