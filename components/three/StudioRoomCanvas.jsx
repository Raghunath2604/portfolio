'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { ambientAudio } from '@/lib/ambientAudio'
import { createMiniGuideRig, updateMiniGuideRig } from '@/components/three/MiniGuideRig'

const GRID_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`

// Barrel-warped perspective grid supporting STUDIO (white), NOIR (crimson), and STARS (gold cosmic starfield)
const GRID_FRAG = `
  precision highp float;
  uniform float uTime;
  uniform float uScroll;
  uniform float uVelocity;
  uniform float uDark;
  uniform float uStars;
  uniform float uBass;
  uniform float uBeat;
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
    float dist = length(p);

    float barrel = 0.22 + uBass * 0.055;
    vec2 warped = p * (1.0 + r2 * barrel);
    warped += uMouse * 0.05;
    warped.y += uScroll * 0.55;
    warped.x += sin(warped.y * 2.2 + uScroll * 7.0) * clamp(uVelocity, -1.0, 1.0) * 0.048;

    float wavePhase = fract(uTime * 0.42) * 2.4;
    float wave = exp(-pow((dist - wavePhase) * 3.8, 2.0)) * (0.14 + uBeat * 0.72);
    warped *= 1.0 - wave * 0.024;

    // 3 cohesive studio palettes
    vec3 lBg = mix(vec3(1.0, 1.0, 1.0), vec3(0.945, 0.945, 0.956), clamp(r2 * 0.56, 0.0, 1.0));
    vec3 dBg = mix(vec3(0.068, 0.066, 0.084), vec3(0.014, 0.014, 0.020), clamp(r2 * 0.72, 0.0, 1.0));
    vec3 sBg = mix(vec3(0.055, 0.048, 0.088), vec3(0.012, 0.011, 0.022), clamp(r2 * 0.74, 0.0, 1.0));

    vec3 bg = mix(lBg, dBg, uDark);
    bg = mix(bg, sBg, uStars);

    // Subtle atmospheric radial aura behind central character
    float aura = exp(-dist * dist * 1.15);
    vec3 crimson = vec3(0.882, 0.114, 0.282);
    vec3 gold = vec3(0.961, 0.620, 0.043);
    vec3 auraCol = mix(crimson, mix(crimson, gold, 0.55), uStars);
    bg += auraCol * aura * (max(uDark, uStars) * (0.12 + uBass * 0.16) + (1.0 - max(uDark, uStars)) * uBeat * 0.03);

    float lines = gridLine(warped, 0.56, 0.0052 + uBeat * 0.0014);
    float fineLines = gridLine(warped + 0.28, 0.28, 0.0022);
    float fade = smoothstep(2.05, 0.2, length(uv));

    vec3 lGrid = vec3(0.08, 0.08, 0.10);
    vec3 dGrid = mix(vec3(0.92, 0.92, 0.96), crimson, clamp(wave * 0.75 + aura * 0.45, 0.0, 1.0));
    vec3 sGrid = mix(vec3(0.94, 0.89, 0.78), gold, clamp(wave * 0.85 + aura * 0.55, 0.0, 1.0));

    vec3 gCol = mix(lGrid, dGrid, uDark);
    gCol = mix(gCol, sGrid, uStars);

    float darkPresence = max(uDark, uStars);
    float gAlpha = mix(0.082, 0.145, darkPresence);
    bg = mix(bg, gCol, lines * gAlpha * fade);
    bg = mix(bg, gCol, fineLines * gAlpha * 0.26 * fade);

    bg += auraCol * wave * mix(0.035, 0.085, darkPresence) * fade;

    gl_FragColor = vec4(bg, 1.0);
  }
`

// Volumetric 2.5D curved cutout mesh + smooth edge rim light + clay dissolve
const AVATAR_VERT = `
  uniform float uBass;
  uniform float uMouseX;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = (uv - 0.5) * 2.0;
    float r2 = dot(centered, centered);
    // Gentle 3D torso/head relief + subtle chest breath so dragging gives true 3D depth
    float volume = max(0.0, 1.0 - r2 * 0.65);
    pos.z += volume * (0.34 + uBass * 0.08);
    pos.x += volume * uMouseX * 0.06;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const AVATAR_FRAG = `
  precision highp float;
  uniform sampler2D uClone;
  uniform sampler2D uClay;
  uniform float uClayBlend;
  uniform float uDark;
  uniform float uStars;
  uniform float uBass;
  uniform float uBeat;
  uniform float uOpacity;
  uniform vec2 uMouse;
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.01) discard;
    vec4 c0 = texture2D(uClone, vUv);
    vec4 c1 = texture2D(uClay, vUv);

    float bandPos = 1.0 - uClayBlend;
    float edgeMask = smoothstep(bandPos - 0.12, bandPos + 0.12, vUv.y);
    float morph = clamp(mix(uClayBlend, edgeMask, sin(uClayBlend * 3.14159265) * 0.85), 0.0, 1.0);

    vec4 col = mix(c0, c1, morph);
    if (col.a < 0.04) discard;

    float darkMode = max(uDark, uStars);
    vec3 lit = mix(col.rgb, col.rgb * 0.92 + mix(vec3(0.018, 0.012, 0.024), vec3(0.024, 0.018, 0.012), uStars), darkMode * 0.72);

    vec2 stepUv = vec2(0.007, 0.0044);
    float aR = mix(texture2D(uClone, vUv + vec2(stepUv.x, 0.0)).a, texture2D(uClay, vUv + vec2(stepUv.x, 0.0)).a, morph);
    float aU = mix(texture2D(uClone, vUv + vec2(0.0, stepUv.y)).a, texture2D(uClay, vUv + vec2(0.0, stepUv.y)).a, morph);
    float aL = mix(texture2D(uClone, vUv - vec2(stepUv.x, 0.0)).a, texture2D(uClay, vUv - vec2(stepUv.x, 0.0)).a, morph);
    float rawRim = clamp((1.0 - min(min(aL, aR), aU)), 0.0, 1.0) * smoothstep(0.35, 0.95, col.a);
    float rim = pow(rawRim, 1.6);

    float edgeMaskA = smoothstep(0.08, 0.88, col.a);
    lit *= mix(1.0, mix(0.72, 1.0, edgeMaskA), darkMode);

    float sideBoost = clamp(0.45 + (vUv.x - 0.5) * uMouse.x * 1.6 + vUv.y * 0.25, 0.12, 1.0);
    vec3 rimCol = mix(vec3(0.882, 0.114, 0.282), vec3(0.961, 0.620, 0.043), uStars * (0.45 + 0.35 * sin(vUv.y * 3.14159)));
    lit += rimCol * rim * sideBoost * (darkMode * (0.34 + uBass * 0.38) + (1.0 - darkMode) * (0.04 + uBeat * 0.18));

    float scan = exp(-pow((vUv.y - bandPos) * 28.0, 2.0)) * sin(uClayBlend * 3.14159265);
    lit += mix(vec3(0.95, 0.18, 0.36), vec3(0.98, 0.72, 0.14), uStars) * scan * 0.72 * col.a;

    gl_FragColor = vec4(lit, smoothstep(0.08, 0.65, col.a) * uOpacity);
  }
`

const CARD_VERT = `
  uniform float uBend;
  uniform float uHover;
  uniform float uVelocity;
  uniform float uBass;
  varying vec2 vUv;
  varying float vEdge;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = pos.x / 1.25;
    float bendAmt = uBend * (1.0 - uHover * 0.88);
    pos.z -= nx * nx * bendAmt;
    float v = clamp(uVelocity, -1.4, 1.4);
    pos.z += sin(uv.y * 3.14159265) * v * 0.18;
    pos.z += uHover * 0.28 + uBass * 0.06;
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
  uniform float uStars;
  uniform float uTime;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vEdge;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = roundedBoxSDF(p, uSize * 0.5 - 0.01, 0.06);
    float mask = 1.0 - smoothstep(-0.008, 0.012, d);
    if (mask <= 0.01) discard;

    float shift = clamp(abs(uVelocity) * 0.0052, 0.0, 0.007);
    float r = texture2D(uMap, clamp(vUv + vec2(0.0, shift), 0.0, 1.0)).r;
    float g = texture2D(uMap, vUv).g;
    float b = texture2D(uMap, clamp(vUv - vec2(0.0, shift), 0.0, 1.0)).b;
    vec3 col = vec3(r, g, b);

    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(lum) * 0.94, col, mix(0.22, 1.0, uActive));
    col -= vec3(vEdge * 0.04);

    float diag = (vUv.x * 0.72 + vUv.y * 0.48) - fract(uTime * 0.45) * 1.8 + 0.4;
    float sheen = exp(-pow(diag * 7.0, 2.0)) * uHover * 0.22;
    col += vec3(sheen);

    float darkMode = max(uDark, uStars);
    float border = smoothstep(-0.024, -0.004, d) * (1.0 - smoothstep(-0.004, 0.012, d));
    vec3 idleBorder = mix(vec3(0.10, 0.10, 0.12), mix(vec3(0.95, 0.95, 1.0), vec3(0.96, 0.72, 0.24), uStars), darkMode);
    vec3 hoverBorder = mix(vec3(0.882, 0.114, 0.282), vec3(0.961, 0.620, 0.043), uStars);
    vec3 borderCol = mix(idleBorder, hoverBorder, uHover);
    col = mix(col, borderCol, border * mix(mix(0.22, 0.36, darkMode), 0.95, uHover));

    gl_FragColor = vec4(col, mask * uOpacity);
  }
`

function makeWordmarkTexture(word) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 300
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 218px "Space Grotesk", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(word, c.width / 2, c.height / 2 + 8)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeDotTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.5)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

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
  const darkTargetRef = useRef(themeMode === 'noir' ? 1 : 0)
  const starsTargetRef = useRef(themeMode === 'stars' ? 1 : 0)
  const onSelectRef = useRef(onSelectProject)
  const onHoverRef = useRef(onHoverProject)

  useEffect(() => { categoryRef.current = activeCategory }, [activeCategory])
  useEffect(() => { zeroGRef.current = zeroGravity }, [zeroGravity])
  useEffect(() => {
    darkTargetRef.current = themeMode === 'noir' ? 1 : 0
    starsTargetRef.current = themeMode === 'stars' ? 1 : 0
  }, [themeMode])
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

    // 1. Barrel-warped perspective room grid
    const bgScene = new THREE.Scene()
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_VERT,
      fragmentShader: GRID_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uVelocity: { value: 0 },
        uDark: { value: darkTargetRef.current },
        uStars: { value: starsTargetRef.current },
        uBass: { value: 0 },
        uBeat: { value: 0 },
        uAspect: { value: new THREE.Vector2(W / Math.max(1, H), 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    })
    bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gridMat))

    // 2. Main 3D spatial room + studio lighting rig for 3D Mini-Guide character
    const scene = new THREE.Scene()
    const isNarrow = W < 768
    const camera = new THREE.PerspectiveCamera(isNarrow ? 54 : 44, W / Math.max(1, H), 0.1, 60)
    camera.position.set(0, 0.05, isNarrow ? 10.2 : 8.5)

    const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x1e1b2e, 1.35)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9)
    keyLight.position.set(3.5, 5.5, 6)
    const rimLight = new THREE.PointLight(0xf59e0b, 4.2, 16)
    rimLight.position.set(-3.2, 2.2, 2.6)
    scene.add(hemiLight, keyLight, rimLight)

    // Giant watermark words
    const wordWorksTex = makeWordmarkTexture('RAGHU')
    const wordAboutTex = makeWordmarkTexture('MLOPS')
    const wordGeo = new THREE.PlaneGeometry(isNarrow ? 7.6 : 12.2, isNarrow ? 2.2 : 3.6)
    const wordWorksMat = new THREE.MeshBasicMaterial({
      map: wordWorksTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.055,
      color: 0xf8f8fb,
    })
    const wordAboutMat = new THREE.MeshBasicMaterial({
      map: wordAboutTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.0,
      color: 0xf8f8fb,
    })
    const wordWorksMesh = new THREE.Mesh(wordGeo, wordWorksMat)
    wordWorksMesh.position.set(0, 0.12, -3.8)
    const wordAboutMesh = new THREE.Mesh(wordGeo, wordAboutMat)
    wordAboutMesh.position.set(0, 0.12, -3.75)
    scene.add(wordWorksMesh, wordAboutMesh)

    // Dual orbital halo rings framing behind silhouette
    const haloGroup = new THREE.Group()
    haloGroup.position.set(0, -0.02, -0.65)
    scene.add(haloGroup)

    const haloOuterGeo = new THREE.TorusGeometry(isNarrow ? 2.15 : 2.68, 0.012, 16, 128)
    const haloOuterMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28 })
    const haloOuter = new THREE.Mesh(haloOuterGeo, haloOuterMat)
    haloOuter.rotation.set(1.36, 0.28, 0.14)
    haloOuter.position.z = -0.35

    const haloInnerGeo = new THREE.TorusGeometry(isNarrow ? 1.82 : 2.28, 0.016, 16, 96, Math.PI * 1.48)
    const haloInnerMat = new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.72 })
    const haloInner = new THREE.Mesh(haloInnerGeo, haloInnerMat)
    haloInner.rotation.set(1.44, -0.34, -0.18)
    haloInner.position.set(0, -0.22, -0.15)

    const haloVerticalGeo = new THREE.TorusGeometry(isNarrow ? 2.38 : 3.05, 0.009, 12, 128, Math.PI * 1.15)
    const haloVerticalMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.34 })
    const haloVertical = new THREE.Mesh(haloVerticalGeo, haloVerticalMat)
    haloVertical.rotation.set(0.08, 0.06, 0.92)
    haloVertical.position.set(0, 0.05, -1.35)

    haloGroup.add(haloOuter, haloInner, haloVertical)

    // Gold geometric constellation octagon behind hero in STARS mode
    const constGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(isNarrow ? 2.8 : 3.9, 1))
    const constMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.14 })
    const constWire = new THREE.LineSegments(constGeo, constMat)
    constWire.position.set(0, 0.08, -2.9)
    scene.add(constWire)

    // 280 multi-depth 3D stars / bokeh particles
    const starCount = 280
    const starPositions = new Float32Array(starCount * 3)
    const starColors = new Float32Array(starCount * 3)
    const palette = [new THREE.Color(0xffffff), new THREE.Color(0xfbbf24), new THREE.Color(0xfda4af)]
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 16
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 9.5
      starPositions[i * 3 + 2] = -6.0 + Math.random() * 8.5
      const c = palette[i % 11 === 0 ? 2 : i % 3 === 0 ? 1 : 0]
      starColors[i * 3] = c.r
      starColors[i * 3 + 1] = c.g
      starColors[i * 3 + 2] = c.b
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3))
    const dotTex = makeDotTexture()
    const starMat = new THREE.PointsMaterial({
      map: dotTex,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      vertexColors: true,
    })
    const starPoints = new THREE.Points(starGeo, starMat)
    scene.add(starPoints)

    // ── CENTERPIECE: Volumetric 2.5D Likeness Avatar (+ White-Clay ABOUT Twin) ──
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
        uStars: { value: starsTargetRef.current },
        uBass: { value: 0 },
        uBeat: { value: 0 },
        uMouseX: { value: 0 },
        uOpacity: { value: 1 },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    })
    const avatarMesh = new THREE.Mesh(avatarGeo, avatarMat)
    avatarMesh.position.set(0, -0.05, 0)
    avatarGroup.add(avatarMesh)

    const fitAspect = (tex) => {
      if (!tex || !tex.image || !tex.image.height) return
      const aspect = tex.image.width / tex.image.height
      const narrow = (mount.clientWidth || window.innerWidth) < 768
      const targetH = narrow ? 3.95 : 4.98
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

    // ── ARTICULATED 3D MINI-RAGHUNATH GUIDE CHARACTER ──
    const miniGuide = createMiniGuideRig()
    miniGuide.root.visible = false
    scene.add(miniGuide.root)

    // Floor grounding shadow & bass ripple ring
    const shCanvas = document.createElement('canvas')
    shCanvas.width = 256
    shCanvas.height = 64
    const sctx = shCanvas.getContext('2d')
    const grad = sctx.createRadialGradient(128, 32, 4, 128, 32, 120)
    grad.addColorStop(0, 'rgba(15, 15, 18, 0.2)')
    grad.addColorStop(0.55, 'rgba(15, 15, 18, 0.06)')
    grad.addColorStop(1, 'rgba(15, 15, 18, 0)')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 256, 64)
    const shadowTex = new THREE.CanvasTexture(shCanvas)
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.56), shadowMat)
    shadowMesh.position.set(0, -2.54, -0.3)
    scene.add(shadowMesh)

    const pulseGeo = new THREE.RingGeometry(0.95, 1.0, 64)
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat)
    pulseRing.rotation.x = Math.PI / 2 - 0.14
    pulseRing.position.set(0, -2.5, -0.25)
    scene.add(pulseRing)

    // ── WIDE ORBITAL RING: 5 Real Live Website Screenshots ──
    const cardsGroup = new THREE.Group()
    scene.add(cardsGroup)

    const cardW = isNarrow ? 1.85 : 2.38
    const cardH = cardW * (900 / 1440)
    const cardGeo = new THREE.PlaneGeometry(cardW, cardH, 24, 14)

    const presetSlots = [
      { angle: -0.22, y: 1.05 },
      { angle: 0.42, y: -1.15 },
      { angle: 3.35, y: 0.95 },
      { angle: 2.68, y: -1.15 },
      { angle: 1.57, y: 1.92 },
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
          uStars: { value: starsTargetRef.current },
          uBass: { value: 0 },
          uTime: { value: 0 },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
        },
      })

      const mesh = new THREE.Mesh(cardGeo, mat)
      mesh.userData = { index: i, project: proj }
      const slot = presetSlots[i] ?? { angle: (i / projects.length) * Math.PI * 2, y: 0 }
      const rx = isNarrow ? 2.55 : 4.28
      const rz = isNarrow ? 1.75 : 2.38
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
        phase: i * 1.3 + 0.4,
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
    let starsSmooth = starsTargetRef.current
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

      if (dragging && (scrollProgressRef?.current ?? 0) < 0.28) {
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
      if ((scrollProgressRef?.current ?? 0) > 0.28) return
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

      const lvl = ambientAudio.getLevels()
      const bass = reduced ? 0 : lvl.bass
      const mid = reduced ? 0 : lvl.mid
      const beat = reduced ? 0 : lvl.beat

      darkSmooth += (darkTargetRef.current - darkSmooth) * 0.16
      starsSmooth += (starsTargetRef.current - starsSmooth) * 0.16
      const darkPresence = Math.max(darkSmooth, starsSmooth)

      // Drive phases directly from actual viewport section weights (works accurately on any screen height!)
      const weights = sectionWeightsRef?.current
      const worksFade = weights ? Math.min(1, weights.works * 1.25) : 1.0 - THREE.MathUtils.smoothstep(scrollP, 0.18, 0.30)
      const worksHeroVis = weights ? weights.works : 1.0 - THREE.MathUtils.smoothstep(scrollP, 0.20, 0.31)
      const aboutClayVis = weights ? weights.about : THREE.MathUtils.smoothstep(scrollP, 0.49, 0.60) * (1.0 - THREE.MathUtils.smoothstep(scrollP, 0.74, 0.86))
      const avatarVis = Math.min(1, Math.max(worksHeroVis, aboutClayVis))
      const clayBlend = weights
        ? Math.min(1, weights.about / Math.max(0.01, weights.works + weights.about))
        : THREE.MathUtils.smoothstep(scrollP, 0.42, 0.54)

      if (!dragging) {
        dragAngle += dragVel
        dragVel *= 0.92
      }

      const aimX = hasPointer ? pointer.x * 0.5 : 0
      const aimY = hasPointer ? pointer.y * 0.5 : 0
      mouseSmooth.x += (aimX - mouseSmooth.x) * 0.055
      mouseSmooth.y += (aimY - mouseSmooth.y) * 0.055
      mouseVel.multiplyScalar(0.92)

      gridMat.uniforms.uTime.value = t
      gridMat.uniforms.uScroll.value = scrollP
      gridMat.uniforms.uVelocity.value = vel
      gridMat.uniforms.uDark.value = darkSmooth
      gridMat.uniforms.uStars.value = starsSmooth
      gridMat.uniforms.uBass.value = bass
      gridMat.uniforms.uBeat.value = beat
      gridMat.uniforms.uMouse.value.copy(mouseSmooth)

      // Watermark parallax
      const wTint = darkPresence > 0.45 ? (starsSmooth > 0.5 ? 0xfbbf24 : 0xf8f8fb) : 0x111113
      wordWorksMat.color.setHex(wTint)
      wordAboutMat.color.setHex(wTint)
      wordWorksMat.opacity = worksHeroVis * (0.042 + darkPresence * 0.045 + beat * 0.025)
      wordAboutMat.opacity = aboutClayVis * (0.048 + darkPresence * 0.045 + beat * 0.025)
      wordWorksMesh.position.x = -mouseSmooth.x * 0.55 + Math.sin(t * 0.22) * 0.16
      wordAboutMesh.position.x = -mouseSmooth.x * 0.45

      // Halos & STARS gold constellation
      const narrowNow = W < 768
      haloGroup.visible = avatarVis > 0.02
      haloGroup.position.x = mouseSmooth.x * 0.14
      haloGroup.position.y = Math.sin(t * 0.9) * 0.06
      haloGroup.scale.setScalar((0.88 + avatarVis * 0.12) * (1.0 + bass * 0.1 + clayBlend * 0.06))
      haloOuter.rotation.z = t * 0.12 + scrollP * 1.4
      haloInner.rotation.z = -t * 0.24 - scrollP * 2.1
      haloVertical.rotation.z = 0.92 + t * 0.12 + dragAngle * 0.22
      haloOuterMat.color.setHex(starsSmooth > 0.5 ? 0xf59e0b : darkSmooth > 0.5 ? 0xffffff : 0x141418)
      haloOuterMat.opacity = (0.18 + darkPresence * 0.2 + mid * 0.25) * avatarVis
      haloInnerMat.opacity = (0.58 + darkPresence * 0.32 + beat * 0.32) * avatarVis
      haloVerticalMat.color.setHex(starsSmooth > 0.5 ? 0xfbbf24 : 0xe11d48)
      haloVerticalMat.opacity = (0.22 + darkPresence * 0.32 + mid * 0.22) * avatarVis

      constWire.visible = starsSmooth > 0.04
      constWire.rotation.y = t * 0.06 + scrollP * 1.2 + mouseSmooth.x * 0.15
      constWire.rotation.x = t * 0.03 + mouseSmooth.y * 0.1
      constMat.opacity = starsSmooth * (0.13 + beat * 0.12)

      // Starfield / depth dust
      starPoints.rotation.y = t * 0.025 + mouseSmooth.x * 0.12 + dragAngle * 0.08
      starPoints.position.y = Math.sin(t * 0.35) * 0.15
      starMat.size = starsSmooth > 0.5 ? 0.16 + beat * 0.05 : 0.12
      starMat.opacity = darkPresence > 0.4 ? (starsSmooth > 0.5 ? 0.85 : 0.52) : 0.22

      // Update rim light on 3D Mini-Guide to track active palette
      rimLight.color.setHex(starsSmooth > 0.5 ? 0xf59e0b : 0xe11d48)
      rimLight.intensity = 3.6 + bass * 2.5

      // Camera float + subtle beat punch
      camera.position.x = mouseSmooth.x * 0.55
      camera.position.y = 0.05 + mouseSmooth.y * 0.34
      camera.position.z = (narrowNow ? 10.2 : 8.5) + clayBlend * 0.45 - beat * 0.16
      camera.lookAt(0, 0, 0)

      // Volumetric 2.5D Likeness Avatar (WORKS hero + ABOUT clay stage) — pushed cleanly forward so orbiting cards never slice his face!
      const bob = reduced ? 0 : Math.sin(t * 1.15) * (zeroGRef.current ? 0.22 : 0.11) + beat * 0.12
      avatarMesh.visible = avatarVis > 0.015
      avatarGroup.position.z = narrowNow ? 1.15 : 0.78
      avatarGroup.position.y = bob + clayBlend * 0.06
      avatarGroup.position.x = mouseSmooth.x * 0.13
      avatarGroup.rotation.y = mouseSmooth.x * 0.2 + Math.sin(t * 0.5) * 0.045
      avatarGroup.rotation.z = -mouseSmooth.x * 0.04 + Math.cos(t * 0.7) * 0.015
      avatarGroup.rotation.x = mouseSmooth.y * 0.065
      avatarMat.uniforms.uClayBlend.value = clayBlend
      avatarMat.uniforms.uDark.value = darkSmooth
      avatarMat.uniforms.uStars.value = starsSmooth
      avatarMat.uniforms.uBass.value = bass
      avatarMat.uniforms.uBeat.value = beat
      avatarMat.uniforms.uMouseX.value = mouseSmooth.x
      avatarMat.uniforms.uMouse.value.copy(mouseSmooth)
      avatarMat.uniforms.uOpacity.value = avatarVis

      // Articulated 3D Mini-Guide character (SYSTEMS + CONTACT)
      updateMiniGuideRig(miniGuide, {
        t,
        scrollP,
        vel,
        mouseX: mouseSmooth.x,
        mouseY: mouseSmooth.y,
        bass,
        beat,
        starsWeight: starsSmooth,
        darkWeight: darkSmooth,
        reduced,
        isNarrow: narrowNow,
        weights,
      })

      // Ground shadow & crimson/gold floor pulse ring
      const figVisible = Math.max(avatarVis, miniGuide.root.visible ? 1 : 0)
      shadowMesh.scale.setScalar(1.0 - bob * 0.45)
      shadowMat.opacity = (1.0 - darkPresence * 0.55) * 0.85 * avatarVis
      const ringT = fract(t * 0.55)
      pulseRing.visible = worksHeroVis > 0.05 || figVisible > 0.05
      pulseRing.scale.set(0.8 + ringT * 1.9 + bass * 0.35, 0.8 + ringT * 1.9 + bass * 0.35, 1)
      pulseMat.color.setHex(starsSmooth > 0.5 ? 0xf59e0b : 0xe11d48)
      pulseMat.opacity = (1.0 - ringT) * (0.16 + beat * 0.45 + darkPresence * 0.14) * avatarVis

      // Raycast cards only in WORKS hero stage
      if (scrollP < 0.25 && hasPointer && !dragging) {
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
      const orbitRot = scrollP * Math.PI * 1.4 + dragAngle + (reduced ? 0 : t * 0.068)

      cardItems.forEach((item) => {
        const matches = activeCat === 'ALL' || item.project.category === activeCat
        const isHov = item.index === hoveredIdx
        item.hoverAmt += ((isHov ? 1 : 0) - item.hoverAmt) * 0.12
        item.activeAmt += ((matches ? 1 : 0) - item.activeAmt) * 0.09

        if (isZeroG && !reduced) {
          item.vel.x += mouseVel.x * 0.018 + Math.sin(t * 0.6 + item.phase) * 0.0006
          item.vel.y += mouseVel.y * 0.018 + Math.cos(t * 0.5 + item.phase) * 0.0005
          item.vel.multiplyScalar(0.985)
          item.pos.add(item.vel)
          const mx = narrowNow ? 3.2 : 5.2
          const my = 2.65
          if (item.pos.x > mx || item.pos.x < -mx) item.vel.x *= -0.78
          if (item.pos.y > my || item.pos.y < -my) item.vel.y *= -0.78
          if (item.pos.z > 2.2 || item.pos.z < -2.8) item.vel.z *= -0.78
          item.mesh.position.lerp(item.pos, 0.2)
          item.mesh.lookAt(camera.position)
        } else {
          const theta = item.baseAngle + orbitRot
          const spread = matches ? 1.0 : 1.16
          const pull = item.hoverAmt * 0.48
          const exitPush = (1.0 - worksFade) * 3.4
          tmpTarget.set(
            Math.cos(theta) * (item.rx * spread + exitPush - pull),
            item.baseY + Math.sin(t * 0.72 + item.phase) * 0.13 + beat * 0.05 + (1.0 - worksFade) * (item.index % 2 === 0 ? 1.6 : -1.4),
            Math.sin(theta) * (item.rz * spread - pull * 0.5)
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

        const s = (matches ? 1.0 : 0.85) * (1.0 + item.hoverAmt * 0.13 + beat * 0.025)
        item.mesh.scale.setScalar(s)
        item.mat.uniforms.uOpacity.value = (matches ? 1.0 : 0.2) * worksFade
        item.mat.uniforms.uHover.value = item.hoverAmt
        item.mat.uniforms.uActive.value = item.activeAmt
        item.mat.uniforms.uVelocity.value = vel
        item.mat.uniforms.uDark.value = darkSmooth
        item.mat.uniforms.uStars.value = starsSmooth
        item.mat.uniforms.uBass.value = bass
        item.mat.uniforms.uTime.value = t
        item.mesh.visible = worksFade > 0.015
      })

      renderer.clear(true, true, true)
      renderer.render(bgScene, bgCam)
      renderer.clearDepth()
      renderer.render(scene, camera)
    }

    function fract(x) {
      return x - Math.floor(x)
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
      wordGeo.dispose(); wordWorksTex.dispose(); wordAboutTex.dispose(); wordWorksMat.dispose(); wordAboutMat.dispose()
      haloOuterGeo.dispose(); haloOuterMat.dispose(); haloInnerGeo.dispose(); haloInnerMat.dispose(); haloVerticalGeo.dispose(); haloVerticalMat.dispose()
      constGeo.dispose(); constMat.dispose()
      starGeo.dispose(); starMat.dispose(); dotTex.dispose()
      avatarGeo.dispose(); cloneTex.dispose(); clayTex.dispose(); avatarMat.dispose()
      miniGuide.dispose()
      shadowTex.dispose(); shadowMat.dispose(); pulseGeo.dispose(); pulseMat.dispose()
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
