'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { loadGlbAvatar, HAS_AVATAR_GLB } from './GlbAvatarLoader'

// ── Background Architectural Grid (renders into sceneRT so fisheye warps it too!) ──
const GRID_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`

const GRID_FRAG = `
  precision highp float;
  uniform float uScrollY;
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
    p += uMouse * 0.05;
    p.y -= uScrollY;

    vec3 lBg = vec3(1.0, 1.0, 1.0);
    vec3 dBg = vec3(0.036, 0.036, 0.044);
    vec3 bg = mix(lBg, dBg, uDark);

    float major = gridLine(p, 0.62, 0.0046);
    float minor = gridLine(p + 0.31, 0.31, 0.0018);

    vec3 lGrid = vec3(0.08, 0.08, 0.10);
    vec3 dGrid = vec3(0.92, 0.92, 0.96);
    vec3 gCol = mix(lGrid, dGrid, uDark);
    float gAlpha = mix(0.072, 0.105, uDark);

    bg = mix(bg, gCol, major * gAlpha);
    bg = mix(bg, gCol, minor * gAlpha * 0.22);

    gl_FragColor = vec4(bg, 1.0);
  }
`

// ── Multi-Angle 360° Free-Falling Avatar Shader (Front / Side / Back / Porcelain Clay) ──
const AVATAR_VERT = `
  uniform float uTime;
  uniform float uVelocity;
  uniform float uMouseX;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 c = (uv - 0.5) * 2.0;
    float r2 = dot(c, c);
    // Subtle 3D cloth puff + rushing wind ripple on hoodie sleeves/edges while falling
    float edgeWind = smoothstep(0.18, 1.0, abs(c.x) + abs(c.y) * 0.3);
    float flutter = sin(uv.y * 9.0 - uTime * 5.2) * (0.022 + abs(uVelocity) * 0.065) * edgeWind;
    float puff = max(0.0, 1.0 - r2 * 0.72) * 0.24;
    pos.z += puff + flutter;
    pos.x += puff * uMouseX * 0.06;
    pos.y += cos(uv.x * 7.0 + uTime * 3.8) * abs(uVelocity) * 0.03 * edgeWind;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const AVATAR_FRAG = `
  precision highp float;
  uniform sampler2D uCurr;
  uniform sampler2D uClay;
  uniform float uReady0;
  uniform float uClayReady;
  uniform float uClayBlend;
  uniform float uOpacity;
  uniform float uDark;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.01) discard;

    vec4 colorPose = texture2D(uCurr, vUv);

    // Preserve exact 4:5 aspect ratio on fall-clay.webp inside the 1024x1120 (0.9143) quad
    vec2 clayUv = vec2((vUv.x - 0.5) * 1.142857 + 0.5, vUv.y);
    vec4 cc = (clayUv.x >= 0.0 && clayUv.x <= 1.0) ? texture2D(uClay, clayUv) : vec4(0.0);

    // Museum-grade spotlight toning for white porcelain clay in dark mode
    float edgeV = 1.0 - smoothstep(0.32, 0.72, distance(clayUv, vec2(0.5, 0.52)));
    float clayTone = mix(1.0, mix(0.68, 0.88, edgeV), uDark);
    vec3 clayRgb = cc.rgb;
    float redLead = clayRgb.r - max(clayRgb.g, clayRgb.b);
    float redGlow = smoothstep(0.18, 0.55, redLead);
    // Keep crimson sneaker electric even when marble body dims slightly in dark gallery
    clayRgb = mix(clayRgb * clayTone, clayRgb * mix(1.0, 1.08, uDark), redGlow);

    float wantClay = step(0.5, uClayBlend);
    float useClay = wantClay * uClayReady;
    if (mix(uReady0, uClayReady, wantClay) < 0.5) discard;

    vec4 col = mix(colorPose, vec4(clayRgb, cc.a), useClay);
    float morphFade = smoothstep(0.0, 0.92, abs(uClayBlend * 2.0 - 1.0));

    // Subtle crisp neon crimson aura right around the clay red sneaker (echoing 6g-studio About!)
    float pulse = 0.85 + 0.15 * sin(uTime * 2.8);
    col.rgb += vec3(0.34, 0.02, 0.08) * redGlow * useClay * pulse;

    if (col.a < 0.04) discard;
    gl_FragColor = vec4(col.rgb, smoothstep(0.06, 0.65, col.a) * uOpacity * morphFade);
  }
`

// ── Curved Cylindrical Helix Card Shader (Wind Flutter + Rounded SDF + Active Dimming) ──
const CARD_VERT = `
  uniform float uBend;
  uniform float uHover;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vEdge;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = pos.x / 1.15;
    float bendAmt = uBend * (1.0 - uHover * 0.82);
    // Cylindrical wrap curving like flexible floating posters
    pos.z -= nx * nx * bendAmt;
    float v = clamp(uVelocity, -1.6, 1.6);
    pos.z += sin(uv.y * 3.14159265 + uPhase + uTime * 2.2) * v * 0.24;
    pos.z += cos(uv.x * 3.14159265 * 0.5) * uHover * 0.34;
    vEdge = abs(nx) * bendAmt;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const CARD_FRAG = `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uReady;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uActive;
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
    float d = roundedBoxSDF(p, uSize * 0.5 - 0.01, 0.055);
    float mask = 1.0 - smoothstep(-0.008, 0.014, d);
    if (mask <= 0.01) discard;

    vec3 placeholder = mix(vec3(0.955, 0.958, 0.97), vec3(0.10, 0.105, 0.12), uDark);
    vec3 texCol = texture2D(uMap, vUv).rgb;
    vec3 col = mix(placeholder, texCol, uReady);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(lum) * 0.94, col, mix(0.24, 1.0, uActive));
    col -= vec3(vEdge * 0.045);

    float border = smoothstep(-0.022, -0.004, d) * (1.0 - smoothstep(-0.004, 0.014, d));
    vec3 idleBorder = mix(vec3(0.10, 0.10, 0.12), vec3(0.92, 0.92, 0.95), uDark);
    vec3 borderCol = mix(idleBorder, vec3(0.882, 0.114, 0.282), uHover);
    col = mix(col, borderCol, border * mix(mix(0.22, 0.32, uDark), 0.98, uHover));

    // Crisp diagonal studio glass sheen sweeping across hovered floating plates
    float diag = (vUv.x * 0.85 + vUv.y * 0.55) - (0.35 + uHover * 0.55);
    float sheen = exp(-diag * diag * 28.0) * uHover * 0.16;
    col += vec3(sheen);

    gl_FragColor = vec4(col, mask * uOpacity);
  }
`

// ── Full-Screen Fisheye Glass Lens Post-Processing Shader (THE 6g-studio signature!) ──
const LENS_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const LENS_FRAG = `
  precision highp float;
  uniform sampler2D uScene;
  uniform float uVelocity;
  uniform float uStrength;
  uniform float uDark;
  varying vec2 vUv;

  void main() {
    vec2 ndc = vUv * 2.0 - 1.0;
    float r2 = dot(ndc, ndc);
    float vel = clamp(abs(uVelocity), 0.0, 1.5);

    // Barrel fisheye distortion warping grid + flying plates symmetrically near margins
    float k = (0.095 + vel * 0.055) * uStrength;
    vec2 warpedNdc = ndc * (1.0 - k * r2 * 0.42);
    vec2 uv = warpedNdc * 0.5 + 0.5;
    uv = clamp(uv, 0.001, 0.999);

    // Signature top/bottom/corner optical blur + radial velocity smear
    float edgeY = smoothstep(0.56, 1.04, abs(ndc.y));
    float edgeX = smoothstep(0.76, 1.12, abs(ndc.x));
    float blurMask = clamp(edgeY * 1.15 + edgeX * 0.42, 0.0, 1.0) * uStrength;
    float blurAmt = (0.0045 + vel * 0.009) * blurMask;
    float chrom = (0.002 + r2 * 0.0042 + vel * 0.006) * blurMask;

    vec2 dir = normalize(ndc + vec2(0.0001));
    // 7-tap vertical-weighted radial lens blur + RGB chromatic split
    vec3 acc = vec3(0.0);
    float offsets[7];
    offsets[0] = -1.5;
    offsets[1] = -1.0;
    offsets[2] = -0.5;
    offsets[3] =  0.0;
    offsets[4] =  0.5;
    offsets[5] =  1.0;
    offsets[6] =  1.5;

    for (int i = 0; i < 7; i++) {
      vec2 stepUv = dir * (offsets[i] * blurAmt) + vec2(0.0, offsets[i] * blurAmt * 0.65);
      vec2 sUv = clamp(uv + stepUv, 0.001, 0.999);
      float r = texture2D(uScene, clamp(sUv + dir * chrom, 0.001, 0.999)).r;
      float g = texture2D(uScene, sUv).g;
      float b = texture2D(uScene, clamp(sUv - dir * chrom, 0.001, 0.999)).b;
      acc += vec3(r, g, b);
    }
    vec3 col = acc / 7.0;

    // Gentle airy fade at very top/bottom edge on light/dark theme to seat header/footer crisply
    vec3 edgeTint = mix(vec3(1.0), vec3(0.036, 0.036, 0.044), uDark);
    col = mix(col, edgeTint, smoothstep(0.86, 1.08, abs(ndc.y)) * 0.14 * uStrength);

    gl_FragColor = vec4(col, 1.0);
  }
`

function buildSpecPlateTexture(project) {
  const c = document.createElement('canvas')
  c.width = 1280
  c.height = 800
  const ctx = c.getContext('2d')
  const dark = project.palette !== 'light'

  // Crisp studio base with subtle radial depth gradient
  const grad = ctx.createLinearGradient(0, 0, c.width, c.height)
  if (dark) {
    grad.addColorStop(0, '#0a0b0f')
    grad.addColorStop(1, '#14161e')
  } else {
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(1, '#f2f3f7')
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, c.width, c.height)

  // Blueprint micro-grid
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.045)' : 'rgba(17,17,19,0.045)'
  ctx.lineWidth = 1
  for (let gx = 64; gx < c.width; gx += 64) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, c.height); ctx.stroke()
  }
  for (let gy = 64; gy < c.height; gy += 64) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(c.width, gy); ctx.stroke()
  }

  // Outer editorial frame + top browser-style chrome strip
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(17,17,19,0.03)'
  ctx.fillRect(0, 0, c.width, 60)
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(17,17,19,0.12)'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(c.width, 60); ctx.stroke()
  ctx.strokeRect(1, 1, c.width - 2, c.height - 2)

  // Chrome status dots & repo slug
  const dotCol = dark ? 'rgba(255,255,255,0.28)' : 'rgba(17,17,19,0.24)'
  ;[36, 62, 88].forEach((dx) => {
    ctx.fillStyle = dotCol
    ctx.beginPath(); ctx.arc(dx, 30, 6, 0, Math.PI * 2); ctx.fill()
  })
  ctx.fillStyle = dark ? 'rgba(244,244,246,0.58)' : 'rgba(17,17,19,0.58)'
  ctx.font = '600 22px monospace'
  ctx.fillText(`github.com/Raghunath2604/${project.title}`, 124, 38)
  ctx.fillStyle = '#e11d48'
  ctx.font = 'bold 22px monospace'
  ctx.fillText(`${project.index} / ${project.category}`, 960, 38)

  // Header typography
  ctx.fillStyle = dark ? '#ffffff' : '#0f1014'
  ctx.font = 'bold 78px sans-serif'
  ctx.fillText(project.title, 68, 178)

  ctx.fillStyle = dark ? 'rgba(244,244,246,0.68)' : 'rgba(17,17,19,0.62)'
  ctx.font = '32px sans-serif'
  ctx.fillText((project.subtitle || '').slice(0, 56), 68, 232)

  // Live telemetry graphic (deterministic visual tailored per project index)
  const plotX = 68
  const plotY = 278
  const plotW = 1144
  const plotH = 148
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(17,17,19,0.03)'
  ctx.fillRect(plotX, plotY, plotW, plotH)
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(17,17,19,0.09)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(plotX, plotY, plotW, plotH)

  if (project.index === '08') {
    // HPA replica scaling & p95 latency drop bars
    const bars = [0.95, 0.72, 0.56, 0.42, 0.34, 0.28, 0.24, 0.20, 0.17, 0.16, 0.15, 0.14]
    bars.forEach((h, bi) => {
      const bw = 64
      const bx = plotX + 42 + bi * 90
      const bh = Math.max(18, h * (plotH - 42))
      ctx.fillStyle = bi < 3 ? '#e11d48' : (dark ? 'rgba(244,244,246,0.72)' : 'rgba(17,17,19,0.78)')
      ctx.fillRect(bx, plotY + plotH - 22 - bh, bw, bh)
    })
  } else if (project.index === '09') {
    // Point-in-time ROC curve / indexed scan comparison curve
    const pts = [0.08, 0.24, 0.46, 0.62, 0.74, 0.81, 0.86, 0.89, 0.91, 0.93, 0.94, 0.95]
    ctx.strokeStyle = '#e11d48'
    ctx.lineWidth = 5
    ctx.beginPath()
    pts.forEach((py, pi) => {
      const x = plotX + 36 + (pi / (pts.length - 1)) * (plotW - 72)
      const y = plotY + plotH - 22 - py * (plotH - 44)
      if (pi === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.2)' : 'rgba(17,17,19,0.2)'
    ctx.lineWidth = 2
    ctx.setLineDash([8, 8])
    ctx.beginPath()
    ctx.moveTo(plotX + 36, plotY + plotH - 22)
    ctx.lineTo(plotX + plotW - 36, plotY + 22)
    ctx.stroke()
    ctx.setLineDash([])
  } else {
    // DistilBERT accuracy + drift control band
    const vals = [0.68, 0.75, 0.81, 0.85, 0.88, 0.90, 0.91, 0.915, 0.918, 0.916, 0.918, 0.919]
    ctx.fillStyle = 'rgba(225,29,72,0.12)'
    ctx.fillRect(plotX + 24, plotY + 24, plotW - 48, 38)
    ctx.strokeStyle = '#10b981'
    ctx.lineWidth = 5
    ctx.beginPath()
    vals.forEach((vy, vi) => {
      const x = plotX + 36 + (vi / (vals.length - 1)) * (plotW - 72)
      const y = plotY + plotH - 22 - ((vy - 0.55) / 0.45) * (plotH - 44)
      if (vi === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }

  // Three prominent tabular KPI cells
  const metrics = project.metrics || []
  metrics.slice(0, 3).forEach((m, i) => {
    const x = 68 + i * 384
    ctx.fillStyle = '#e11d48'
    ctx.fillRect(x, 472, 42, 4)

    const val = String(m.value || '')
    const px = val.length > 10 ? 44 : val.length > 7 ? 56 : 66
    ctx.fillStyle = dark ? '#ffffff' : '#0f1014'
    ctx.font = `bold ${px}px monospace`
    ctx.fillText(val, x, 558, 348)

    ctx.fillStyle = dark ? 'rgba(244,244,246,0.58)' : 'rgba(17,17,19,0.58)'
    ctx.font = 'bold 22px monospace'
    ctx.fillText(String(m.label || '').toUpperCase(), x, 602, 348)
  })

  // Bottom tech pills strip
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(17,17,19,0.07)'
  let tx = 68
  ctx.font = 'bold 24px monospace'
  ;(project.tech || []).slice(0, 5).forEach((tag) => {
    const w = ctx.measureText(tag).width + 38
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(17,17,19,0.06)'
    ctx.fillRect(tx, 668, w, 50)
    ctx.fillStyle = dark ? '#e4e4e8' : '#18181b'
    ctx.fillText(tag, tx + 19, 701)
    tx += w + 14
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Compute crisp 8-angle crossfade indices from continuous angle (every 45°: 000, 045, 090, 135, 180, 225, 270, 315)
const ANGLE_FILES = [
  '/assets/fall-000.webp',
  '/assets/fall-045.webp',
  '/assets/fall-090.webp',
  '/assets/fall-135.webp',
  '/assets/fall-180.webp',
  '/assets/fall-225.webp',
  '/assets/fall-270.webp',
  '/assets/fall-315.webp',
]

function computeTurntable8(angle) {
  const twoPi = Math.PI * 2
  const a = ((angle % twoPi) + twoPi) % twoPi
  const norm = a / (Math.PI * 0.25) // 0..8
  const idx = Math.floor(norm + 0.5) % 8
  const nearest = Math.round(norm)
  const localTurn = (norm - nearest) * 0.24
  return { idx, localTurn }
}

export default function StudioRoomCanvas({
  projects,
  activeCategory,
  zeroGravity,
  themeMode,
  entered = true,
  onSelectProject,
  onHoverProject,
  onDragChange,
  scrollProgressRef,
  worksLocalRef,
  scrollVelocityRef,
  sectionWeightsRef,
}) {
  const mountRef = useRef(null)
  const categoryRef = useRef(activeCategory)
  const zeroGRef = useRef(zeroGravity)
  const darkTargetRef = useRef(themeMode === 'dark' ? 1 : 0)
  const enteredRef = useRef(entered)
  const onSelectRef = useRef(onSelectProject)
  const onHoverRef = useRef(onHoverProject)
  const onDragRef = useRef(onDragChange)

  useEffect(() => { categoryRef.current = activeCategory }, [activeCategory])
  useEffect(() => { zeroGRef.current = zeroGravity }, [zeroGravity])
  useEffect(() => { darkTargetRef.current = themeMode === 'dark' ? 1 : 0 }, [themeMode])
  useEffect(() => { enteredRef.current = entered }, [entered])
  useEffect(() => { onSelectRef.current = onSelectProject }, [onSelectProject])
  useEffect(() => { onHoverRef.current = onHoverProject }, [onHoverProject])
  useEffect(() => { onDragRef.current = onDragChange }, [onDragChange])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let W = mount.clientWidth || window.innerWidth
    let H = mount.clientHeight || window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      return
    }
    renderer.setSize(W, H)
    renderer.setPixelRatio(dpr)
    renderer.autoClear = false
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;'
    mount.appendChild(renderer.domElement)

    // RenderTarget for Pass 1 -> Pass 2 fisheye lens post-process
    const sceneRT = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(W * dpr)), Math.max(1, Math.floor(H * dpr)), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    })

    // Background Grid Scene
    const bgScene = new THREE.Scene()
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_VERT,
      fragmentShader: GRID_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uScrollY: { value: 0 },
        uDark: { value: darkTargetRef.current },
        uAspect: { value: new THREE.Vector2(W / Math.max(1, H), 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    })
    const gridQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gridMat)
    bgScene.add(gridQuad)

    // Pass 2 Post-Process Fisheye Glass Scene
    const lensScene = new THREE.Scene()
    const lensMat = new THREE.ShaderMaterial({
      vertexShader: LENS_VERT,
      fragmentShader: LENS_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uScene: { value: sceneRT.texture },
        uVelocity: { value: 0 },
        uStrength: { value: 1.0 },
        uDark: { value: darkTargetRef.current },
      },
    })
    const lensQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lensMat)
    lensScene.add(lensQuad)

    // Main 3D Scene
    const scene = new THREE.Scene()
    const isNarrow = W < 768
    const camera = new THREE.PerspectiveCamera(isNarrow ? 52 : 44, W / Math.max(1, H), 0.1, 80)
    camera.position.set(0, 0.05, isNarrow ? 9.6 : 8.4)

    // ── Multi-Angle 360° Free-Falling Avatar (Front / Side / Back / Porcelain Clay) ──
    const loader = new THREE.TextureLoader()
    const loadTex = (url, onReady) => {
      const t = loader.load(url, () => { onReady?.() })
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      return t
    }

    const avatarGroup = new THREE.Group()
    scene.add(avatarGroup)

    // Primary: real rigged 3D GLB character model (Blender-restyled CC0 mesh + Freefall animation)
    let glbCtrl = null
    let glbFailed = false
    let fallbackInitialized = false
    let angleTextures = []
    let texClay = null

    // High-res 8-angle WebP photorealistic turntable (1024x1120 = 0.9143 aspect ratio)
    const avatarGeo = new THREE.PlaneGeometry(4.57, 5.0, 28, 36)
    const avatarMat = new THREE.ShaderMaterial({
      vertexShader: AVATAR_VERT,
      fragmentShader: AVATAR_FRAG,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uCurr: { value: null },
        uClay: { value: null },
        uReady0: { value: 0 },
        uClayReady: { value: 0 },
        uClayBlend: { value: 0 },
        uOpacity: { value: 1 },
        uDark: { value: darkTargetRef.current },
        uTime: { value: 0 },
        uVelocity: { value: 0 },
        uMouseX: { value: 0 },
      },
    })

    const avatarMesh = new THREE.Mesh(avatarGeo, avatarMat)
    avatarMesh.visible = false
    avatarMesh.renderOrder = 3
    avatarGroup.add(avatarMesh)

    const initFallbackTurntable = () => {
      if (fallbackInitialized) return
      fallbackInitialized = true
      angleTextures = ANGLE_FILES.map((url, idx) =>
        loadTex(url, idx === 0 ? () => { avatarMat.uniforms.uReady0.value = 1 } : undefined)
      )
      avatarMat.uniforms.uCurr.value = angleTextures[0]
      texClay = loadTex('/assets/fall-clay.webp', () => { avatarMat.uniforms.uClayReady.value = 1 })
      avatarMat.uniforms.uClay.value = texClay
    }

    let disposed = false
    if (HAS_AVATAR_GLB) {
      loadGlbAvatar(
        scene,
        (ctrl) => {
          if (disposed) {
            ctrl.dispose()
            return
          }
          glbCtrl = ctrl
          // Reparent GLB into avatarGroup so scroll spin, drag, bob, and CONTACT corridor drive it!
          scene.remove(ctrl.group)
          avatarGroup.add(ctrl.group)
          avatarMesh.visible = false
        },
        () => {
          if (disposed) return
          glbFailed = true
          initFallbackTurntable()
        }
      )
    } else {
      glbFailed = true
      initFallbackTurntable()
    }

    // Subtle soft floating shadow glow underneath clay red sneaker in ABOUT
    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = 128
    glowCanvas.height = 128
    const gctx = glowCanvas.getContext('2d')
    const g = gctx.createRadialGradient(64, 64, 4, 64, 64, 60)
    g.addColorStop(0, 'rgba(255, 23, 68, 0.55)')
    g.addColorStop(0.5, 'rgba(255, 23, 68, 0.14)')
    g.addColorStop(1, 'rgba(255, 23, 68, 0)')
    gctx.fillStyle = g
    gctx.fillRect(0, 0, 128, 128)
    const glowTex = new THREE.CanvasTexture(glowCanvas)
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0 })
    const glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), glowMat)
    glowMesh.position.set(0.05, -2.05, -0.08)
    glowMesh.renderOrder = 1
    avatarGroup.add(glowMesh)

    // Soft studio cyclorama contact shadow beneath the sneakers in #works
    const shadowCanvas = document.createElement('canvas')
    shadowCanvas.width = 256
    shadowCanvas.height = 128
    const sctx = shadowCanvas.getContext('2d')
    const sg = sctx.createRadialGradient(128, 64, 6, 128, 64, 118)
    sg.addColorStop(0, 'rgba(17, 17, 19, 0.22)')
    sg.addColorStop(0.45, 'rgba(17, 17, 19, 0.08)')
    sg.addColorStop(1, 'rgba(17, 17, 19, 0)')
    sctx.fillStyle = sg
    sctx.fillRect(0, 0, 256, 128)
    const shadowTex = new THREE.CanvasTexture(shadowCanvas)
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
    const shadowGeo = new THREE.PlaneGeometry(3.2, 0.85)
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
    shadowMesh.position.set(0, -2.42, -0.35)
    shadowMesh.renderOrder = 0
    scene.add(shadowMesh)

    // Whisper-subtle atmospheric depth motes rushing upward as you fall (+ drifting in Zero-G)
    const moteCount = 110
    const motePos = new Float32Array(moteCount * 3)
    const moteSeed = new Float32Array(moteCount)
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.random() - 0.5) * 14.5
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 10.5
      motePos[i * 3 + 2] = -3.8 + Math.random() * 6.5
      moteSeed[i] = Math.random() * Math.PI * 2
    }
    const moteGeo = new THREE.BufferGeometry()
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
    const moteCanvas = document.createElement('canvas')
    moteCanvas.width = 32
    moteCanvas.height = 32
    const mctx = moteCanvas.getContext('2d')
    const mg = mctx.createRadialGradient(16, 16, 1, 16, 16, 15)
    mg.addColorStop(0, 'rgba(255,255,255,1)')
    mg.addColorStop(0.5, 'rgba(255,255,255,0.45)')
    mg.addColorStop(1, 'rgba(255,255,255,0)')
    mctx.fillStyle = mg
    mctx.fillRect(0, 0, 32, 32)
    const moteTex = new THREE.CanvasTexture(moteCanvas)
    const moteMat = new THREE.PointsMaterial({
      size: 0.085,
      map: moteTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.24,
      color: new THREE.Color('#27272a'),
      sizeAttenuation: true,
    })
    const dustPoints = new THREE.Points(moteGeo, moteMat)
    dustPoints.renderOrder = 1
    scene.add(dustPoints)

    // ── 3D Helical Falling Vortex of ALL 10 Real Engineering Plates ──
    const cardsGroup = new THREE.Group()
    scene.add(cardsGroup)

    const cardW = isNarrow ? 1.42 : 1.92
    const cardH = cardW * (900 / 1440)
    const cardGeo = new THREE.PlaneGeometry(cardW, cardH, 22, 14)
    const HEIGHT_SPAN = 12.2

    const cardItems = projects.map((proj, i) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: null },
          uReady: { value: proj.image ? 0 : 1 },
          uBend: { value: 0.22 },
          uHover: { value: 0 },
          uActive: { value: 1 },
          uOpacity: { value: 1 },
          uVelocity: { value: 0 },
          uTime: { value: 0 },
          uPhase: { value: i * 1.1 },
          uDark: { value: darkTargetRef.current },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
        },
      })

      let tex
      if (proj.image) {
        tex = loadTex(proj.image, () => { mat.uniforms.uReady.value = 1 })
      } else {
        tex = buildSpecPlateTexture(proj)
      }
      mat.uniforms.uMap.value = tex

      const mesh = new THREE.Mesh(cardGeo, mat)
      mesh.userData = { index: i, project: proj }
      // Golden-ratio spiral distribution so cards wrap cleanly top -> bottom, front -> back!
      const baseAngle = i * 2.39996 + 0.35
      const baseY = ((i / Math.max(1, projects.length)) - 0.5) * HEIGHT_SPAN
      const rx = isNarrow ? 2.55 : (4.30 + (i % 3) * 0.50)
      const rz = isNarrow ? 1.85 : (3.00 + (i % 2) * 0.44)

      cardsGroup.add(mesh)
      return {
        mesh,
        mat,
        tex,
        project: proj,
        index: i,
        baseAngle,
        baseY,
        rx,
        rz,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.015),
        phase: i * 1.1,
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
      onDragRef.current?.(true)
    }

    const onMove = (e) => {
      const r = mount.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1
      const ny = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1)
      if (hasPointer) {
        mouseVel.x = (nx - lastX) * 0.85
        mouseVel.y = (ny - lastY) * 0.85
      }
      lastX = nx
      lastY = ny
      hasPointer = true
      pointer.set(nx, ny)

      if (dragging) {
        const dx = e.clientX - dragLastX
        dragLastX = e.clientX
        dragMoved += Math.abs(e.clientX - dragStartX)
        dragVel = dx * 0.0052
        dragAngle += dragVel
      }
    }

    const onUp = () => {
      dragging = false
      onDragRef.current?.(false)
    }
    const onLeave = () => {
      dragging = false
      onDragRef.current?.(false)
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
      if ((sectionWeightsRef?.current?.works ?? 1) < 0.35) return
      if (hoveredIdx >= 0 && cardItems[hoveredIdx]) {
        onSelectRef.current?.(cardItems[hoveredIdx].project)
      }
    }

    const onResize = () => {
      W = mount.clientWidth || window.innerWidth
      H = mount.clientHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const narrow = W < 768
      camera.fov = narrow ? 52 : 44
      camera.aspect = W / Math.max(1, H)
      camera.updateProjectionMatrix()
      renderer.setSize(W, H)
      renderer.setPixelRatio(dpr)
      sceneRT.setSize(Math.max(1, Math.floor(W * dpr)), Math.max(1, Math.floor(H * dpr)))
      gridMat.uniforms.uAspect.value.set(W / Math.max(1, H), 1)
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
    let lastTime = 0
    let smoothRotY = 0
    let enterAmt = enteredRef.current ? 1 : 0.0
    const tmpTarget = new THREE.Vector3()
    const lookTarget = new THREE.Vector3()

    const tick = (ts) => {
      rafId = requestAnimationFrame(tick)
      timer.update(ts)
      const t = reduced ? 0 : timer.getElapsed()
      const dt = Math.min(0.05, Math.max(0, t - lastTime))
      lastTime = t
      const scrollP = scrollProgressRef?.current ?? 0
      const worksLocal = worksLocalRef?.current ?? 0
      const vel = reduced ? 0 : (scrollVelocityRef?.current ?? 0)

      darkSmooth += (darkTargetRef.current - darkSmooth) * 0.28

      const weights = sectionWeightsRef?.current
      const wWorks = weights ? weights.works : (1.0 - THREE.MathUtils.smoothstep(scrollP, 0.25, 0.38))
      const wAbout = weights ? weights.about : 0
      const wContact = weights ? weights.contact : 0

      const narrowNow = W < 768
      const heroVis = Math.min(1, wWorks * 1.15)
      const clayVis = Math.min(1, Math.max(wAbout * 1.15, narrowNow ? 0 : wContact * 0.72))
      const avatarVis = Math.max(heroVis, clayVis)
      const targetClayBlend = clayVis > heroVis * 0.85 ? 1.0 : 0.0

      if (!dragging) {
        dragAngle += dragVel
        dragVel *= 0.93
      }

      const aimX = hasPointer ? pointer.x * 0.55 : 0
      const aimY = hasPointer ? pointer.y * 0.55 : 0
      mouseSmooth.x += (aimX - mouseSmooth.x) * 0.06
      mouseSmooth.y += (aimY - mouseSmooth.y) * 0.06
      mouseVel.multiplyScalar(0.92)

      // Endless scrolling architectural glass grid rushing upward as you fall!
      gridMat.uniforms.uScrollY.value = worksLocal * 3.8 + scrollP * 2.2 + (reduced ? 0 : t * 0.06)
      gridMat.uniforms.uDark.value = darkSmooth
      gridMat.uniforms.uMouse.value.copy(mouseSmooth)

      // Camera breathes subtly inside the falling shaft
      camera.position.x = mouseSmooth.x * 0.45
      camera.position.y = 0.05 + mouseSmooth.y * 0.28
      camera.position.z = (narrowNow ? 9.6 : 8.4) + Math.abs(vel) * 0.45
      camera.lookAt(0, 0, 0)

      // 360° Free-Falling 8-Angle Turntable Spin driven by scroll through #works + drag
      const spinAngle = worksLocal * Math.PI * 2.0 + dragAngle + (reduced ? 0 : t * 0.14 * (zeroGRef.current ? 1.8 : 0.35))
      const { idx, localTurn } = computeTurntable8(spinAngle)

      const bobY = reduced ? 0 : Math.sin(t * 1.45) * (zeroGRef.current ? 0.28 : 0.14)
      const avTargetX = (wContact > 0.35 && !narrowNow && wAbout < 0.2) ? 2.85 : 0.0
      enterAmt += ((enteredRef.current ? 1 : 0) - enterAmt) * 0.075
      const enterEase = 0.90 + 0.10 * enterAmt
      const avScale = (narrowNow ? 0.84 : (targetClayBlend > 0.5 ? 0.96 : 1.02)) * enterEase

      const xEase = narrowNow ? 1.0 : (1.0 - Math.exp(-8.5 * Math.max(dt, 0.016)))
      avatarGroup.position.x += (avTargetX + mouseSmooth.x * 0.12 - avatarGroup.position.x) * xEase
      avatarGroup.position.y = bobY + (targetClayBlend > 0.5 ? 0.06 : 0.0) - (1.0 - enterAmt) * 0.35
      avatarGroup.position.z = 0.0

      // Anchor studio contact shadow beneath sneakers in #works
      const shadowVis = Math.max(0, wWorks - 0.12) * Math.min(1, 1.0 - targetClayBlend) * enterAmt
      shadowMesh.visible = shadowVis > 0.02
      shadowMesh.position.x = avatarGroup.position.x
      shadowMesh.position.y = -2.40 - bobY * 0.08
      const shadowScale = 1.0 - bobY * 0.28
      shadowMesh.scale.set(shadowScale, 1.0, 1.0)
      shadowMat.opacity = shadowVis * (darkSmooth > 0.5 ? 0.28 : 0.68)
      shadowMat.color.setHex(darkSmooth > 0.5 ? 0xe11d48 : 0xffffff)

      // Update rushing atmospheric depth motes (upward stream while falling, curl drift in Zero-G)
      const mArr = moteGeo.attributes.position.array
      const zeroGNow = zeroGRef.current
      const streamSpeed = reduced ? 0 : (zeroGNow ? 0.32 : (0.55 + Math.abs(vel) * 2.8))
      for (let i = 0; i < moteCount; i++) {
        const s = moteSeed[i]
        mArr[i * 3 + 1] += dt * streamSpeed * (0.65 + (i % 5) * 0.18)
        if (zeroGNow && !reduced) {
          mArr[i * 3 + 0] += Math.sin(t * 0.9 + s) * dt * 0.42
          mArr[i * 3 + 2] += Math.cos(t * 0.7 + s) * dt * 0.22
        } else {
          mArr[i * 3 + 0] += Math.sin(t * 0.35 + s) * dt * 0.08
        }
        if (mArr[i * 3 + 1] > 5.4) mArr[i * 3 + 1] = -5.4
        if (mArr[i * 3 + 0] > 7.5) mArr[i * 3 + 0] = -7.5
        if (mArr[i * 3 + 0] < -7.5) mArr[i * 3 + 0] = 7.5
      }
      moteGeo.attributes.position.needsUpdate = true
      const moteVis = Math.max(wWorks, wAbout * 0.45, wContact * 0.35)
      dustPoints.visible = moteVis > 0.04
      moteMat.opacity = (zeroGNow ? 0.42 : 0.22) * moteVis
      moteMat.color.setHex(zeroGNow ? 0xe11d48 : (darkSmooth > 0.5 ? 0xf4f4f6 : 0x18181b))

      avatarGroup.scale.setScalar(avScale)
      avatarGroup.rotation.z = Math.sin(t * 0.9) * 0.025 - mouseSmooth.x * 0.045 + Math.max(-0.14, Math.min(0.14, vel * 0.08))
      avatarGroup.rotation.x = mouseSmooth.y * 0.08 + Math.max(-0.16, Math.min(0.16, vel * 0.12))

      if (glbCtrl) {
        if (!reduced) glbCtrl.update(dt)
        const targetGlbY = targetClayBlend > 0.5
          ? (Math.PI * 0.86 + mouseSmooth.x * 0.28 + Math.sin(t * 0.55) * 0.10)
          : (spinAngle + mouseSmooth.x * 0.24)
        smoothRotY += (targetGlbY - smoothRotY) * 0.12
        avatarGroup.rotation.y = smoothRotY
        glbCtrl.setClay(targetClayBlend > 0.5)
        glbCtrl.setDark(darkSmooth)
        glbCtrl.setOpacity(avatarVis)
        avatarMesh.visible = false
        glowMat.opacity = 0
      } else if (glbFailed) {
        avatarGroup.rotation.y = (targetClayBlend > 0.5 ? (mouseSmooth.x * 0.24 + Math.sin(t * 0.6) * 0.08) : (localTurn + mouseSmooth.x * 0.22))
        avatarMesh.visible = avatarVis > 0.02
        if (angleTextures[idx]) avatarMat.uniforms.uCurr.value = angleTextures[idx]
        avatarMat.uniforms.uClayBlend.value = targetClayBlend
        avatarMat.uniforms.uOpacity.value = avatarVis
        avatarMat.uniforms.uDark.value = darkSmooth
        avatarMat.uniforms.uTime.value = t
        avatarMat.uniforms.uVelocity.value = vel
        avatarMat.uniforms.uMouseX.value = mouseSmooth.x
        glowMat.opacity = (targetClayBlend > 0.5 && avatarMat.uniforms.uClayReady.value > 0.5 ? 1 : 0) * avatarVis * (0.65 + 0.25 * Math.sin(t * 2.8))
      } else {
        avatarMesh.visible = false
        glowMat.opacity = 0
      }

      // Raycasting on flying 3D poster plates (only when #works helix is visible)
      const worksFade = Math.min(1, wWorks * 1.2)
      if (worksFade > 0.35 && hasPointer && !dragging) {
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
      // Endless vertical falling rush + cylindrical swirl around the tumbling avatar!
      const fallOffset = worksLocal * 13.5 + (reduced ? 0 : t * 0.52)
      const orbitRot = worksLocal * Math.PI * 2.35 + dragAngle + (reduced ? 0 : t * 0.085)

      cardItems.forEach((item) => {
        const matches = activeCat === 'ALL' || item.project.category === activeCat
        const isHov = item.index === hoveredIdx
        item.hoverAmt += ((isHov ? 1 : 0) - item.hoverAmt) * 0.14
        item.activeAmt += ((matches ? 1 : 0) - item.activeAmt) * 0.1

        if (isZeroG && !reduced && worksFade > 0.25) {
          item.vel.x += mouseVel.x * 0.025 + Math.sin(t * 0.7 + item.phase) * 0.0008
          item.vel.y += mouseVel.y * 0.025 + Math.cos(t * 0.6 + item.phase) * 0.0008
          item.vel.multiplyScalar(0.985)
          item.pos.add(item.vel)
          const mx = narrowNow ? 2.9 : 5.0
          const my = 3.2
          if (item.pos.x > mx || item.pos.x < -mx) item.vel.x *= -0.82
          if (item.pos.y > my || item.pos.y < -my) item.vel.y *= -0.82
          if (item.pos.z > 2.6 || item.pos.z < -3.2) item.vel.z *= -0.82
          item.mesh.position.lerp(item.pos, 0.22)
          item.mesh.lookAt(camera.position)
        } else {
          const theta = item.baseAngle + orbitRot
          // Wrap vertically seamlessly modulo HEIGHT_SPAN so plates continuously rush past!
          const wrappedY = ((((item.baseY + fallOffset) % HEIGHT_SPAN) + HEIGHT_SPAN) % HEIGHT_SPAN) - HEIGHT_SPAN * 0.5
          const pull = item.hoverAmt * 0.75
          const exitSpread = (1.0 - worksFade) * 3.8
          tmpTarget.set(
            Math.cos(theta) * (item.rx + exitSpread - pull),
            wrappedY,
            Math.sin(theta) * (item.rz + exitSpread * 0.5 - pull * 0.5)
          )
          // Snap immediately across modulo wrap boundary so card doesn't shoot vertically across avatar
          if (Math.abs(tmpTarget.y - item.pos.y) > 4.5) {
            item.pos.copy(tmpTarget)
          } else {
            item.pos.lerp(tmpTarget, 0.14)
          }
          item.mesh.position.copy(item.pos)
          lookTarget.set(camera.position.x * 0.15, item.mesh.position.y * 0.1, camera.position.z)
          item.mesh.lookAt(lookTarget)
        }

        const s = (matches ? 1.0 : 0.82) * (1.0 + item.hoverAmt * 0.16)
        item.mesh.scale.setScalar(s)
        // Gently part cards passing straight behind/in front of the avatar torso so every visible card stays vibrant (never muddy gray!)
        let faceClear = 1.0
        if (!isZeroG && item.mesh.position.y > -1.05 && item.mesh.position.y < 2.45) {
          const dx = Math.abs(item.mesh.position.x)
          if (item.mesh.position.z > 0.15 && dx < 2.15) {
            faceClear = THREE.MathUtils.smoothstep(dx, 1.35, 2.15)
          }
          // Subtle lateral parting on front/mid cards near the center vertical axis
          if (item.mesh.position.z > -1.2 && dx < 2.6) {
            const sign = item.mesh.position.x >= 0 ? 1 : -1
            item.mesh.position.x += sign * (1.0 - THREE.MathUtils.smoothstep(dx, 0.9, 2.6)) * 0.45
          }
        }
        const finalCardAlpha = (matches ? 1.0 : 0.22) * worksFade * faceClear
        item.mat.uniforms.uOpacity.value = finalCardAlpha
        item.mat.depthWrite = faceClear > 0.92
        item.mat.uniforms.uHover.value = item.hoverAmt
        item.mat.uniforms.uActive.value = item.activeAmt
        item.mat.uniforms.uVelocity.value = vel
        item.mat.uniforms.uTime.value = t
        item.mat.uniforms.uDark.value = darkSmooth
        item.mesh.visible = worksFade > 0.015 && finalCardAlpha > 0.02
      })

      // Pass 1 -> sceneRT (Grid + Falling Avatar + Helical Poster Plates)
      renderer.setRenderTarget(sceneRT)
      renderer.clear(true, true, true)
      renderer.render(bgScene, orthoCam)
      renderer.clearDepth()
      renderer.render(scene, camera)

      // Pass 2 -> Screen (Full-screen Fisheye Glass Distortion + Chromatic Top/Bottom Edge Blur!)
      // Keep lens crisp & mild on dense reading sections (#work, #index) so HTML dominates cleanly
      const lensPower = Math.max(0.28, Math.max(wWorks, wAbout, wContact))
      lensMat.uniforms.uVelocity.value = vel
      lensMat.uniforms.uStrength.value = lensPower
      lensMat.uniforms.uDark.value = darkSmooth

      renderer.setRenderTarget(null)
      renderer.clear(true, true, true)
      renderer.render(lensScene, orthoCam)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('click', onClick)
      window.removeEventListener('resize', onResize)
      glbCtrl?.dispose()
      sceneRT.dispose()
      gridQuad.geometry.dispose(); gridMat.dispose()
      lensQuad.geometry.dispose(); lensMat.dispose()
      avatarGeo.dispose(); angleTextures.forEach((tx) => tx?.dispose()); texClay?.dispose(); avatarMat.dispose()
      glowTex.dispose(); glowMat.dispose(); glowMesh.geometry.dispose()
      shadowTex.dispose(); shadowMat.dispose(); shadowGeo.dispose()
      moteTex.dispose(); moteMat.dispose(); moteGeo.dispose()
      cardGeo.dispose()
      cardItems.forEach((c) => { c.tex.dispose(); c.mat.dispose() })
      timer.dispose()
      renderer.dispose()
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
    }
  }, [projects, scrollProgressRef, worksLocalRef, scrollVelocityRef, sectionWeightsRef])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
    />
  )
}
