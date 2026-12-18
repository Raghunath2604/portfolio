'use client'

import { useEffect, useRef } from 'react'
import styles from '@/styles/ui/StudioCursor.module.css'

export default function StudioCursor({ label }) {
  const dotRef = useRef(null)
  const ringRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    let tx = window.innerWidth * 0.5
    let ty = window.innerHeight * 0.5
    let rx = tx
    let ry = ty
    let visible = false
    let hoveringBtn = false
    let raf = 0

    const onMove = (e) => {
      tx = e.clientX
      ty = e.clientY
      visible = true
      const target = e.target
      hoveringBtn = !!(target && target.closest && target.closest('a, button, [role="button"]'))
      if (dotRef.current) {
        dotRef.current.style.opacity = '1'
        dotRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) scale(${hoveringBtn ? 0.5 : 1})`
      }
      if (ringRef.current) ringRef.current.style.opacity = '1'
    }

    const onLeave = () => {
      visible = false
      if (dotRef.current) dotRef.current.style.opacity = '0'
      if (ringRef.current) ringRef.current.style.opacity = '0'
    }

    const loop = () => {
      rx += (tx - rx) * 0.16
      ry += (ty - ry) * 0.16
      if (ringRef.current && visible) {
        const scale = label ? 1.0 : hoveringBtn ? 1.4 : 1.0
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`
      }
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [label])

  return (
    <>
      <div ref={dotRef} className={styles.dot} aria-hidden="true" />
      <div ref={ringRef} className={`${styles.ring} ${label ? styles.labeled : ''}`} aria-hidden="true">
        {label ? <span className={styles.label}>{label}</span> : null}
      </div>
    </>
  )
}
