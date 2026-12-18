'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Lenis from 'lenis'
import profile from '@/data/profile.json'
import StudioBar from '@/components/ui/StudioBar'
import StudioStage from '@/components/sections/StudioStage'
import CaseModal from '@/components/sections/CaseModal'

const StudioRoomCanvas = dynamic(() => import('@/components/three/StudioRoomCanvas'), { ssr: false })

export default function Home() {
  const lenisRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const scrollVelocityRef = useRef(0)

  const [activeCategory, setActiveCategory] = useState('ALL')
  const [zeroGravity, setZeroGravity] = useState(false)
  const [hoveredProject, setHoveredProject] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [activeView, setActiveView] = useState('works')

  const liveProjects = useMemo(
    () => profile.projects.filter((p) => !p.link.includes('github.com')),
    []
  )
  const repoProjects = useMemo(
    () => profile.projects.filter((p) => p.link.includes('github.com')),
    []
  )

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.1,
      smoothWheel: !reduced,
      wheelMultiplier: 0.95,
    })
    lenisRef.current = lenis

    const updateScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll))
      scrollProgressRef.current = p

      const contactEl = document.getElementById('contact')
      const aboutEl = document.getElementById('about')
      const mid = window.innerHeight * 0.45

      if (contactEl && contactEl.getBoundingClientRect().top <= mid) {
        setActiveView('contact')
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= mid) {
        setActiveView('about')
      } else {
        setActiveView('works')
      }
    }

    lenis.on('scroll', (e) => {
      const v = typeof e?.velocity === 'number' ? e.velocity : 0
      scrollVelocityRef.current = Math.max(-1.4, Math.min(1.4, v * 0.06))
      updateScroll()
    })

    let rafId = 0
    const frame = (t) => {
      scrollVelocityRef.current *= 0.88
      lenis.raf(t)
      rafId = requestAnimationFrame(frame)
    }
    rafId = requestAnimationFrame(frame)
    window.addEventListener('resize', updateScroll)
    updateScroll()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', updateScroll)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    if (selectedProject) lenis.stop()
    else lenis.start()
  }, [selectedProject])

  const handleNavigate = useCallback((id) => {
    setSelectedProject(null)
    const target = document.getElementById(id)
    if (!target) return
    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.05 })
    else target.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const handlePrev = useCallback(() => {
    setSelectedProject((curr) => {
      if (!curr) return null
      const i = liveProjects.findIndex((p) => p.id === curr.id)
      return liveProjects[(i - 1 + liveProjects.length) % liveProjects.length]
    })
  }, [liveProjects])

  const handleNext = useCallback(() => {
    setSelectedProject((curr) => {
      if (!curr) return null
      const i = liveProjects.findIndex((p) => p.id === curr.id)
      return liveProjects[(i + 1) % liveProjects.length]
    })
  }, [liveProjects])

  return (
    <main style={{ position: 'relative', width: '100%', minHeight: '100svh' }}>
      <StudioRoomCanvas
        projects={liveProjects}
        activeCategory={activeCategory}
        zeroGravity={zeroGravity}
        onSelectProject={setSelectedProject}
        onHoverProject={setHoveredProject}
        scrollProgressRef={scrollProgressRef}
        scrollVelocityRef={scrollVelocityRef}
      />

      <StudioBar
        activeView={activeView}
        zeroGravity={zeroGravity}
        onToggleZeroGravity={() => setZeroGravity((v) => !v)}
        onNavigate={handleNavigate}
      />

      <StudioStage
        liveProjects={liveProjects}
        repoProjects={repoProjects}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        hoveredProject={hoveredProject}
        onSelectProject={setSelectedProject}
      />

      <CaseModal
        project={selectedProject}
        total={liveProjects.length}
        onClose={() => setSelectedProject(null)}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </main>
  )
}
