'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { audioEngine } from '@/lib/audioEngine'

const GRID_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`

const GRID_FRAG = `
  precision highp float;
  uniform float uTime;
  uniform float uDark;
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

    // Subtle curved architectural barrel warp + Scrollite velocity fluid ripple
    float r2 = dot(uv, uv);
    vec2 warped = p * (1.0 + r2 * 0.16);
    warped += uMouse * 0.04;
    warped.y += uScroll * 0.55;
    float ripple = sin(warped.y * 2.6 + uScroll * 9.0) * uVelocity * 0.085;
    warped.x += ripple * (0.4 + 0.6 * abs(uv.y));

    // Base warm paper (#F4F1EA) ↔ archival ink (#11100E)
    vec3 ivory = vec3(0.957, 0.945, 0.918);
    vec3 ivoryEdge = vec3(0.914, 0.894, 0.855);
    vec3 ink = vec3(0.067, 0.063, 0.055);
    vec3 inkEdge = vec3(0.038, 0.036, 0.032);

    vec3 bgLight = mix(ivory, ivoryEdge, clamp(r2 * 0.55, 0.0, 1.0));
    vec3 bgDark = mix(ink, inkEdge, clamp(r2 * 0.65, 0.0, 1.0));
    vec3 bg = mix(bgLight, bgDark, uDark);

    // Subtle crisp architectural grid
    float lines = gridLine(warped, 0.55, 0.0055);
    float fade = smoothstep(1.9, 0.35, length(uv));
    vec3 lineColLight = vec3(0.078, 0.071, 0.063);
    vec3 lineColDark = vec3(0.957, 0.945, 0.918);
    vec3 lineCol = mix(lineColLight, lineColDark, uDark);
    float lineAlpha = mix(0.075, 0.048, uDark) * fade;
    bg = mix(bg, lineCol, lines * lineAlpha);

    // Soft atmospheric scroll ribbon glow (Scrollite subtle vermilion/warm horizon)
    float aurora = smoothstep(0.65, 0.0, abs(uv.y + sin(uv.x * 1.6 + uTime * 0.25 + uScroll * 3.0) * 0.28));
    bg += mix(vec3(0.788, 0.231, 0.169), vec3(0.94, 0.88, 0.78), 0.7) * aurora * (0.018 + abs(uVelocity) * 0.035) * (1.0 - uDark * 0.3);

    // Ultra-subtle analog paper grain
    float grain = fract(sin(dot(vUv * (uTime * 0.01 + 1.0) * vec2(12.9898, 78.233), vec2(12.9898, 78.233))) * 43758.5453);
    bg += (grain - 0.5) * mix(0.014, 0.018, uDark);

    gl_FragColor = vec4(bg, 1.0);
  }
`

const CARD_VERT = `
  uniform float uBend;
  uniform float uHover;
  uniform float uVelocity;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = pos.x / 1.45;
    float bendAmt = uBend * (1.0 - uHover * 0.85);
    pos.z -= nx * nx * bendAmt;
    // Scroll-velocity reactive film bow & tilt (Scrollite scroll shader)
    float vClamp = clamp(uVelocity, -1.6, 1.6);
    pos.z += sin(uv.y * 3.14159265) * vClamp * 0.22;
    pos.x += (uv.y - 0.5) * vClamp * 0.06;
    pos.z += uHover * 0.14;
    vShade = abs(nx) * bendAmt * 0.55;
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
  varying float vShade;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = roundedBoxSDF(p, uSize * 0.5 - 0.01, 0.065);
    float mask = 1.0 - smoothstep(-0.008, 0.012, d);
    if (mask <= 0.01) discard;

    // Subtle scroll-velocity chromatic dispersion along Y (zero distortion when still)
    float shift = clamp(abs(uVelocity) * 0.0065, 0.0, 0.009);
    float r = texture2D(uMap, clamp(vUv + vec2(0.0, shift), 0.0, 1.0)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, clamp(vUv - vec2(0.0, shift), 0.0, 1.0)).b;
    vec3 texRgb = vec3(r, g, b);

    // Gentle desaturation when filtered out, crisp full real website color when active/hovered
    float lum = dot(texRgb, vec3(0.299, 0.587, 0.114));
    vec3 col = mix(vec3(lum) * 0.96, texRgb, mix(0.28, 1.0, uActive));
    col -= vec3(vShade * 0.06);

    // Crisp hairline lens frame border
    float border = smoothstep(-0.022, -0.004, d) * (1.0 - smoothstep(-0.004, 0.012, d));
    vec3 borderCol = mix(vec3(0.08, 0.07, 0.06), vec3(0.788, 0.231, 0.169), uHover);
    col = mix(col, borderCol, border * mix(0.32, 0.9, uHover));

    gl_FragColor = vec4(col, mask * uOpacity);
  }
`

export default function PortfolioCanvas({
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
  useEffect(() => {
    const prev = zeroGRef.current
    zeroGRef.current = zeroGravity
    if (prev !== zeroGravity) {
      audioEngine.gravityShift(zeroGravity)
    }
  }, [zeroGravity])
  useEffect(() => { onSelectRef.current = onSelectProject }, [onSelectProject])
  useEffect(() => { onHoverRef.current = onHoverProject }, [onHoverProject])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let W = mount.clientWidth || window.innerWidth
    let H = mount.clientHeight || window.innerHeight

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer.setSize(W, H)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.02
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
        uTime: { value: 0 },
        uDark: { value: 0 },
        uScroll: { value: 0 },
        uVelocity: { value: 0 },
        uAspect: { value: new THREE.Vector2(W / Math.max(1, H), 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    })
    bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gridMat))

    const scene = new THREE.Scene()
    const isNarrow = W < 768
    const camera = new THREE.PerspectiveCamera(isNarrow ? 56 : 46, W / Math.max(1, H), 0.1, 80)
    camera.position.set(0, 0.25, isNarrow ? 10.6 : 8.4)

    // Studio three-point lighting for the procedural Edge Inference Core
    const amb = new THREE.AmbientLight(0xf6f2ea, 0.78)
    scene.add(amb)
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55)
    keyLight.position.set(6, 7, 8)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xd9d4ca, 0.75)
    fillLight.position.set(-7, -2, 4)
    scene.add(fillLight)
    const rimLight = new THREE.PointLight(0xc93b2b, 2.2, 14)
    rimLight.position.set(0, 0.8, 1.5)
    scene.add(rimLight)

    // ── Centerpiece: Procedural Precision Edge Inference Core ──
    const coreGroup = new THREE.Group()
    scene.add(coreGroup)

    const ringOuterGeo = new THREE.TorusGeometry(1.72, 0.032, 24, 128)
    const ringOuterMat = new THREE.MeshStandardMaterial({
      color: 0x1d1a17,
      roughness: 0.36,
      metalness: 0.72,
    })
    const ringOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat)
    coreGroup.add(ringOuter)

    const ringMidGeo = new THREE.TorusGeometry(1.32, 0.024, 24, 128)
    const ringMidMat = new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      roughness: 0.32,
      metalness: 0.28,
    })
    const ringMid = new THREE.Mesh(ringMidGeo, ringMidMat)
    ringMid.rotation.x = Math.PI * 0.36
    coreGroup.add(ringMid)

    const ringInnerGeo = new THREE.TorusGeometry(0.94, 0.018, 20, 96)
    const ringInnerMat = new THREE.MeshStandardMaterial({
      color: 0x2d2925,
      roughness: 0.28,
      metalness: 0.82,
    })
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat)
    ringInner.rotation.y = Math.PI * 0.42
    coreGroup.add(ringInner)

    // Fine vermilion datum markers on outer gyroscope ring
    const tickGeo = new THREE.BoxGeometry(0.035, 0.14, 0.05)
    const tickMat = new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.4, metalness: 0.2 })
    for (let i = 0; i < 4; i++) {
      const tick = new THREE.Mesh(tickGeo, tickMat)
      const a = (i / 4) * Math.PI * 2
      tick.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0)
      tick.rotation.z = a + Math.PI * 0.5
      ringOuter.add(tick)
    }

    // Crisp translucent glass icosahedral core + vermilion signal filament (single-pass, fast on mobile & software GL)
    const glassGeo = new THREE.IcosahedronGeometry(0.62, 1)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.09,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
    const glassCore = new THREE.Mesh(glassGeo, glassMat)
    coreGroup.add(glassCore)

    const wireGeo = new THREE.IcosahedronGeometry(0.61, 1)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1a1714,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    })
    coreGroup.add(new THREE.Mesh(wireGeo, wireMat))

    const filamentGeo = new THREE.TorusKnotGeometry(0.24, 0.022, 80, 12, 2, 3)
    const filamentMat = new THREE.MeshStandardMaterial({
      color: 0xc93b2b,
      emissive: 0xc93b2b,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
    const filament = new THREE.Mesh(filamentGeo, filamentMat)
    coreGroup.add(filament)

    // ── 8 Curved 3D Telemetry Project Plates ─────────────────
    const cardsGroup = new THREE.Group()
    scene.add(cardsGroup)

    const textureLoader = new THREE.TextureLoader()
    const cardW = isNarrow ? 1.95 : 2.15
    const cardH = cardW * (10 / 16)
    const cardGeo = new THREE.PlaneGeometry(cardW, cardH, 28, 16)

    const cardItems = projects.map((proj, i) => {
      const tex = textureLoader.load(proj.image)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex },
          uBend: { value: 0.22 },
          uHover: { value: 0 },
          uActive: { value: 1 },
          uOpacity: { value: 1 },
          uVelocity: { value: 0 },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
        },
      })

      const mesh = new THREE.Mesh(cardGeo, mat)
      mesh.userData = { index: i, project: proj }

      const total = projects.length
      const angle = (i / total) * Math.PI * 2 + 0.15
      const radius = isNarrow ? 2.65 : 3.45
      const baseY = Math.sin((i / total) * Math.PI * 2) * (isNarrow ? 1.15 : 1.05) + (isNarrow ? 0.55 : 0.42)

      const item = {
        mesh,
        mat,
        tex,
        project: proj,
        index: i,
        baseAngle: angle,
        radius,
        baseY,
        pos: new THREE.Vector3(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius * 0.72),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.012,
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.008
        ),
        rotZ: (Math.random() - 0.5) * 0.08,
        driftPhase: Math.random() * Math.PI * 2,
        hoverAmt: 0,
        activeAmt: 1,
      }
      mesh.position.copy(item.pos)
      cardsGroup.add(mesh)
      return item
    })

    // Raycasting
    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2(-5, -5)
    const mouseSmooth = new THREE.Vector2(0, 0)
    const mouseVel = new THREE.Vector2(0, 0)
    let hoveredIdx = -1
    let lastMouseX = 0
    let lastMouseY = 0
    let pointerMoved = false
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function onPointerMove(e) {
      const rect = mount.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
      const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
      if (pointerMoved) {
        mouseVel.x = (nx - lastMouseX) * 0.8
        mouseVel.y = (ny - lastMouseY) * 0.8
      }
      lastMouseX = nx
      lastMouseY = ny
      pointerMoved = true
      pointerNdc.set(nx, ny)
    }

    function onPointerLeave() {
      pointerNdc.set(-5, -5)
      if (hoveredIdx !== -1) {
        hoveredIdx = -1
        onHoverRef.current?.(null)
        renderer.domElement.style.cursor = 'auto'
      }
    }

    function onClick() {
      const s = scrollProgressRef?.current ?? 0
      if (s > 0.52) return
      if (hoveredIdx >= 0 && cardItems[hoveredIdx]) {
        audioEngine.pluck(hoveredIdx + 2, 0.22, pointerNdc.x * 0.4)
        onSelectRef.current?.(cardItems[hoveredIdx].project)
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('click', onClick)

    function onResize() {
      W = mount.clientWidth || window.innerWidth
      H = mount.clientHeight || window.innerHeight
      const narrow = W < 768
      camera.fov = narrow ? 56 : 46
      camera.aspect = W / Math.max(1, H)
      camera.updateProjectionMatrix()
      renderer.setSize(W, H)
      gridMat.uniforms.uAspect.value.set(W / Math.max(1, H), 1)
    }
    window.addEventListener('resize', onResize)

    const timer = new THREE.Timer()
    timer.update(performance.now())
    let rafId = 0
    const tempTarget = new THREE.Vector3()
    const tempLook = new THREE.Vector3(0, 0, 0)

    renderer.autoClear = false

    const tick = (ts) => {
      rafId = requestAnimationFrame(tick)
      timer.update(ts)
      const dt = Math.min(timer.getDelta(), 0.05)
      const t = reducedMotion ? 0 : timer.getElapsed()
      // Force safe bg pass with opaque depth clear

      const scrollP = scrollProgressRef?.current ?? 0 // 0..1 across whole site
      // Chapter mapping:
      // 0.00 -> 0.44: Orbital Works Stage (full helix & core)
      // 0.44 -> 0.74: Transition into About portrait (core flattens as architectural datum rings, cards glide outward/fade)
      // 0.74 -> 1.00: Archival Ink Manifesto (grid darkens smoothly)
      const worksExit = THREE.MathUtils.smoothstep(scrollP, 0.34, 0.56)
      const inkBlend = THREE.MathUtils.smoothstep(scrollP, 0.68, 0.86)

      mouseSmooth.x += (pointerNdc.x * 0.5 - mouseSmooth.x) * 0.05
      mouseSmooth.y += (pointerNdc.y * 0.5 - mouseSmooth.y) * 0.05
      mouseVel.multiplyScalar(0.92)

      // Update curved grid background + Scrollite velocity shader
      const rawVel = scrollVelocityRef?.current ?? 0
      gridMat.uniforms.uTime.value = t
      gridMat.uniforms.uScroll.value = scrollP
      gridMat.uniforms.uVelocity.value = rawVel
      gridMat.uniforms.uDark.value = inkBlend
      gridMat.uniforms.uMouse.value.copy(mouseSmooth)

      // Orbital camera sweeps gently with scroll + subtle pointer parallax
      const orbitAngle = scrollP * Math.PI * 1.45 + (reducedMotion ? 0 : t * 0.045)
      const camBaseZ = (W < 768 ? 10.6 : 8.4) + worksExit * 2.8
      camera.position.x = mouseSmooth.x * 0.65 + Math.sin(scrollP * Math.PI * 1.2) * 0.8
      camera.position.y = 0.25 + mouseSmooth.y * 0.45 - scrollP * 0.7
      camera.position.z = camBaseZ
      camera.lookAt(0, -worksExit * 0.15, 0)

      // Centerpiece Edge Inference Core (fades away cleanly before Chapter 2 so About prose stays unobstructed)
      const breath = 0.5 + 0.5 * Math.sin(t * ((Math.PI * 2) / 8.0))
      const coreFade = 1.0 - THREE.MathUtils.smoothstep(scrollP, 0.30, 0.46)
      coreGroup.visible = coreFade > 0.015
      const coreScale = THREE.MathUtils.lerp(0.92, 1.18, worksExit) * THREE.MathUtils.lerp(0.45, 1.0, coreFade)
      coreGroup.scale.setScalar(coreScale)
      const currNarrow = W < 768
      coreGroup.position.y = (currNarrow ? 0.35 : 0.24) + Math.sin(t * 0.45) * 0.08 * coreFade

      ringOuter.rotation.z = t * 0.09 + scrollP * 1.8
      ringOuter.rotation.x = THREE.MathUtils.lerp(Math.sin(t * 0.14) * 0.28 + 0.22, Math.PI * 0.44, worksExit)
      ringMid.rotation.y = -t * 0.13 + scrollP * 2.4
      ringMid.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.36, Math.PI * 0.48, worksExit)
      ringInner.rotation.z = -t * 0.18
      ringInner.rotation.y = Math.PI * 0.42 + t * 0.22

      glassCore.rotation.y = t * 0.16
      glassCore.rotation.x = t * 0.11
      filament.rotation.y = -t * 0.28
      filament.rotation.z = t * 0.19
      filamentMat.emissiveIntensity = (0.32 + breath * 0.38) * coreFade
      ringOuterMat.transparent = true
      ringOuterMat.opacity = coreFade
      ringMidMat.transparent = true
      ringMidMat.opacity = coreFade
      ringInnerMat.transparent = true
      ringInnerMat.opacity = coreFade
      tickMat.transparent = true
      tickMat.opacity = coreFade
      filamentMat.transparent = true
      filamentMat.opacity = coreFade
      wireMat.opacity = 0.14 * coreFade
      glassMat.opacity = 0.30 * coreFade

      // Raycast only during Works chapter when pointer is inside viewport
      const inWorksChapter = scrollP < 0.48
      if (inWorksChapter && pointerMoved) {
        raycaster.setFromCamera(pointerNdc, camera)
        const hits = raycaster.intersectObjects(cardItems.map((c) => c.mesh), false)
        const nextHover = hits.length > 0 ? hits[0].object.userData.index : -1
        if (nextHover !== hoveredIdx) {
          hoveredIdx = nextHover
          if (hoveredIdx >= 0) {
            renderer.domElement.style.cursor = 'pointer'
            onHoverRef.current?.(cardItems[hoveredIdx].project)
            audioEngine.pluck(hoveredIdx, 0.12, pointerNdc.x * 0.35)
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

      // Shift orbital centerpiece slightly right & up on desktop so lower-left title stays wide open
      cardsGroup.position.x = W < 768 ? 0 : 0.72
      coreGroup.position.x = W < 768 ? 0 : 0.72

      const activeCat = categoryRef.current
      const isZeroG = zeroGRef.current

      cardItems.forEach((item) => {
        const matches = activeCat === 'ALL' || item.project.category === activeCat
        const isHov = item.index === hoveredIdx
        item.hoverAmt += ((isHov ? 1 : 0) - item.hoverAmt) * 0.12
        item.activeAmt += ((matches ? 1 : 0) - item.activeAmt) * 0.09

        if (isZeroG && !reducedMotion) {
          // Damped free-floating drift responding to pointer velocity
          item.vel.x += mouseVel.x * 0.015 + Math.sin(t * 0.7 + item.driftPhase) * 0.00045
          item.vel.y += mouseVel.y * 0.015 + Math.cos(t * 0.55 + item.driftPhase) * 0.0004
          item.vel.multiplyScalar(0.985)
          item.pos.add(item.vel)
          // Soft elastic containment bounds so cards never fly offscreen permanently
          const maxX = W < 768 ? 3.8 : 5.4
          const maxY = 2.9
          if (item.pos.x > maxX || item.pos.x < -maxX) item.vel.x *= -0.78
          if (item.pos.y > maxY || item.pos.y < -maxY) item.vel.y *= -0.78
          if (item.pos.z > 2.6 || item.pos.z < -3.6) item.vel.z *= -0.78
          item.mesh.position.lerp(item.pos, 0.2)
          item.mesh.rotation.z += Math.sin(t * 0.35 + item.driftPhase) * 0.0012
          item.mesh.lookAt(camera.position)
        } else {
          // Ascending helical orbit around Edge Inference Core
          const theta = item.baseAngle + orbitAngle
          const rBoost = matches ? 1.0 : 1.18
          const hoverPush = item.hoverAmt * 0.55
          const expandOut = worksExit * 2.6
          const r = item.radius * rBoost + expandOut - hoverPush
          tempTarget.set(
            Math.cos(theta) * r,
            item.baseY + Math.sin(t * 0.55 + item.driftPhase) * 0.1 + worksExit * (item.index % 2 === 0 ? 1.4 : -1.2),
            Math.sin(theta) * (r * 0.68)
          )
          item.pos.lerp(tempTarget, 0.075)
          item.mesh.position.copy(item.pos)
          tempLook.set(camera.position.x * 0.22, item.mesh.position.y * 0.25, camera.position.z)
          item.mesh.lookAt(tempLook)
          item.mesh.rotation.z = THREE.MathUtils.lerp(item.rotZ, 0, item.hoverAmt)
        }

        const scaleBase = matches ? 1.0 : 0.84
        const s = scaleBase * (1.0 + item.hoverAmt * 0.11)
        item.mesh.scale.setScalar(s)

        const baseOpacity = matches ? 1.0 : 0.22
        item.mat.uniforms.uOpacity.value = baseOpacity * (1.0 - worksExit)
        item.mat.uniforms.uHover.value = item.hoverAmt
        item.mat.uniforms.uActive.value = item.activeAmt
        item.mat.uniforms.uVelocity.value = rawVel
        item.mesh.visible = worksExit < 0.985
      })

      // Draw curved architectural grid quad directly in clip space without clearing color until after
      renderer.clear(true, true, true)
      renderer.render(bgScene, bgCam)
      renderer.clearDepth()
      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('click', onClick)
      window.removeEventListener('resize', onResize)
      gridMat.dispose()
      cardGeo.dispose()
      ringOuterGeo.dispose(); ringOuterMat.dispose()
      ringMidGeo.dispose(); ringMidMat.dispose()
      ringInnerGeo.dispose(); ringInnerMat.dispose()
      tickGeo.dispose(); tickMat.dispose()
      glassGeo.dispose(); glassMat.dispose()
      wireGeo.dispose(); wireMat.dispose()
      filamentGeo.dispose(); filamentMat.dispose()
      cardItems.forEach((c) => {
        c.tex.dispose()
        c.mat.dispose()
      })
      timer.dispose()
      renderer.dispose()
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
    }
  }, [projects, scrollProgressRef, scrollVelocityRef])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
      }}
    />
  )
}
