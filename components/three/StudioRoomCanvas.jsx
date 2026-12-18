'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { ambientAudio } from '@/lib/ambientAudio'

const GRID_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`

// Pure bright 6g-studio.com barrel-warped white studio room grid
const GRID_FRAG = `
  precision highp float;
  uniform float uScroll;
  uniform float uVelocity;
  uniform vec2 uAspect;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float gridLine(vec2 p, float spacing, float thickness) {
    vec2 g = abs(fract(p / spacing - 0.5) - 0.5) * spacing;
    float d = min(g.x, g.y);
    return 1.0 - smoothstep(thickness * 0.4, thickness, d);
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    vec2 p = uv * uAspect;
    float r2 = dot(uv, uv);

    // Subtle fisheye studio wall curvature matching 6g-studio.com
    vec2 warped = p * (1.0 + r2 * 0.22);
    warped += uMouse * 0.035;
    warped.y += uScroll * 0.42;
    warped.x += sin(warped.y * 2.2 + uScroll * 7.0) * clamp(uVelocity, -1.0, 1.0) * 0.045;

    vec3 center = vec3(1.0, 1.0, 1.0);
    vec3 edge = vec3(0.962, 0.962, 0.966);
    vec3 bg = mix(center, edge, clamp(r2 * 0.52, 0.0, 1.0));

    float lines = gridLine(warped, 0.58, 0.0052);
    float fade = smoothstep(1.95, 0.25, length(uv));
    bg = mix(bg, vec3(0.08, 0.08, 0.09), lines * 0.075 * fade);

    gl_FragColor = vec4(bg, 1.0);
  }
`

const CARD_VERT = `
  uniform float uBend;
  uniform float uHover;
  uniform float uVelocity;
  varying vec2 vUv;
  varying float vEdge;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = pos.x / 1.25;
    float bendAmt = uBend * (1.0 - uHover * 0.88);
    pos.z -= nx * nx * bendAmt;
    float v = clamp(uVelocity, -1.4, 1.4);
    pos.z += sin(uv.y * 3.14159265) * v * 0.16;
    pos.z += uHover * 0.22;
    vEdge = abs(nx) * bendAmt;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const CARD_FRAG = `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uActive;
  uniform float uVelocity;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vEdge;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = roundedBoxSDF(p, uSize * 0.5 - 0.01, 0.055);
    float mask = 1.0 - smoothstep(-0.008, 0.012, d);
    if (mask <= 0.01) discard;

    // Subtle RGB dispersion only during fast scrolling
    float shift = clamp(abs(uVelocity) * 0.0045, 0.0, 0.006);
    float r = texture2D(uMap, clamp(vUv + vec2(0.0, shift), 0.0, 1.0)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, clamp(vUv - vec2(0.0, shift), 0.0, 1.0)).b;
    vec3 col = vec3(r, g, b);

    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(lum) * 0.98, col, mix(0.2, 1.0, uActive));
    col -= vec3(vEdge * 0.04);

    // Crisp hairline card frame, turning bold crimson #E11D48 on hover
    float border = smoothstep(-0.022, -0.004, d) * (1.0 - smoothstep(-0.004, 0.012, d));
    vec3 borderCol = mix(vec3(0.10, 0.10, 0.11), vec3(0.882, 0.114, 0.282), uHover);
    col = mix(col, borderCol, border * mix(0.22, 0.9, uHover));

    gl_FragColor = vec4(col, mask * uOpacity);
  }
`

export default function StudioRoomCanvas({
  projects,
  activeCategory,
  zeroGravity,
  onSelectProject,
  onHoverProject,
  scrollProgressRef,
  scrollVelocityRef,
}) {
  const mountRef = useRef(null)
  const categoryRef = useRef(activeCategory)
  const zeroGRef = useRef(zeroGravity)
  const onSelectRef = useRef(onSelectProject)
  const onHoverRef = useRef(onHoverProject)

  useEffect(() => { categoryRef.current = activeCategory }, [activeCategory])
  useEffect(() => { zeroGRef.current = zeroGravity }, [zeroGravity])
  useEffect(() => { onSelectRef.current = onSelectProject }, [onSelectProject])
  useEffect(() => { onHoverRef.current = onHoverProject }, [onHoverProject])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let W = mount.clientWidth || window.innerWidth
    let H = mount.clientHeight || window.innerHeight

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      return
    }
    renderer.setSize(W, H)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.autoClear = false
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;'
    mount.appendChild(renderer.domElement)

    // 1. Barrel-warped studio room grid backdrop
    const bgScene = new THREE.Scene()
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_VERT,
      fragmentShader: GRID_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uScroll: { value: 0 },
        uVelocity: { value: 0 },
        uAspect: { value: new THREE.Vector2(W / Math.max(1, H), 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    })
    bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gridMat))

    // 2. Main 3D spatial room
    const scene = new THREE.Scene()
    const isNarrow = W < 768
    const camera = new THREE.PerspectiveCamera(isNarrow ? 54 : 44, W / Math.max(1, H), 0.1, 60)
    camera.position.set(0, 0.05, isNarrow ? 10.2 : 8.5)

    const loader = new THREE.TextureLoader()

    // ── CENTER: Raghunath's Floating 3D Clone Avatar (+ White-Clay About Twin) ──
    const avatarGroup = new THREE.Group()
    scene.add(avatarGroup)

    const cloneTex = loader.load('/assets/avatar-clone.png')
    cloneTex.colorSpace = THREE.SRGBColorSpace
    cloneTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    const clayTex = loader.load('/assets/avatar-clay.png')
    clayTex.colorSpace = THREE.SRGBColorSpace
    clayTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    // Exact cropped aspect ratio computed dynamically once texture loads
    const avatarGeo = new THREE.PlaneGeometry(3.45, 4.75, 1, 1)
    const cloneMat = new THREE.MeshBasicMaterial({
      map: cloneTex,
      transparent: true,
      depthWrite: true,
      alphaTest: 0.04,
      opacity: 1,
    })
    const clayMat = new THREE.MeshBasicMaterial({
      map: clayTex,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.04,
      opacity: 0,
    })

    const fitAspect = (tex) => {
      if (!tex.image || !tex.image.height) return
      const aspect = tex.image.width / tex.image.height
      const targetH = isNarrow ? 4.35 : 4.95
      avatarMesh.scale.set((targetH * aspect) / 3.45, targetH / 4.75, 1)
      clayMesh.scale.copy(avatarMesh.scale)
    }
    cloneTex.onUpdate = () => fitAspect(cloneTex)

    const avatarMesh = new THREE.Mesh(avatarGeo, cloneMat)
    avatarMesh.position.set(0, -0.05, 0)
    const clayMesh = new THREE.Mesh(avatarGeo, clayMat)
    clayMesh.position.set(0, -0.05, 0.01)
    avatarGroup.add(avatarMesh, clayMesh)

    // Soft floating floor shadow oval beneath sneakers (grounds avatar effortlessly!)
    const shCanvas = document.createElement('canvas')
    shCanvas.width = 256
    shCanvas.height = 64
    const sctx = shCanvas.getContext('2d')
    const grad = sctx.createRadialGradient(128, 32, 4, 128, 32, 120)
    grad.addColorStop(0, 'rgba(15, 15, 18, 0.16)')
    grad.addColorStop(0.55, 'rgba(15, 15, 18, 0.06)')
    grad.addColorStop(1, 'rgba(15, 15, 18, 0)')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 256, 64)
    const shadowTex = new THREE.CanvasTexture(shCanvas)
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.55), shadowMat)
    shadowMesh.position.set(0, -2.52, -0.3)
    scene.add(shadowMesh)

    // ── WIDE, CLEAN ORBITAL RING: 5 Real Live Website Screenshots ──
    const cardsGroup = new THREE.Group()
    scene.add(cardsGroup)

    const cardW = isNarrow ? 1.85 : 2.38
    const cardH = cardW * (900 / 1440) // exact 16:10 match to real captures
    const cardGeo = new THREE.PlaneGeometry(cardW, cardH, 24, 14)

    // Carefully choreographed starting angles so NO card ever blocks Raghunath's face!
    const presetSlots = [
      { angle: -0.22, y: 1.05 },   // upper right: mlopsde.me
      { angle: 0.42, y: -1.15 },   // lower right: Bluestock
      { angle: 3.35, y: 0.95 },    // upper left: ReviewPilot
      { angle: 2.68, y: -1.15 },   // lower left: PPO vs SAC
      { angle: 1.57, y: 1.92 },    // high rear behind avatar: HirePilot
    ]

    const cardItems = projects.map((proj, i) => {
      const tex = loader.load(proj.image)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex },
          uBend: { value: 0.16 },
          uHover: { value: 0 },
          uActive: { value: 1 },
          uOpacity: { value: 1 },
          uVelocity: { value: 0 },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
        },
      })

      const mesh = new THREE.Mesh(cardGeo, mat)
      mesh.userData = { index: i, project: proj }
      const slot = presetSlots[i] ?? { angle: (i / projects.length) * Math.PI * 2, y: 0 }
      const rx = isNarrow ? 2.55 : 4.25
      const rz = isNarrow ? 1.75 : 2.35
      const pos = new THREE.Vector3(Math.cos(slot.angle) * rx, slot.y, Math.sin(slot.angle) * rz)
      mesh.position.copy(pos)
      cardsGroup.add(mesh)

      return {
        mesh,
        mat,
        tex,
        project: proj,
        index: i,
        baseAngle: slot.angle,
        baseY: slot.y,
        rx,
        rz,
        pos,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.012, (Math.random() - 0.5) * 0.01, (Math.random() - 0.5) * 0.008),
        phase: i * 1.3 + 0.4,
        hoverAmt: 0,
        activeAmt: 1,
      }
    })

    // Raycaster hover/click on the 5 real website plates
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2(-5, -5)
    const mouseSmooth = new THREE.Vector2(0, 0)
    const mouseVel = new THREE.Vector2(0, 0)
    let hoveredIdx = -1
    let lastX = 0
    let lastY = 0
    let hasPointer = false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const onMove = (e) => {
      const r = mount.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1
      const ny = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1)
      if (hasPointer) {
        mouseVel.x = (nx - lastX) * 0.75
        mouseVel.y = (ny - lastY) * 0.75
      }
      lastX = nx
      lastY = ny
      hasPointer = true
      pointer.set(nx, ny)
    }

    const onLeave = () => {
      pointer.set(-5, -5)
      if (hoveredIdx !== -1) {
        hoveredIdx = -1
        onHoverRef.current?.(null)
        renderer.domElement.style.cursor = 'auto'
      }
    }

    const onClick = () => {
      if ((scrollProgressRef?.current ?? 0) > 0.42) return
      if (hoveredIdx >= 0 && cardItems[hoveredIdx]) {
        onSelectRef.current?.(cardItems[hoveredIdx].project)
      }
    }

    const onResize = () => {
      W = mount.clientWidth || window.innerWidth
      H = mount.clientHeight || window.innerHeight
      const narrow = W < 768
      camera.fov = narrow ? 54 : 44
      camera.aspect = W / Math.max(1, H)
      camera.updateProjectionMatrix()
      renderer.setSize(W, H)
      gridMat.uniforms.uAspect.value.set(W / Math.max(1, H), 1)
      fitAspect(cloneTex)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener('click', onClick)
    window.addEventListener('resize', onResize)

    const timer = new THREE.Timer()
    timer.update(performance.now())
    let rafId = 0
    const tmpTarget = new THREE.Vector3()
    const lookTarget = new THREE.Vector3()

    const tick = (ts) => {
      rafId = requestAnimationFrame(tick)
      timer.update(ts)
      const t = reduced ? 0 : timer.getElapsed()
      const scrollP = scrollProgressRef?.current ?? 0 // 0..1
      const vel = reduced ? 0 : (scrollVelocityRef?.current ?? 0)

      // Smooth state transitions matching 6g-studio.com:
      // 0.00 -> 0.36: WORKS (color floating clone + 5 wide orbiting real live sites)
      // 0.36 -> 0.54: transition into ABOUT (clone turns sculpted alabaster clay + red sneakers glow, cards sweep smoothly away!)
      const clayBlend = THREE.MathUtils.smoothstep(scrollP, 0.30, 0.52)
      const worksFade = 1.0 - THREE.MathUtils.smoothstep(scrollP, 0.28, 0.48)

      mouseSmooth.x += (pointer.x * 0.5 - mouseSmooth.x) * 0.055
      mouseSmooth.y += (pointer.y * 0.5 - mouseSmooth.y) * 0.055
      mouseVel.multiplyScalar(0.92)

      gridMat.uniforms.uScroll.value = scrollP
      gridMat.uniforms.uVelocity.value = vel
      gridMat.uniforms.uMouse.value.copy(mouseSmooth)

      // Subtle camera float + responsive tilt
      camera.position.x = mouseSmooth.x * 0.55
      camera.position.y = 0.05 + mouseSmooth.y * 0.35
      camera.position.z = (W < 768 ? 10.2 : 8.5) + clayBlend * 0.7
      camera.lookAt(0, 0, 0)

      // Floating clone breathing, gentle zero-G tilt, and color -> white clay morph!
      const bob = reduced ? 0 : Math.sin(t * 1.15) * (zeroGRef.current ? 0.22 : 0.11)
      // Keep avatar cleanly forward on narrow mobile screens so no card blocks his face
      avatarGroup.position.z = W < 768 ? 1.15 : 0.0
      avatarGroup.position.y = bob + clayBlend * 0.08
      avatarGroup.position.x = mouseSmooth.x * 0.12
      avatarGroup.rotation.y = mouseSmooth.x * 0.16 + Math.sin(t * 0.5) * 0.04
      avatarGroup.rotation.z = -mouseSmooth.x * 0.04 + Math.cos(t * 0.7) * 0.015
      avatarGroup.rotation.x = mouseSmooth.y * 0.06
      // Softly drop avatar contrast & morph into sculpted clay twin in About / Contact
      cloneMat.opacity = 1.0 - clayBlend
      clayMat.opacity = clayBlend * (1.0 - THREE.MathUtils.smoothstep(scrollP, 0.76, 0.96) * 0.35)
      shadowMesh.scale.setScalar(1.0 - bob * 0.55)
      shadowMat.opacity = 0.85 * (1.0 - clayBlend * 0.55)

      // Raycast cards only while in WORKS state
      if (scrollP < 0.36 && hasPointer) {
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObjects(cardItems.map((c) => c.mesh), false)
        const nextIdx = hits.length > 0 ? hits[0].object.userData.index : -1
        if (nextIdx !== hoveredIdx) {
          hoveredIdx = nextIdx
          if (hoveredIdx >= 0) {
            renderer.domElement.style.cursor = 'pointer'
            onHoverRef.current?.(cardItems[hoveredIdx].project)
            ambientAudio.hoverTick()
          } else {
            renderer.domElement.style.cursor = 'auto'
            onHoverRef.current?.(null)
          }
        }
      } else if (hoveredIdx !== -1) {
        hoveredIdx = -1
        onHoverRef.current?.(null)
        renderer.domElement.style.cursor = 'auto'
      }

      const activeCat = categoryRef.current
      const isZeroG = zeroGRef.current
      const orbitRot = scrollP * Math.PI * 1.15 + (reduced ? 0 : t * 0.065)

      cardItems.forEach((item) => {
        const matches = activeCat === 'ALL' || item.project.category === activeCat
        const isHov = item.index === hoveredIdx
        item.hoverAmt += ((isHov ? 1 : 0) - item.hoverAmt) * 0.12
        item.activeAmt += ((matches ? 1 : 0) - item.activeAmt) * 0.09

        if (isZeroG && !reduced) {
          item.vel.x += mouseVel.x * 0.016 + Math.sin(t * 0.6 + item.phase) * 0.0005
          item.vel.y += mouseVel.y * 0.016 + Math.cos(t * 0.5 + item.phase) * 0.0004
          item.vel.multiplyScalar(0.985)
          item.pos.add(item.vel)
          const mx = W < 768 ? 3.2 : 5.2
          const my = 2.65
          if (item.pos.x > mx || item.pos.x < -mx) item.vel.x *= -0.78
          if (item.pos.y > my || item.pos.y < -my) item.vel.y *= -0.78
          if (item.pos.z > 2.4 || item.pos.z < -2.8) item.vel.z *= -0.78
          item.mesh.position.lerp(item.pos, 0.2)
          item.mesh.lookAt(camera.position)
        } else {
          const theta = item.baseAngle + orbitRot
          const spread = matches ? 1.0 : 1.14
          const pull = item.hoverAmt * 0.45
          const exitPush = clayBlend * 3.0
          tmpTarget.set(
            Math.cos(theta) * (item.rx * spread + exitPush - pull),
            item.baseY + Math.sin(t * 0.7 + item.phase) * 0.12 + clayBlend * (item.index % 2 === 0 ? 1.4 : -1.2),
            Math.sin(theta) * (item.rz * spread - pull * 0.5)
          )
          // Keep center avatar silhouette unobstructed on both desktop and mobile
          if (W < 768) {
            tmpTarget.z = Math.min(tmpTarget.z, -0.8)
            tmpTarget.y += Math.sign(tmpTarget.y || 1) * 0.45
          } else if (Math.abs(tmpTarget.x) < 1.65 && tmpTarget.z > -0.2 && !isHov) {
            tmpTarget.z = -1.6
          }
          item.pos.lerp(tmpTarget, 0.085)
          item.mesh.position.copy(item.pos)
          lookTarget.set(camera.position.x * 0.18, item.mesh.position.y * 0.18, camera.position.z)
          item.mesh.lookAt(lookTarget)
        }

        const s = (matches ? 1.0 : 0.85) * (1.0 + item.hoverAmt * 0.12)
        item.mesh.scale.setScalar(s)
        item.mat.uniforms.uOpacity.value = (matches ? 1.0 : 0.22) * worksFade
        item.mat.uniforms.uHover.value = item.hoverAmt
        item.mat.uniforms.uActive.value = item.activeAmt
        item.mat.uniforms.uVelocity.value = vel
        item.mesh.visible = worksFade > 0.015
      })

      renderer.clear(true, true, true)
      renderer.render(bgScene, bgCam)
      renderer.clearDepth()
      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('click', onClick)
      window.removeEventListener('resize', onResize)
      gridMat.dispose()
      avatarGeo.dispose(); cloneTex.dispose(); clayTex.dispose(); cloneMat.dispose(); clayMat.dispose()
      shadowTex.dispose(); shadowMat.dispose()
      cardGeo.dispose()
      cardItems.forEach((c) => { c.tex.dispose(); c.mat.dispose() })
      timer.dispose()
      renderer.dispose()
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
    }
  }, [projects, scrollProgressRef, scrollVelocityRef])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
    />
  )
}
