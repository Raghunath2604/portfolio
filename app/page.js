'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import Lenis from 'lenis'
import { ScrollTrigger } from '@/lib/gsap'
import profile from '@/data/profile.json'
import StudioHud from '@/components/ui/StudioHud'
import WorksOverlay from '@/components/sections/WorksOverlay'
import ArchiveIndex from '@/components/sections/ArchiveIndex'
import AboutSection from '@/components/sections/AboutSection'
import ContactSection from '@/components/sections/ContactSection'
import ProjectModal from '@/components/sections/ProjectModal'
import CredentialsDrawer from '@/components/sections/CredentialsDrawer'

const PortfolioCanvas = dynamic(() => import('@/components/three/PortfolioCanvas'), { ssr: false })

let cachedWebGL = null
function subscribeNoop() {
  return () => {}
}
function detectWebGLSnapshot() {
  if (cachedWebGL !== null) return cachedWebGL
  try {
    const c = document.createElement('canvas')
    cachedWebGL = Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    cachedWebGL = false
  }
  return cachedWebGL
}
function detectWebGLServerSnapshot() {
  return true
}

export default function Home() {
  const lenisRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const scrollVelocityRef = useRef(0)

  const hasWebGL = useSyncExternalStore(
    subscribeNoop,
    detectWebGLSnapshot,
    detectWebGLServerSnapshot
  )
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [zeroGravity, setZeroGravity] = useState(false)
  const [hoveredProject, setHoveredProject] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [credentialsOpen, setCredentialsOpen] = useState(false)
  const [scrollPct, setScrollPct] = useState(0)
  const [activeSection, setActiveSection] = useState('works')
  const [isDarkSurface, setIsDarkSurface] = useState(false)

  const projects = useMemo(() => profile.projects, [])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.1,
      smoothWheel: !reduced,
      wheelMultiplier: 0.95,
    })
    lenisRef.current = lenis

    const updateScrollState = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll))
      scrollProgressRef.current = p
      setScrollPct(p)

      const contactEl = document.getElementById('contact')
      const aboutEl = document.getElementById('about')
      const mid = window.innerHeight * 0.45

      if (contactEl && contactEl.getBoundingClientRect().top <= mid) {
        setActiveSection('contact')
        setIsDarkSurface(true)
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= mid) {
        setActiveSection('about')
        setIsDarkSurface(false)
      } else {
        setActiveSection('works')
        setIsDarkSurface(false)
      }
    }

    let lastY = window.scrollY
    lenis.on('scroll', (e) => {
      const dy = (e?.velocity ?? (window.scrollY - lastY) * 0.12)
      lastY = window.scrollY
      scrollVelocityRef.current = Math.max(-1.8, Math.min(1.8, dy * 0.09))
      ScrollTrigger.update()
      updateScrollState()
    })

    let rafId = 0
    const onFrame = (time) => {
      // Smoothly decay shader scroll velocity back to 0 when resting
      scrollVelocityRef.current *= 0.88
      lenis.raf(time)
      rafId = requestAnimationFrame(onFrame)
    }
    rafId = requestAnimationFrame(onFrame)
    window.addEventListener('resize', updateScrollState)
    updateScrollState()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', updateScrollState)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    if (selectedProject || credentialsOpen) lenis.stop()
    else lenis.start()
  }, [selectedProject, credentialsOpen])

  const handleNavigate = useCallback((sectionId) => {
    setSelectedProject(null)
    setCredentialsOpen(false)
    const target = document.getElementById(sectionId)
    if (!target) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.15 })
    } else {
      target.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  const handlePrevProject = useCallback(() => {
    setSelectedProject((curr) => {
      if (!curr) return null
      const idx = projects.findIndex((p) => p.id === curr.id)
      return projects[(idx - 1 + projects.length) % projects.length]
    })
  }, [projects])

  const handleNextProject = useCallback(() => {
    setSelectedProject((curr) => {
      if (!curr) return null
      const idx = projects.findIndex((p) => p.id === curr.id)
      return projects[(idx + 1) % projects.length]
    })
  }, [projects])

  return (
    <main style={{ position: 'relative', width: '100%', minHeight: '100svh' }}>
      {hasWebGL && (
        <PortfolioCanvas
          projects={projects}
          activeCategory={activeCategory}
          zeroGravity={zeroGravity}
          onSelectProject={setSelectedProject}
          onHoverProject={setHoveredProject}
          scrollProgressRef={scrollProgressRef}
          scrollVelocityRef={scrollVelocityRef}
        />
      )}

      <StudioHud
        activeSection={activeSection}
        isDarkSurface={isDarkSurface}
        scrollPct={scrollPct}
        zeroGravity={zeroGravity}
        onToggleZeroGravity={() => setZeroGravity((v) => !v)}
        onNavigate={handleNavigate}
        onOpenCredentials={() => setCredentialsOpen(true)}
      />

      <WorksOverlay
        projects={projects}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        hoveredProject={hoveredProject}
        onSelectProject={setSelectedProject}
        hasWebGL={hasWebGL}
      />

      <ArchiveIndex onSelectProject={setSelectedProject} />

      <AboutSection onOpenCredentials={() => setCredentialsOpen(true)} />

      <ContactSection />

      <ProjectModal
        project={selectedProject}
        total={projects.length}
        onClose={() => setSelectedProject(null)}
        onPrev={handlePrevProject}
        onNext={handleNextProject}
      />

      <CredentialsDrawer
        open={credentialsOpen}
        onClose={() => setCredentialsOpen(false)}
      />
    </main>
  )
}
