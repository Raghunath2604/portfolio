'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Lenis from 'lenis'
import profile from '@/data/profile.json'
import { musicPlayer } from '@/lib/musicPlayer'
import StudioBar from '@/components/ui/StudioBar'
import StudioCursor from '@/components/ui/StudioCursor'
import MusicDock from '@/components/ui/MusicDock'
import StudioStage from '@/components/sections/StudioStage'
import CaseModal from '@/components/sections/CaseModal'
import QuickJump from '@/components/ui/QuickJump'

const StudioRoomCanvas = dynamic(() => import('@/components/three/StudioRoomCanvas'), { ssr: false })

export default function Home() {
  const lenisRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const worksLocalRef = useRef(0)
  const scrollVelocityRef = useRef(0)
  const sectionWeightsRef = useRef({ works: 1, about: 0, work: 0, index: 0, contact: 0 })
  const progressBarRef = useRef(null)

  const [activeCategory, setActiveCategory] = useState('ALL')
  const [zeroGravity, setZeroGravity] = useState(false)
  const [themeMode, setThemeMode] = useState('light')
  const [hoveredProject, setHoveredProject] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [activeView, setActiveView] = useState('works')
  const [dockOpen, setDockOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [musicState, setMusicState] = useState({
    playing: false,
    loading: false,
    currentTime: 0,
    duration: 30,
  })

  const allProjects = useMemo(() => profile.projects, [])
  const liveProjects = useMemo(
    () => profile.projects.filter((p) => !p.link.includes('github.com')),
    []
  )

  // Hydrate persisted theme preference cleanly post-mount (zero SSR mismatch)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('rg-theme')
      if (saved === 'dark' || saved === 'light') {
        requestAnimationFrame(() => setThemeMode(saved))
      }
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode
    try { window.localStorage.setItem('rg-theme', themeMode) } catch {}
  }, [themeMode])

  // Global Cmd+K / Ctrl+K quick jump palette shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSelectedProject(null)
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    return musicPlayer.subscribe(setMusicState)
  }, [])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.095,
      smoothWheel: !reduced,
      wheelMultiplier: 0.95,
    })
    lenisRef.current = lenis

    const overlapRatio = (el, vh) => {
      if (!el) return 0
      const r = el.getBoundingClientRect()
      const vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0))
      return Math.min(1, vis / Math.max(1, vh))
    }

    const updateScroll = () => {
      const vh = window.innerHeight || 900
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh)
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll))
      scrollProgressRef.current = p
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`
      }

      const wEl = document.getElementById('works')
      const aEl = document.getElementById('about')
      const wkEl = document.getElementById('work')
      const iEl = document.getElementById('index')
      const cEl = document.getElementById('contact')

      // Local normalized progress (0 -> 1) strictly across the 240vh #works falling runway
      if (wEl) {
        const wr = wEl.getBoundingClientRect()
        const runway = Math.max(1, wr.height - vh)
        worksLocalRef.current = Math.max(0, Math.min(1, -wr.top / runway))
      }

      sectionWeightsRef.current = {
        works: overlapRatio(wEl, vh),
        about: overlapRatio(aEl, vh),
        work: overlapRatio(wkEl, vh),
        index: overlapRatio(iEl, vh),
        contact: overlapRatio(cEl, vh),
      }

      const mid = vh * 0.42
      if (cEl && cEl.getBoundingClientRect().top <= mid) {
        setActiveView('contact')
      } else if (iEl && iEl.getBoundingClientRect().top <= mid) {
        setActiveView('index')
      } else if (wkEl && wkEl.getBoundingClientRect().top <= mid) {
        setActiveView('work')
      } else if (aEl && aEl.getBoundingClientRect().top <= mid) {
        setActiveView('about')
      } else {
        setActiveView('works')
      }
    }

    lenis.on('scroll', (e) => {
      const v = typeof e?.velocity === 'number' ? e.velocity : 0
      scrollVelocityRef.current = Math.max(-1.6, Math.min(1.6, v * 0.068))
      updateScroll()
    })

    let rafId = 0
    const frame = (t) => {
      scrollVelocityRef.current *= 0.89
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
    if (selectedProject || paletteOpen) lenis.stop()
    else lenis.start()
  }, [selectedProject, paletteOpen])

  const handleToggleMusic = useCallback(() => {
    musicPlayer.toggle()
  }, [])

  const handleToggleTheme = useCallback(() => {
    setThemeMode((m) => (m === 'light' ? 'dark' : 'light'))
  }, [])

  const handleNavigate = useCallback((id) => {
    setSelectedProject(null)
    const target = document.getElementById(id)
    if (!target) return
    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.0 })
    else target.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const handlePrev = useCallback(() => {
    setSelectedProject((curr) => {
      if (!curr) return null
      const i = allProjects.findIndex((p) => p.id === curr.id)
      return allProjects[(i - 1 + allProjects.length) % allProjects.length]
    })
  }, [allProjects])

  const handleNext = useCallback(() => {
    setSelectedProject((curr) => {
      if (!curr) return null
      const i = allProjects.findIndex((p) => p.id === curr.id)
      return allProjects[(i + 1) % allProjects.length]
    })
  }, [allProjects])

  return (
    <main style={{ position: 'relative', width: '100%', minHeight: '100svh' }}>
      <div ref={progressBarRef} className="scrollThread" aria-hidden="true" />
      <StudioCursor label={hoveredProject ? 'OPEN' : ''} />

      <StudioRoomCanvas
        projects={allProjects}
        activeCategory={activeCategory}
        zeroGravity={zeroGravity}
        themeMode={themeMode}
        onSelectProject={setSelectedProject}
        onHoverProject={setHoveredProject}
        scrollProgressRef={scrollProgressRef}
        worksLocalRef={worksLocalRef}
        scrollVelocityRef={scrollVelocityRef}
        sectionWeightsRef={sectionWeightsRef}
      />

      <StudioBar
        activeView={activeView}
        zeroGravity={zeroGravity}
        themeMode={themeMode}
        musicPlaying={musicState.playing}
        musicLoading={musicState.loading}
        dockOpen={dockOpen}
        onToggleZeroGravity={() => setZeroGravity((v) => !v)}
        onToggleTheme={handleToggleTheme}
        onToggleMusic={handleToggleMusic}
        onToggleDock={() => setDockOpen((d) => !d)}
        onOpenPalette={() => setPaletteOpen(true)}
        onNavigate={handleNavigate}
      />

      <MusicDock
        open={dockOpen}
        playing={musicState.playing}
        loading={musicState.loading}
        progress={musicState.duration ? musicState.currentTime / musicState.duration : 0}
        onTogglePlay={handleToggleMusic}
        onClose={() => setDockOpen(false)}
      />

      <StudioStage
        liveProjects={liveProjects}
        allProjects={allProjects}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        hoveredProject={hoveredProject}
        onSelectProject={setSelectedProject}
        musicPlaying={musicState.playing}
        onToggleMusic={handleToggleMusic}
      />

      <CaseModal
        project={selectedProject}
        total={allProjects.length}
        onClose={() => setSelectedProject(null)}
        onPrev={handlePrev}
        onNext={handleNext}
      />

      <QuickJump
        open={paletteOpen}
        projects={allProjects}
        themeMode={themeMode}
        zeroGravity={zeroGravity}
        musicPlaying={musicState.playing}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleNavigate}
        onSelectProject={(p) => { setPaletteOpen(false); setSelectedProject(p) }}
        onToggleTheme={handleToggleTheme}
        onToggleZeroGravity={() => setZeroGravity((v) => !v)}
        onToggleMusic={handleToggleMusic}
      />
    </main>
  )
}
