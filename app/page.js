'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Lenis from 'lenis'
import profile from '@/data/profile.json'
import { ambientAudio } from '@/lib/ambientAudio'
import StudioBar from '@/components/ui/StudioBar'
import StudioCursor from '@/components/ui/StudioCursor'
import MusicDock from '@/components/ui/MusicDock'
import StudioStage from '@/components/sections/StudioStage'
import CaseModal from '@/components/sections/CaseModal'

const StudioRoomCanvas = dynamic(() => import('@/components/three/StudioRoomCanvas'), { ssr: false })

export default function Home() {
  const lenisRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const scrollVelocityRef = useRef(0)
  const progressBarRef = useRef(null)

  const [activeCategory, setActiveCategory] = useState('ALL')
  const [zeroGravity, setZeroGravity] = useState(false)
  const [themeMode, setThemeMode] = useState('studio') // 'studio' | 'noir'
  const [hoveredProject, setHoveredProject] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [activeView, setActiveView] = useState('works')
  const [soundOn, setSoundOn] = useState(false)
  const [playerOpen, setPlayerOpen] = useState(false)

  const liveProjects = useMemo(
    () => profile.projects.filter((p) => !p.link.includes('github.com')),
    []
  )
  const repoProjects = useMemo(
    () => profile.projects.filter((p) => p.link.includes('github.com')),
    []
  )

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode
  }, [themeMode])

  useEffect(() => {
    return ambientAudio.subscribe(({ playing }) => setSoundOn(playing))
  }, [])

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
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`
      }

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

  const handleToggleSound = useCallback(async () => {
    await ambientAudio.toggle()
  }, [])

  const handleTogglePlayer = useCallback(() => {
    setPlayerOpen((prev) => {
      const next = !prev
      // Avoid audio clash when opening Spotify embed
      if (next && ambientAudio.playing) ambientAudio.stop()
      return next
    })
  }, [])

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
      <div ref={progressBarRef} className="scrollThread" aria-hidden="true" />
      <StudioCursor label={hoveredProject ? 'OPEN' : ''} />

      <StudioRoomCanvas
        projects={liveProjects}
        activeCategory={activeCategory}
        zeroGravity={zeroGravity}
        themeMode={themeMode}
        onSelectProject={setSelectedProject}
        onHoverProject={setHoveredProject}
        scrollProgressRef={scrollProgressRef}
        scrollVelocityRef={scrollVelocityRef}
      />

      <StudioBar
        activeView={activeView}
        zeroGravity={zeroGravity}
        themeMode={themeMode}
        soundOn={soundOn}
        playerOpen={playerOpen}
        onToggleZeroGravity={() => setZeroGravity((v) => !v)}
        onToggleTheme={() => setThemeMode((m) => (m === 'studio' ? 'noir' : 'studio'))}
        onToggleSound={handleToggleSound}
        onTogglePlayer={handleTogglePlayer}
        onNavigate={handleNavigate}
      />

      <MusicDock
        open={playerOpen}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onClose={() => setPlayerOpen(false)}
      />

      <StudioStage
        liveProjects={liveProjects}
        repoProjects={repoProjects}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        hoveredProject={hoveredProject}
        onSelectProject={setSelectedProject}
        onOpenPlayer={handleTogglePlayer}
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
