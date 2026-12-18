import * as THREE from 'three'

// Builds an articulated stylized 3D figurine of Raghunath (black tech hoodie,
// sculpted hair + crisp rectangular glasses frames + subtle goatee, cargos,
// chunky crimson sneakers, and orbiting constellation ring).
export function createMiniGuideRig() {
  const root = new THREE.Group()
  const geometries = []
  const materials = []

  const trackGeo = (g) => { geometries.push(g); return g }
  const trackMat = (m) => { materials.push(m); return m }

  const hoodieMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x16161c,
    roughness: 0.58,
    metalness: 0.16,
  }))
  const trimMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x2c2c38,
    roughness: 0.42,
    metalness: 0.35,
  }))
  const skinMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xc28a66,
    roughness: 0.52,
    metalness: 0.04,
  }))
  const hairMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x121217,
    roughness: 0.72,
    metalness: 0.1,
  }))
  const glassFrameMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x101015,
    roughness: 0.2,
    metalness: 0.85,
  }))
  const rimAccentMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd4d4dc,
    roughness: 0.22,
    metalness: 0.9,
  }))
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x111115,
    roughness: 0.18,
    metalness: 0.2,
  }))
  const sneakerMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x700a23,
    emissiveIntensity: 0.48,
    roughness: 0.34,
    metalness: 0.2,
  }))
  const soleMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf4f4f6,
    roughness: 0.42,
    metalness: 0.1,
  }))
  const haloMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.82,
  }))

  // ── Torso & Hoodie Collar ──
  const body = new THREE.Group()
  root.add(body)

  const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.23, 0.34, 8, 20)), hoodieMat)
  torso.position.y = 0.08
  torso.scale.set(1.06, 1.0, 0.76)
  body.add(torso)

  const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.46, 0.028)), trimMat)
  seam.position.set(0, 0.08, 0.185)
  body.add(seam)

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.195, 0.055, 10, 24)), hoodieMat)
  collar.rotation.x = Math.PI / 2 - 0.16
  collar.position.set(0, 0.35, -0.02)
  body.add(collar)

  const hips = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.205, 0.215, 0.14, 18)), trimMat)
  hips.position.y = -0.18
  hips.scale.set(1.04, 1, 0.78)
  body.add(hips)

  // ── Sculpted Head, Hair, Eyes, Rectangular Glasses & Subtle Beard/Goatee ──
  const headPivot = new THREE.Group()
  headPivot.position.set(0, 0.40, 0.01)
  body.add(headPivot)

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.088, 0.12, 12)), skinMat)
  neck.position.y = 0.03
  headPivot.add(neck)

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 24, 20)), skinMat)
  head.position.set(0, 0.23, 0.02)
  head.scale.set(0.94, 1.04, 0.94)
  headPivot.add(head)

  // Hair cap cleanly recessed upward & backward so eyes/glasses are 100% visible!
  const hairBack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.224, 20, 16)), hairMat)
  hairBack.position.set(0, 0.30, -0.05)
  hairBack.scale.set(0.98, 0.86, 0.96)
  headPivot.add(hairBack)

  const hairCrown = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.21, 8, 16)), hairMat)
  hairCrown.rotation.z = Math.PI / 2 - 0.12
  hairCrown.position.set(0.01, 0.415, 0.015)
  hairCrown.scale.set(0.88, 1, 0.95)
  headPivot.add(hairCrown)

  // Crisp glossy eyes sitting proud of face sphere (z = 0.224)
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 10))
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.072, 0.248, 0.215)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.072, 0.248, 0.215)
  headPivot.add(eyeL, eyeR)

  // Signature rectangular glasses protruding cleanly at z = 0.244
  const glasses = new THREE.Group()
  glasses.position.set(0, 0.248, 0.244)
  headPivot.add(glasses)

  const makeLensFrame = (xPos) => {
    const g = new THREE.Group()
    g.position.x = xPos
    const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.132, 0.078, 0.016)), glassFrameMat)
    const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.114, 0.058, 0.02)), rimAccentMat)
    const darkGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.104, 0.048, 0.024)), skinMat)
    g.add(rim, bezel, darkGlass)
    return g
  }

  glasses.add(makeLensFrame(-0.076), makeLensFrame(0.076))
  const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.018, 0.018)), rimAccentMat)
  bridge.position.y = 0.014
  glasses.add(bridge)

  // Subtle sculpted beard/jawline shadow matching portrait likeness
  const chinHair = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.075, 6, 10)), skinMat)
  chinHair.material = trackMat(new THREE.MeshStandardMaterial({ color: 0x563623, roughness: 0.65 }))
  chinHair.rotation.z = Math.PI / 2
  chinHair.position.set(0, 0.118, 0.198)
  chinHair.scale.set(0.65, 1.0, 0.4)
  headPivot.add(chinHair)

  // ── Articulated Arms (Note: +Z rotation swings right arm OUTWARD to +X!) ──
  const buildArm = (side) => {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 0.30, 0.30, 0)
    const upper = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.07, 0.35, 8, 14)), hoodieMat)
    upper.position.y = -0.19
    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 12, 12)), skinMat)
    hand.position.y = -0.43
    shoulder.add(upper, hand)
    body.add(shoulder)
    return shoulder
  }

  const armL = buildArm(-1)
  const armR = buildArm(1)

  // ── Articulated Cargo Legs & Chunky Crimson Sneakers ──
  const buildLeg = (side) => {
    const hip = new THREE.Group()
    hip.position.set(side * 0.125, -0.22, 0)

    const pant = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.092, 0.42, 8, 16)), hoodieMat)
    pant.position.y = -0.25
    hip.add(pant)

    const shoe = new THREE.Group()
    shoe.position.set(0, -0.55, 0.05)

    const upperShoe = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.086, 0.15, 8, 14)), sneakerMat)
    upperShoe.rotation.x = Math.PI / 2 - 0.12
    upperShoe.scale.set(1.02, 1.0, 0.85)
    shoe.add(upperShoe)

    const cuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.086, 0.1, 14)), sneakerMat)
    cuff.position.set(0, 0.055, -0.04)
    shoe.add(cuff)

    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.044, 0.28)), soleMat)
    sole.position.set(0, -0.058, 0.005)
    shoe.add(sole)

    hip.add(shoe)
    body.add(hip)
    return hip
  }

  const legL = buildLeg(-1)
  const legR = buildLeg(1)

  // Miniature orbiting halo ring
  const waistRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.011, 12, 64, Math.PI * 1.45)), haloMat)
  waistRing.rotation.set(1.38, 0.22, 0)
  waistRing.position.set(0, -0.1, 0)
  root.add(waistRing)

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
  }

  return {
    root,
    body,
    headPivot,
    armL,
    armR,
    legL,
    legR,
    waistRing,
    sneakerMat,
    haloMat,
    dispose,
  }
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export function updateMiniGuideRig(rig, state) {
  const { t, scrollP, vel, mouseX, mouseY, bass, beat, starsWeight, reduced, isNarrow, weights } = state

  const inSystems = weights
    ? weights.systems
    : smoothstep(0.18, 0.30, scrollP) * (1.0 - smoothstep(0.49, 0.62, scrollP))
  const inContact = weights
    ? weights.contact
    : smoothstep(0.75, 0.88, scrollP)
  const vis = Math.min(1, Math.max(inSystems, inContact))

  rig.root.visible = vis > 0.03
  if (!rig.root.visible) return

  const targetScale = (isNarrow ? 0.78 : 1.18) * vis * (1.0 + beat * 0.04)
  rig.root.scale.setScalar(targetScale)

  let tx = 0
  let ty = 0
  let facingY = 0
  if (inSystems >= inContact) {
    tx = isNarrow ? 0.0 : -2.65
    ty = isNarrow ? 2.92 : -0.12
    facingY = isNarrow ? 0.06 : 0.42
  } else {
    tx = isNarrow ? 0.92 : 0.0
    ty = isNarrow ? 2.55 : -0.08
    facingY = isNarrow ? -0.24 : 0.0
  }

  const floatBob = reduced ? 0 : Math.sin(t * 2.1) * 0.08 + beat * 0.07
  rig.root.position.x += (tx - rig.root.position.x) * 0.14
  rig.root.position.y += (ty + floatBob - rig.root.position.y) * 0.14
  rig.root.position.z = isNarrow ? 0.35 : 1.15

  const walkSpeed = t * 2.4 + scrollP * 14.0
  const strideAmp = reduced ? 0 : 0.24 + Math.min(0.45, Math.abs(vel) * 0.45)

  rig.body.rotation.y += (facingY + mouseX * 0.28 - rig.body.rotation.y) * 0.12
  rig.body.rotation.z = reduced ? 0 : -vel * 0.12

  // Head tracks pointer cleanly with slight cheerful nod
  rig.headPivot.rotation.y += (mouseX * 0.4 - rig.headPivot.rotation.y) * 0.14
  rig.headPivot.rotation.x += (-0.06 - mouseY * 0.22 - rig.headPivot.rotation.x) * 0.14

  rig.legL.rotation.x = Math.sin(walkSpeed) * strideAmp
  rig.legR.rotation.x = -Math.sin(walkSpeed) * strideAmp * 0.85

  // POSITIVE +Z rotates +X right arm OUTWARD (toward dossier in SYSTEMS, high wave in CONTACT!)
  if (inSystems >= inContact) {
    rig.armR.rotation.z = 0.72 + Math.sin(t * 2.1) * 0.08
    rig.armR.rotation.x = -0.35
    rig.armL.rotation.z = -0.18
    rig.armL.rotation.x = -Math.sin(walkSpeed) * strideAmp * 0.55
  } else {
    rig.armR.rotation.z = 2.38 + (reduced ? 0 : Math.sin(t * 5.0) * 0.28)
    rig.armR.rotation.x = -0.12
    rig.armL.rotation.z = -0.22
    rig.armL.rotation.x = Math.sin(t * 1.8) * 0.12
  }

  rig.waistRing.rotation.z = t * 1.4
  rig.haloMat.color.setHex(starsWeight > 0.5 ? 0xf59e0b : 0xe11d48)
  rig.sneakerMat.emissiveIntensity = 0.38 + bass * 0.75 + beat * 0.35
}
