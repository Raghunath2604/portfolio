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
  uniform sampler2D uFront;
  uniform sampler2D uSide;
  uniform sampler2D uBack;
  uniform sampler2D uClay;
  uniform float uFrontReady;
  uniform float uSideReady;
  uniform float uBackReady;
  uniform float uClayReady;
  uniform float uWF;
  uniform float uWS;
  uniform float uWB;
  uniform float uFlipSide;
  uniform float uClayBlend;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.01) discard;

    vec2 sideUv = vec2(mix(vUv.x, 1.0 - vUv.x, uFlipSide), vUv.y);
    vec4 cf = texture2D(uFront, vUv);
    vec4 cs = texture2D(uSide, sideUv);
    vec4 cb = texture2D(uBack, vUv);
    vec4 cc = texture2D(uClay, vUv);

    float wF = uWF * uFrontReady;
    float wS = uWS * uSideReady;
    float wB = uWB * uBackReady;
    float wSum = wF + wS + wB;
    vec4 colorPose = wSum > 0.001
      ? (cf * wF + cs * wS + cb * wB) / wSum
      : (uFrontReady > 0.5 ? cf : (uSideReady > 0.5 ? cs : cb));

    float colorReady = step(0.5, uFrontReady + uSideReady + uBackReady);
    float wantClay = step(0.5, uClayBlend);
    float useClay = wantClay * uClayReady;
    if (mix(colorReady, uClayReady, wantClay) < 0.5) discard;

    vec4 col = mix(colorPose, cc, useClay);
    float morphFade = abs(uClayBlend * 2.0 - 1.0);

    // Subtle crisp neon crimson aura right around the clay red sneaker (echoing 6g-studio About!)
    float redLead = cc.r - max(cc.g, cc.b);
    float redGlow = smoothstep(0.18, 0.55, redLead) * useClay;
    float pulse = 0.85 + 0.15 * sin(uTime * 2.8);
    col.rgb += vec3(0.32, 0.02, 0.07) * redGlow * pulse;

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
    col = mix(col, borderCol, border * mix(mix(0.20, 0.30, uDark), 0.98, uHover));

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
  c.width = 960
  c.height = 600
  const ctx = c.getContext('2d')
  const dark = project.palette !== 'light'
  ctx.fillStyle = dark ? '#0f1014' : '#f4f4f6'
  ctx.fillRect(0, 0, c.width, c.height)

  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(17,17,19,0.14)'
  ctx.lineWidth = 2
  ctx.strokeRect(24, 24, c.width - 48, c.height - 48)

  ctx.fillStyle = '#e11d48'
  ctx.font = 'bold 28px monospace'
  ctx.fillText(`${project.index} / ${project.category}`, 58, 92)

  ctx.fillStyle = dark ? '#f4f4f6' : '#111113'
  ctx.font = 'bold 64px sans-serif'
  ctx.fillText(project.title, 58, 178)

  ctx.fillStyle = dark ? 'rgba(244,244,246,0.68)' : 'rgba(17,17,19,0.62)'
  ctx.font = '28px sans-serif'
  ctx.fillText((project.subtitle || '').slice(0, 48), 58, 232)

  const metrics = project.metrics || []
  metrics.slice(0, 3).forEach((m, i) => {
    const x = 54 + i * 282
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(17,17,19,0.12)'
    ctx.beginPath()
    ctx.moveTo(x, 305)
    ctx.lineTo(x + 240, 305)
    ctx.stroke()

    const val = String(m.value || '')
    const px = val.length > 10 ? 32 : val.length > 7 ? 40 : 48
    ctx.fillStyle = dark ? '#ffffff' : '#111113'
    ctx.font = `bold ${px}px monospace`
    ctx.fillText(val, x, 376, 236)

    ctx.fillStyle = dark ? 'rgba(244,244,246,0.58)' : 'rgba(17,17,19,0.58)'
    ctx.font = '20px monospace'
    ctx.fillText(String(m.label || '').toUpperCase(), x, 418, 236)
  })

  ctx.fillStyle = dark ? 'rgba(244,244,246,0.55)' : 'rgba(17,17,19,0.55)'
  ctx.font = '24px monospace'
  ctx.fillText((project.tech || []).slice(0, 5).join(' · '), 58, 522)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Compute crisp 4-angle crossfade weights from continuous angle (0 = Front, PI/2 = Right Side, PI = Back, 3PI/2 = Left Side)
function computeTurntableWeights(angle) {
  const twoPi = Math.PI * 2
  const a = ((angle % twoPi) + twoPi) % twoPi
  const norm = a / (Math.PI * 0.5) // 0..4
  const seg = Math.floor(norm)
  const frac = norm - seg
  // Tight smoothstep transition centered at midpoint so faces never smear ghosted
  const t = THREE.MathUtils.smoothstep(frac, 0.24, 0.76)

  let wF = 0, wS = 0, wB = 0, flipSide = 0, localTurn = 0
  if (seg === 0) {
    // Front -> Right Side
    wF = 1 - t
    wS = t
    flipSide = 0
    localTurn = (frac - 0.5) * 0.42
  } else if (seg === 1) {
    // Right Side -> Back
    wS = 1 - t
    wB = t
    flipSide = 0
    localTurn = (frac - 0.5) * 0.42
  } else if (seg === 2) {
    // Back -> Left Side (mirrored side texture)
    wB = 1 - t
    wS = t
    flipSide = 1
    localTurn = (frac - 0.5) * 0.42
  } else {
    // Left Side -> Front
    wS = 1 - t
    wF = t
    flipSide = 1
    localTurn = (frac - 0.5) * 0.42
  }
  return { wF, wS, wB, flipSide, localTurn }
}

export default function StudioRoomCanvas({
  projects,
  activeCategory,
  zeroGravity,
  themeMode,
  onSelectProject,
  onHoverProject,
  scrollProgressRef,
  worksLocalRef,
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
    let texFront = null
    let texSide = null
    let texBack = null
    let texClay = null

    // Fallback WebP turntable (only loaded if GLB fails to load)
    const avatarGeo = new THREE.PlaneGeometry(4.0, 5.0, 28, 36)
    const avatarMat = new THREE.ShaderMaterial({
      vertexShader: AVATAR_VERT,
      fragmentShader: AVATAR_FRAG,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uFront: { value: null },
        uSide: { value: null },
        uBack: { value: null },
        uClay: { value: null },
        uFrontReady: { value: 0 },
        uSideReady: { value: 0 },
        uBackReady: { value: 0 },
        uClayReady: { value: 0 },
        uWF: { value: 1 },
        uWS: { value: 0 },
        uWB: { value: 0 },
        uFlipSide: { value: 0 },
        uClayBlend: { value: 0 },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
        uVelocity: { value: 0 },
        uMouseX: { value: 0 },
      },
    })

    const avatarMesh = new THREE.Mesh(avatarGeo, avatarMat)
    avatarMesh.visible = false
    avatarGroup.add(avatarMesh)

    const initFallbackTurntable = () => {
      if (fallbackInitialized) return
      fallbackInitialized = true
      texFront = loadTex('/assets/fall-front.webp', () => { avatarMat.uniforms.uFrontReady.value = 1 })
      texSide = loadTex('/assets/fall-side.webp', () => { avatarMat.uniforms.uSideReady.value = 1 })
      texBack = loadTex('/assets/fall-back.webp', () => { avatarMat.uniforms.uBackReady.value = 1 })
      texClay = loadTex('/assets/fall-clay.webp', () => { avatarMat.uniforms.uClayReady.value = 1 })
      avatarMat.uniforms.uFront.value = texFront
      avatarMat.uniforms.uSide.value = texSide
      avatarMat.uniforms.uBack.value = texBack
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
    avatarGroup.add(glowMesh)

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
        const webpUrl = proj.image.replace(/\.png$/i, '.webp')
        tex = loadTex(webpUrl, () => { mat.uniforms.uReady.value = 1 })
      } else {
        tex = buildSpecPlateTexture(proj)
      }
      mat.uniforms.uMap.value = tex

      const mesh = new THREE.Mesh(cardGeo, mat)
      mesh.userData = { index: i, project: proj }
      // Golden-ratio spiral distribution so cards wrap cleanly top -> bottom, front -> back!
      const baseAngle = i * 2.39996 + 0.35
      const baseY = ((i / Math.max(1, projects.length)) - 0.5) * HEIGHT_SPAN
      const rx = isNarrow ? 2.35 : (3.85 + (i % 3) * 0.48)
      const rz = isNarrow ? 1.85 : (3.15 + (i % 2) * 0.48)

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

      // 360° Free-Falling Avatar Spin driven by scroll through #works (full 360° front->side->back->front!) + drag
      const spinAngle = worksLocal * Math.PI * 2.0 + dragAngle + (reduced ? 0 : t * 0.14 * (zeroGRef.current ? 1.8 : 0.35))
      const { wF, wS, wB, flipSide, localTurn } = computeTurntableWeights(spinAngle)

      const bobY = reduced ? 0 : Math.sin(t * 1.45) * (zeroGRef.current ? 0.28 : 0.14)
      const avTargetX = (wContact > 0.35 && !narrowNow && wAbout < 0.2) ? 2.85 : 0.0
      const avScale = narrowNow ? 0.84 : (targetClayBlend > 0.5 ? 0.96 : 1.02)

      avatarGroup.position.x += (avTargetX + mouseSmooth.x * 0.12 - avatarGroup.position.x) * 0.09
      avatarGroup.position.y = bobY + (targetClayBlend > 0.5 ? 0.06 : 0.0)
      avatarGroup.position.z = 0.0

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
        avatarMat.uniforms.uWF.value = wF
        avatarMat.uniforms.uWS.value = wS
        avatarMat.uniforms.uWB.value = wB
        avatarMat.uniforms.uFlipSide.value = flipSide
        avatarMat.uniforms.uClayBlend.value = targetClayBlend
        avatarMat.uniforms.uOpacity.value = avatarVis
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
        // Softly fade plates sweeping right between camera and center avatar face so likeness stays crisp
        let faceClear = 1.0
        if (!isZeroG && item.mesh.position.z > 0.35 && item.mesh.position.y > -0.7 && item.mesh.position.y < 2.25) {
          const dx = Math.abs(item.mesh.position.x)
          if (dx < 2.25) {
            faceClear = 0.18 + 0.82 * THREE.MathUtils.smoothstep(dx, 1.05, 2.25)
          }
        }
        item.mat.uniforms.uOpacity.value = (matches ? 1.0 : 0.22) * worksFade * faceClear
        item.mat.uniforms.uHover.value = item.hoverAmt
        item.mat.uniforms.uActive.value = item.activeAmt
        item.mat.uniforms.uVelocity.value = vel
        item.mat.uniforms.uTime.value = t
        item.mat.uniforms.uDark.value = darkSmooth
        item.mesh.visible = worksFade > 0.015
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
      avatarGeo.dispose(); texFront?.dispose(); texSide?.dispose(); texBack?.dispose(); texClay?.dispose(); avatarMat.dispose()
      glowTex.dispose(); glowMat.dispose(); glowMesh.geometry.dispose()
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
