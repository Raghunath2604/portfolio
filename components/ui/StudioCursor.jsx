'use client'

import { useEffect, useRef, useState } from 'react'
import styles from '@/styles/ui/StudioCursor.module.css'

export default function StudioCursor({ label: externalLabel }) {
  const dotRef = useRef(null)
  const ringRef = useRef(null)
  const [domLabel, setDomLabel] = useState('')
  const [pressed, setPressed] = useState(false)

  const activeLabel = externalLabel || domLabel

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
      const el = target && target.closest ? target.closest('[data-cursor], a, button, [role="button"]') : null
      hoveringBtn = !!el
      const hintEl = target && target.closest ? target.closest('[data-cursor]') : null
      const nextHint = hintEl ? (hintEl.getAttribute('data-cursor') || '') : ''
      setDomLabel((prev) => (prev === nextHint ? prev : nextHint))

      if (dotRef.current) {
        dotRef.current.style.opacity = '1'
        dotRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) scale(${hoveringBtn ? 0.4 : 1})`
      }
      if (ringRef.current) ringRef.current.style.opacity = '1'
    }

    const onDown = () => setPressed(true)
    const onUp = () => setPressed(false)

    const onLeave = () => {
      visible = false
      setDomLabel('')
      setPressed(false)
      if (dotRef.current) dotRef.current.style.opacity = '0'
      if (ringRef.current) ringRef.current.style.opacity = '0'
    }

    const loop = () => {
      rx += (tx - rx) * 0.16
      ry += (ty - ry) * 0.16
      if (ringRef.current && visible) {
        const baseScale = activeLabel ? 1.0 : hoveringBtn ? 1.38 : 1.0
        const scale = pressed ? baseScale * 0.84 : baseScale
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`
      }
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [activeLabel, pressed])

  const isQuietHint = activeLabel === 'DRAG'

  return (
    <>
      <div ref={dotRef} className={styles.dot} aria-hidden="true" />
      <div
        ref={ringRef}
        className={`${styles.ring} ${activeLabel ? (isQuietHint ? styles.quietLabel : styles.labeled) : ''}`}
        aria-hidden="true"
      >
        {activeLabel ? <span className={styles.label}>{activeLabel}</span> : null}
      </div>
    </>
  )
}
