'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const GRID_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`

// Continuous scroll-reactive architectural barrel-warped grid (LIGHT & DARK monochrome)
const GRID_FRAG = `
  precision highp float;
  uniform float uScroll;
  uniform float uVelocity;
  uniform float uDark;
  uniform vec2 uAspect;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float gridLine(vec2 p, float spacing, float thickness) {
    vec2 g = abs(fract(p / spacing - 0.5) - 0.5) * spacing;
    float d = min(g.x, g.y);
    return 1.0 - smoothstep(thickness * 0.35, thickness, d);
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    vec2 p = uv * uAspect;
    float r2 = dot(uv, uv);

    // Subtle curvature breathing deeper as user travels through the 3D scroll tunnel
    float bend = 0.22 + sin(uScroll * 3.14159) * 0.14;
    vec2 warped = p * (1.0 + r2 * bend);
    warped += uMouse * 0.045;
    warped.y += uScroll * 1.45;
    warped.x += sin(warped.y * 1.8 + uScroll * 6.0) * clamp(uVelocity, -1.0, 1.0) * 0.045;

    vec3 lBg = mix(vec3(1.0, 1.0, 1.0), vec3(0.952, 0.953, 0.962), clamp(r2 * 0.58, 0.0, 1.0));
    vec3 dBg = mix(vec3(0.068, 0.068, 0.078), vec3(0.025, 0.025, 0.032), clamp(r2 * 0.68, 0.0, 1.0));
    vec3 bg = mix(lBg, dBg, uDark);

    float major = gridLine(warped, 0.58, 0.0052);
    float minor = gridLine(warped + 0.29, 0.29, 0.0022);
    float fade = smoothstep(2.05, 0.18, length(uv));

    vec3 lGrid = vec3(0.07, 0.07, 0.09);
    vec3 dGrid = vec3(0.92, 0.92, 0.96);
    vec3 gCol = mix(lGrid, dGrid, uDark);
    float gAlpha = mix(0.078, 0.115, uDark);

    bg = mix(bg, gCol, major * gAlpha * fade);
    bg = mix(bg, gCol, minor * gAlpha * 0.24 * fade);

    // Subtle crisp vanishing horizon glow at closing contact section
    float horizon = exp(-pow((uv.y + 0.18) * 3.8, 2.0)) * smoothstep(0.75, 1.0, uScroll);
    bg = mix(bg, mix(vec3(0.92, 0.92, 0.94), vec3(0.11, 0.11, 0.13), uDark), horizon * 0.45);

    gl_FragColor = vec4(bg, 1.0);
  }
`

const AVATAR_VERT = `
  uniform float uMouseX;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = (uv - 0.5) * 2.0;
    float r2 = dot(centered, centered);
    float volume = max(0.0, 1.0 - r2 * 0.65);
    pos.z += volume * 0.28;
    pos.x += volume * uMouseX * 0.045;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const AVATAR_FRAG = `
  precision highp float;
  uniform sampler2D uClone;
  uniform sampler2D uClay;
  uniform float uClayBlend;
  uniform float uDark;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.01) discard;
    vec4 c0 = texture2D(uClone, vUv);
    vec4 c1 = texture2D(uClay, vUv);
    // Lift non-crimson neutral folds into bright alabaster white clay while keeping red sneakers vivid
    float redLead = c1.r - max(c1.g, c1.b);
    float keepRed = smoothstep(0.14, 0.30, redLead);
    vec3 clayBright = mix(pow(clamp(c1.rgb, 0.001, 1.0), vec3(0.62)) * 1.06, c1.rgb, keepRed);
    vec4 col = mix(c0, vec4(clamp(clayBright, 0.0, 1.0), c1.a), uClayBlend);
    if (col.a < 0.05) discard;

    float edgeMaskA = smoothstep(0.08, 0.88, col.a);
    vec3 rgb = mix(col.rgb, col.rgb * mix(0.76, 1.0, edgeMaskA), uDark);
    gl_FragColor = vec4(rgb, smoothstep(0.08, 0.68, col.a) * uOpacity);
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
    pos.z += uHover * 0.28;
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
  uniform float uDark;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vEdge;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = roundedBoxSDF(p, uSize * 0.5 - 0.01, 0.05);
    float mask = 1.0 - smoothstep(-0.008, 0.012, d);
    if (mask <= 0.01) discard;

    float shift = clamp(abs(uVelocity) * 0.004, 0.0, 0.0055);
    float r = texture2D(uMap, clamp(vUv + vec2(0.0, shift), 0.0, 1.0)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, clamp(vUv - vec2(0.0, shift), 0.0, 1.0)).b;
    vec3 col = vec3(r, g, b);

    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(lum) * 0.96, col, mix(0.22, 1.0, uActive));
    col -= vec3(vEdge * 0.04);

    float border = smoothstep(-0.022, -0.004, d) * (1.0 - smoothstep(-0.004, 0.012, d));
    vec3 idleBorder = mix(vec3(0.10, 0.10, 0.11), vec3(0.92, 0.92, 0.95), uDark);
    vec3 borderCol = mix(idleBorder, vec3(0.882, 0.114, 0.282), uHover);
    col = mix(col, borderCol, border * mix(mix(0.22, 0.34, uDark), 0.95, uHover));

    gl_FragColor = vec4(col, mask * uOpacity);
  }
`

export default function StudioRoomCanvas({
  projects,
  activeCategory,
  zeroGravity,
  themeMode,
  onSelectProject,
  onHoverProject,
  scrollProgressRef,
  scrollVelocityRef,
  sectionWeightsRef,
}) {
  const mountRef = useRef(null)
  const categoryRef = useRef(activeCategory)
  const zeroGRef = useRef(zeroGravity)
  const darkTargetRef = useRef(themeMode === 'dark' ? 1 : 0)
  const onSelectRef = useRef(onSelectProject)
  const onHoverRef = useRef(onHoverProject)

  useEffect(() => { categoryRef.current = activeCategory }, [activeCategory])
  useEffect(() => { zeroGRef.current = zeroGravity }, [zeroGravity])
  useEffect(() => { darkTargetRef.current = themeMode === 'dark' ? 1 : 0 }, [themeMode])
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
        uDark: { value: darkTargetRef.current },
        uAspect: { value: new THREE.Vector2(W / Math.max(1, H), 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    })
    bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gridMat))

    const scene = new THREE.Scene()
    const isNarrow = W < 768
    const camera = new THREE.PerspectiveCamera(isNarrow ? 54 : 44, W / Math.max(1, H), 0.1, 80)
    camera.position.set(0, 0.05, isNarrow ? 10.2 : 8.5)

    // Subtle 3D architectural tunnel frames giving genuine camera-dolly depth on scroll
    const framesGroup = new THREE.Group()
    scene.add(framesGroup)
    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(10.8, 6.2, 0.01))
    const frameMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.07,
    })
    const tunnelFrames = []
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.LineSegments(frameGeo, frameMat)
      seg.position.z = -3 - i * 4.2
      framesGroup.add(seg)
      tunnelFrames.push(seg)
    }

    // ── LIKENESS AVATAR: Color Hero (WORKS) -> Alabaster White Clay Companion (EXPERIENCE/ABOUT) ──
    const loader = new THREE.TextureLoader()
    const avatarGroup = new THREE.Group()
    scene.add(avatarGroup)

    const avatarGeo = new THREE.PlaneGeometry(3.45, 4.75, 24, 32)
    const avatarMat = new THREE.ShaderMaterial({
      vertexShader: AVATAR_VERT,
      fragmentShader: AVATAR_FRAG,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uClone: { value: null },
        uClay: { value: null },
        uClayBlend: { value: 0 },
        uDark: { value: darkTargetRef.current },
        uMouseX: { value: 0 },
        uOpacity: { value: 1 },
      },
    })
    const avatarMesh = new THREE.Mesh(avatarGeo, avatarMat)
    avatarMesh.position.set(0, -0.05, 0)
    avatarGroup.add(avatarMesh)

    const fitAspect = (tex) => {
      if (!tex || !tex.image || !tex.image.height) return
      const aspect = tex.image.width / tex.image.height
      const narrow = (mount.clientWidth || window.innerWidth) < 768
      const targetH = narrow ? 3.2 : 4.88
      avatarMesh.scale.set((targetH * aspect) / 3.45, targetH / 4.75, 1)
    }

    const cloneTex = loader.load('/assets/avatar-clone.png', (t) => fitAspect(t))
    cloneTex.colorSpace = THREE.SRGBColorSpace
    cloneTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    const clayTex = loader.load('/assets/avatar-clay.png')
    clayTex.colorSpace = THREE.SRGBColorSpace
    clayTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    avatarMat.uniforms.uClone.value = cloneTex
    avatarMat.uniforms.uClay.value = clayTex

    // Soft grounding oval shadow beneath floating sneakers
    const shCanvas = document.createElement('canvas')
    shCanvas.width = 256
    shCanvas.height = 64
    const sctx = shCanvas.getContext('2d')
    const grad = sctx.createRadialGradient(128, 32, 4, 128, 32, 120)
    grad.addColorStop(0, 'rgba(15, 15, 18, 0.16)')
    grad.addColorStop(0.55, 'rgba(15, 15, 18, 0.05)')
    grad.addColorStop(1, 'rgba(15, 15, 18, 0)')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 256, 64)
    const shadowTex = new THREE.CanvasTexture(shCanvas)
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.54), shadowMat)
    shadowMesh.position.set(0, -2.5, -0.3)
    scene.add(shadowMesh)

    // ── ORBITAL RING: Up to 6 Real Live Website / Dashboard Plates ──
    const cardsGroup = new THREE.Group()
    scene.add(cardsGroup)

    const cardW = isNarrow ? 1.54 : 1.98
    const cardH = cardW * (900 / 1440)
    const cardGeo = new THREE.PlaneGeometry(cardW, cardH, 24, 14)

    const presetSlots = [
      { angle: -0.22, y: 1.05 },   // Cascade RecSys (upper right)
      { angle: 0.42, y: -1.12 },   // Bluestock (lower right)
      { angle: 3.36, y: 0.95 },    // mlopsde.me (upper left)
      { angle: 2.68, y: -1.12 },   // Sim-to-Real (lower left)
      { angle: 1.57, y: 1.92 },    // ReviewPilot (rear high)
      { angle: -1.57, y: -1.95 },  // PPO vs SAC (rear low)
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
          uDark: { value: darkTargetRef.current },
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
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.015, (Math.random() - 0.5) * 0.012, (Math.random() - 0.5) * 0.008),
        phase: i * 1.25 + 0.4,
        hoverAmt: 0,
        activeAmt: 1,
      }
    })

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2(-5, -5)
    const mouseSmooth = new THREE.Vector2(0, 0)
    const mouseVel = new THREE.Vector2(0, 0)
    let hoveredIdx = -1
    let lastX = 0
    let lastY = 0
    let hasPointer = false
    let dragging = false
    let dragStartX = 0
    let dragLastX = 0
    let dragMoved = 0
    let dragAngle = 0
    let dragVel = 0
    let darkSmooth = darkTargetRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const onDown = (e) => {
      if (e.target && e.target.closest && e.target.closest('button, a, input, aside, [role="dialog"]')) return
      dragging = true
      dragStartX = e.clientX
      dragLastX = e.clientX
      dragMoved = 0
    }

    const onMove = (e) => {
      const r = mount.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1
      const ny = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1)
      if (hasPointer) {
        mouseVel.x = (nx - lastX) * 0.78
        mouseVel.y = (ny - lastY) * 0.78
      }
      lastX = nx
      lastY = ny
      hasPointer = true
      pointer.set(nx, ny)

      if (dragging && (scrollProgressRef?.current ?? 0) < 0.22) {
        const dx = e.clientX - dragLastX
        dragLastX = e.clientX
        dragMoved += Math.abs(e.clientX - dragStartX)
        dragVel = -dx * 0.0042
        dragAngle += dragVel
      }
    }

    const onUp = () => { dragging = false }

    const onLeave = () => {
      dragging = false
      pointer.set(-5, -5)
      if (hoveredIdx !== -1) {
        hoveredIdx = -1
        onHoverRef.current?.(null)
        renderer.domElement.style.cursor = 'auto'
      }
    }

    const onClick = (e) => {
      if (dragMoved > 14) return
      if (e.target && e.target.closest && e.target.closest('button, a, aside, [role="dialog"]')) return
      if ((scrollProgressRef?.current ?? 0) > 0.22) return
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

    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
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
      const scrollP = scrollProgressRef?.current ?? 0
      const vel = reduced ? 0 : (scrollVelocityRef?.current ?? 0)

      darkSmooth += (darkTargetRef.current - darkSmooth) * 0.14
      frameMat.color.setHex(darkSmooth > 0.5 ? 0xf4f4f8 : 0x18181b)
      frameMat.opacity = 0.055 + scrollP * 0.04

      const weights = sectionWeightsRef?.current
      const wWorks = weights ? weights.works : 1.0 - THREE.MathUtils.smoothstep(scrollP, 0.16, 0.28)
      const wExp = weights ? weights.experience : 0
      const wContact = weights ? weights.contact : THREE.MathUtils.smoothstep(scrollP, 0.84, 0.96)

      const narrowNow = W < 768
      const heroAvatarVis = Math.min(1, wWorks * 1.15)
      const claySideVis = narrowNow ? 0 : Math.min(1, Math.max(wExp, wContact * 0.85))
      const avatarVis = Math.max(heroAvatarVis, claySideVis * 0.95)
      const clayBlend = claySideVis > heroAvatarVis ? 1.0 : 0.0

      if (!dragging) {
        dragAngle += dragVel
        dragVel *= 0.92
      }

      const aimX = hasPointer ? pointer.x * 0.5 : 0
      const aimY = hasPointer ? pointer.y * 0.5 : 0
      mouseSmooth.x += (aimX - mouseSmooth.x) * 0.055
      mouseSmooth.y += (aimY - mouseSmooth.y) * 0.055
      mouseVel.multiplyScalar(0.92)

      gridMat.uniforms.uScroll.value = scrollP
      gridMat.uniforms.uVelocity.value = vel
      gridMat.uniforms.uDark.value = darkSmooth
      gridMat.uniforms.uMouse.value.copy(mouseSmooth)

      // Continuous 3D tunnel frame fly-through tied smoothly to scroll progress
      tunnelFrames.forEach((seg, i) => {
        const travel = (scrollP * 18.0 + i * 4.2) % 25.2
        seg.position.z = 6.0 - travel
        seg.rotation.z = Math.sin(scrollP * 3.14 + i * 0.4) * 0.03 + mouseSmooth.x * 0.02
      })

      // Smooth cinematic camera dolly across acts
      const dollyZ = (narrowNow ? 10.2 : 8.5) + Math.sin(scrollP * Math.PI) * 1.1
      camera.position.x = mouseSmooth.x * 0.52 + Math.sin(scrollP * Math.PI * 2) * 0.35
      camera.position.y = 0.05 + mouseSmooth.y * 0.3 + (wContact * 0.25)
      camera.position.z = dollyZ
      camera.lookAt(0, 0, -2.0 * scrollP)

      // Avatar smoothly shifts from Hero Center (color) -> Right Architectural Corridor (alabaster white clay)
      const bob = reduced ? 0 : Math.sin(t * 1.15) * (zeroGRef.current ? 0.2 : 0.1)
      const targetAvX = claySideVis > heroAvatarVis ? 3.25 : 0.0
      const targetAvScale = claySideVis > heroAvatarVis ? 0.88 : 1.0
      avatarGroup.position.x += (targetAvX + mouseSmooth.x * 0.1 - avatarGroup.position.x) * 0.08
      avatarGroup.position.y = bob + (narrowNow ? 0.18 : 0.0)
      avatarGroup.position.z = narrowNow ? 1.15 : 0.78
      avatarGroup.scale.lerp(new THREE.Vector3(targetAvScale, targetAvScale, targetAvScale), 0.08)
      avatarGroup.rotation.y = mouseSmooth.x * 0.2 + dragAngle * 0.14 + Math.sin(t * 0.5) * 0.04 + (claySideVis > heroAvatarVis ? -0.2 : 0)
      avatarGroup.rotation.z = -mouseSmooth.x * 0.03 + Math.cos(t * 0.7) * 0.012
      avatarGroup.rotation.x = mouseSmooth.y * 0.05
      avatarMesh.visible = avatarVis > 0.02
      avatarMat.uniforms.uClayBlend.value += (clayBlend - avatarMat.uniforms.uClayBlend.value) * 0.12
      avatarMat.uniforms.uDark.value = darkSmooth
      avatarMat.uniforms.uMouseX.value = mouseSmooth.x
      avatarMat.uniforms.uOpacity.value = avatarVis

      shadowMesh.position.x = avatarGroup.position.x
      shadowMesh.position.y = narrowNow ? -1.52 : -2.35
      shadowMesh.scale.setScalar((1.0 - bob * 0.45) * targetAvScale * (narrowNow ? 0.65 : 1.0))
      shadowMat.opacity = (1.0 - darkSmooth * 0.65) * 0.85 * avatarVis

      const worksFade = Math.min(1, wWorks * 1.25)
      if (worksFade > 0.45 && hasPointer && !dragging) {
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObjects(cardItems.map((c) => c.mesh), false)
        const nextIdx = hits.length > 0 ? hits[0].object.userData.index : -1
        if (nextIdx !== hoveredIdx) {
          hoveredIdx = nextIdx
          if (hoveredIdx >= 0) {
            renderer.domElement.style.cursor = 'pointer'
            onHoverRef.current?.(cardItems[hoveredIdx].project)
          } else {
            renderer.domElement.style.cursor = 'grab'
            onHoverRef.current?.(null)
          }
        }
      } else if (hoveredIdx !== -1) {
        hoveredIdx = -1
        onHoverRef.current?.(null)
        renderer.domElement.style.cursor = dragging ? 'grabbing' : 'auto'
      }

      const activeCat = categoryRef.current
      const isZeroG = zeroGRef.current
      const orbitRot = scrollP * Math.PI * 1.85 + dragAngle + (reduced ? 0 : t * 0.062)

      cardItems.forEach((item) => {
        const matches = activeCat === 'ALL' || item.project.category === activeCat
        const isHov = item.index === hoveredIdx
        item.hoverAmt += ((isHov ? 1 : 0) - item.hoverAmt) * 0.12
        item.activeAmt += ((matches ? 1 : 0) - item.activeAmt) * 0.09

        if (isZeroG && !reduced && worksFade > 0.3) {
          item.vel.x += mouseVel.x * 0.018 + Math.sin(t * 0.6 + item.phase) * 0.0005
          item.vel.y += mouseVel.y * 0.018 + Math.cos(t * 0.5 + item.phase) * 0.0004
          item.vel.multiplyScalar(0.985)
          item.pos.add(item.vel)
          const mx = narrowNow ? 3.2 : 5.2
          const my = 2.65
          if (item.pos.x > mx || item.pos.x < -mx) item.vel.x *= -0.78
          if (item.pos.y > my || item.pos.y < -my) item.vel.y *= -0.78
          if (item.pos.z > 2.0 || item.pos.z < -2.8) item.vel.z *= -0.78
          item.mesh.position.lerp(item.pos, 0.2)
          item.mesh.lookAt(camera.position)
        } else {
          const theta = item.baseAngle + orbitRot
          const spread = matches ? 1.0 : 1.15
          const pull = item.hoverAmt * 0.45
          const exitPush = (1.0 - worksFade) * 4.5
          tmpTarget.set(
            Math.cos(theta) * (item.rx * spread + exitPush - pull),
            item.baseY + Math.sin(t * 0.72 + item.phase) * 0.12 + (1.0 - worksFade) * (item.index % 2 === 0 ? 1.6 : -1.5),
            Math.sin(theta) * (item.rz * spread - pull * 0.5) - (1.0 - worksFade) * 3.5
          )
          if (narrowNow) {
            tmpTarget.z = Math.min(tmpTarget.z, -0.8)
            tmpTarget.y += Math.sign(tmpTarget.y || 1) * 0.45
          } else if (Math.abs(tmpTarget.x) < 1.9 && tmpTarget.z > -0.35 && !isHov) {
            tmpTarget.z = -1.75
          }
          item.pos.lerp(tmpTarget, 0.088)
          if (!narrowNow && Math.abs(item.pos.x) < 1.65 && item.pos.y > -1.3 && !isHov) {
            item.pos.z = Math.min(item.pos.z, -0.45)
          }
          item.mesh.position.copy(item.pos)
          lookTarget.set(camera.position.x * 0.2, item.mesh.position.y * 0.18, camera.position.z)
          item.mesh.lookAt(lookTarget)
        }

        const s = (matches ? 1.0 : 0.85) * (1.0 + item.hoverAmt * 0.12)
        item.mesh.scale.setScalar(s)
        item.mat.uniforms.uOpacity.value = (matches ? 1.0 : 0.2) * worksFade
        item.mat.uniforms.uHover.value = item.hoverAmt
        item.mat.uniforms.uActive.value = item.activeAmt
        item.mat.uniforms.uVelocity.value = vel
        item.mat.uniforms.uDark.value = darkSmooth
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
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('click', onClick)
      window.removeEventListener('resize', onResize)
      gridMat.dispose()
      frameGeo.dispose(); frameMat.dispose()
      avatarGeo.dispose(); cloneTex.dispose(); clayTex.dispose(); avatarMat.dispose()
      shadowTex.dispose(); shadowMat.dispose()
      cardGeo.dispose()
      cardItems.forEach((c) => { c.tex.dispose(); c.mat.dispose() })
      timer.dispose()
      renderer.dispose()
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
    }
  }, [projects, scrollProgressRef, scrollVelocityRef, sectionWeightsRef])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
    />
  )
}
