'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Lenis from 'lenis'
import profile from '@/data/profile.json'
import { musicPlayer } from '@/lib/musicPlayer'
import StudioBar from '@/components/ui/StudioBar'
import StudioCursor from '@/components/ui/StudioCursor'
import StudioLoader from '@/components/ui/StudioLoader'
import MusicDock from '@/components/ui/MusicDock'
import StudioStage from '@/components/sections/StudioStage'
import CaseModal from '@/components/sections/CaseModal'
import QuickJump from '@/components/ui/QuickJump'

const StudioRoomCanvas = dynamic(() => import('@/components/three/StudioRoomCanvas'), { ssr: false })

const CHAPTERS = [
  { id: 'works', num: '01' },
  { id: 'about', num: '02' },
  { id: 'work', num: '03' },
  { id: 'index', num: '04' },
  { id: 'contact', num: '05' },
]

function slugifyTitle(title) {
  return String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export default function Home() {
  const lenisRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const worksLocalRef = useRef(0)
  const scrollVelocityRef = useRef(0)
  const sectionWeightsRef = useRef({ works: 1, about: 0, work: 0, index: 0, contact: 0 })
  const progressBarRef = useRef(null)
  const toastTimerRef = useRef(null)
  const paramHydratedRef = useRef(false)

  const [activeCategory, setActiveCategory] = useState('ALL')
  const [zeroGravity, setZeroGravity] = useState(false)
  const [gravityToast, setGravityToast] = useState({ open: false, text: '' })
  const [themeMode, setThemeMode] = useState('light')
  const [hoveredProject, setHoveredProject] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [entered, setEntered] = useState(false)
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

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('rg-theme')
      if (saved === 'dark' || saved === 'light') {
        requestAnimationFrame(() => setThemeMode(saved))
      }
      const param = new URLSearchParams(window.location.search).get('project')
      if (param) {
        const match = allProjects.find((p) => slugifyTitle(p.title) === param.toLowerCase())
        if (match) {
          requestAnimationFrame(() => {
            setSelectedProject(match)
            paramHydratedRef.current = true
          })
          return
        }
      }
    } catch {}
    paramHydratedRef.current = true
  }, [allProjects])

  // Keep URL shareable when opening, stepping, or closing a case study modal
  useEffect(() => {
    if (!paramHydratedRef.current) return
    try {
      const url = new URL(window.location.href)
      if (selectedProject) {
        url.searchParams.set('project', slugifyTitle(selectedProject.title))
      } else {
        url.searchParams.delete('project')
      }
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
    } catch {}
  }, [selectedProject])

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode
    try { window.localStorage.setItem('rg-theme', themeMode) } catch {}
  }, [themeMode])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSelectedProject(null)
        setPaletteOpen((v) => !v)
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || selectedProject || paletteOpen) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return
      const k = e.key.toLowerCase()
      const idxMap = { 1: 'works', 2: 'about', 3: 'work', 4: 'index', 5: 'contact' }
      if (idxMap[k]) {
        const target = document.getElementById(idxMap[k])
        if (target) {
          if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 0.9 })
          else target.scrollIntoView({ behavior: 'smooth' })
        }
      } else if (k === 'm') {
        musicPlayer.toggle()
      } else if (k === 'g') {
        const next = !zeroGravity
        setZeroGravity(next)
        setGravityToast({ open: true, text: next ? 'ZERO GRAVITY · ENGAGED' : 'HELIX ORBIT · RESTORED' })
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        toastTimerRef.current = setTimeout(() => {
          setGravityToast((prev) => ({ ...prev, open: false }))
        }, 2200)
      } else if (k === 't') {
        setThemeMode((m) => (m === 'light' ? 'dark' : 'light'))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen, selectedProject, zeroGravity])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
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

  const handleToggleZeroGravity = useCallback(() => {
    const next = !zeroGravity
    setZeroGravity(next)
    setGravityToast({ open: true, text: next ? 'ZERO GRAVITY · ENGAGED' : 'HELIX ORBIT · RESTORED' })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setGravityToast((prev) => ({ ...prev, open: false }))
    }, 2200)
  }, [zeroGravity])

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

  const cursorLabel = isDragging ? 'SPIN' : hoveredProject ? 'OPEN' : ''

  return (
    <main style={{ position: 'relative', width: '100%', minHeight: '100svh' }}>
      <StudioLoader onReady={() => setEntered(true)} />
      <div ref={progressBarRef} className="scrollThread" aria-hidden="true" />
      <StudioCursor label={cursorLabel} />

      <StudioRoomCanvas
        projects={allProjects}
        activeCategory={activeCategory}
        zeroGravity={zeroGravity}
        themeMode={themeMode}
        entered={entered}
        onSelectProject={setSelectedProject}
        onHoverProject={setHoveredProject}
        onDragChange={setIsDragging}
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
        onToggleZeroGravity={handleToggleZeroGravity}
        onToggleTheme={handleToggleTheme}
        onToggleMusic={handleToggleMusic}
        onToggleDock={() => setDockOpen((d) => !d)}
        onOpenPalette={() => setPaletteOpen(true)}
        onNavigate={handleNavigate}
      />

      {/* Minimalist chapter tick rail (hidden on hero & mobile) */}
      <aside
        className={`chapterRail ${activeView === 'works' ? 'chapterRailHidden' : ''}`}
        aria-label="Chapter progress"
      >
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => handleNavigate(ch.id)}
            aria-label={`Jump to ${ch.id}`}
            title={ch.id.toUpperCase()}
            className={`chapterTick ${activeView === ch.id ? 'chapterTickActive' : ''}`}
          >
            <span>{ch.num}</span>
            <i aria-hidden="true" />
          </button>
        ))}
      </aside>

      {/* Brief atmospheric state pulse when toggling Zero Gravity */}
      <div
        className={`modeToast ${gravityToast.open ? 'modeToastVisible' : ''}`}
        role="status"
        aria-live="polite"
      >
        <i aria-hidden="true" />
        <span>{gravityToast.text}</span>
      </div>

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
        onToggleZeroGravity={handleToggleZeroGravity}
        onToggleMusic={handleToggleMusic}
      />
    </main>
  )
}
