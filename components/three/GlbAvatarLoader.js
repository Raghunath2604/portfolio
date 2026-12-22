import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'

// Keep false until a genuine GPU-reconstructed real-face GLB (Hunyuan3D-2mv / Tripo / Meshy)
// is placed at public/models/avatar.glb and passes close-up visual QA.
export const HAS_AVATAR_GLB = false
export const AVATAR_GLB_PATH = '/models/avatar.glb'

export function loadGlbAvatar(scene, onLoaded, onError) {
  const loader = new GLTFLoader()
  loader.load(
    AVATAR_GLB_PATH,
    (gltf) => {
      const root = gltf.scene

      // Evaluate animation frame 0 before measuring bounds so posed mesh centers accurately
      const mixer = new THREE.AnimationMixer(root)
      let activeAction = null
      if (gltf.animations && gltf.animations.length > 0) {
        activeAction = mixer.clipAction(gltf.animations[0])
        activeAction.play()
        mixer.update(0)
      }
      root.updateMatrixWorld(true)

      // Measure actual skinned mesh bounding box
      const box = new THREE.Box3()
      const tmpBox = new THREE.Box3()
      root.traverse((obj) => {
        if (!obj.isMesh) return
        if (obj.isSkinnedMesh && typeof obj.computeBoundingBox === 'function') {
          obj.computeBoundingBox()
          if (obj.boundingBox) {
            tmpBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld)
            box.union(tmpBox)
            return
          }
        }
        tmpBox.setFromObject(obj)
        box.union(tmpBox)
      })
      if (box.isEmpty()) box.setFromObject(root)

      const size = new THREE.Vector3()
      const center = new THREE.Vector3()
      box.getSize(size)
      box.getCenter(center)

      const targetH = 4.65
      const scale = targetH / Math.max(0.001, size.y)
      root.scale.setScalar(scale)
      root.position.set(-center.x * scale, -center.y * scale, -center.z * scale)

      // Load baked sculpted clay-fold textures matching the exact 4-view turnaround sheet!
      const tLoader = new THREE.TextureLoader()
      const loadClayTex = (url) => {
        const t = tLoader.load(url)
        t.flipY = false
        t.colorSpace = THREE.SRGBColorSpace
        return t
      }
      const clayHeadTex = loadClayTex('/models/clay_head.webp')
      const clayBodyTex = loadClayTex('/models/clay_body.webp')

      const clayHeadMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffffff'),
        map: clayHeadTex,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.16,
      })
      const clayBodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffffff'),
        map: clayBodyTex,
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.14,
      })
      const clayGlowMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f4153f'),
        emissive: new THREE.Color('#ff1744'),
        emissiveIntensity: 0.32,
        roughness: 0.48,
        metalness: 0.0,
      })

      const origMats = new Map()
      const clayMap = new Map()
      root.traverse((obj) => {
        if (!obj.isMesh) return
        obj.castShadow = false
        obj.receiveShadow = false
        obj.frustumCulled = false
        const m = obj.material
        origMats.set(obj, m)

        const matName = Array.isArray(m) ? '' : String(m?.name || '')
        const isLowerSneaker = matName.includes('Mat_Sneaker_L')
        const isHead = matName.includes('Mat_HeadFace')
        clayMap.set(obj, isLowerSneaker ? clayGlowMat : (isHead ? clayHeadMat : clayBodyMat))

        // Kill glTF sheen/clearcoat glare so black cotton hoodie reads authentically matte with crisp seams!
        if (m && !Array.isArray(m)) {
          if ('sheen' in m) m.sheen = 0
          if ('clearcoat' in m) m.clearcoat = 0
          if (matName.includes('Mat_Sneaker_')) {
            m.roughness = 0.62
            m.metalness = 0.0
            m.envMapIntensity = 0.18
            m.color.multiplyScalar(1.06)
          } else if (matName.includes('Mat_HeadFace')) {
            m.roughness = 0.92
            m.metalness = 0.0
            m.envMapIntensity = 0.14
            m.color.multiplyScalar(1.08)
          } else if (matName.includes('Mat_Main')) {
            m.roughness = 1.0
            m.metalness = 0.0
            m.envMapIntensity = 0.08
            m.color.multiplyScalar(1.55)
          }
          m.needsUpdate = true
        }
      })

      // Balanced studio 3-point lighting: visible matte charcoal cotton folds + crisp alabaster porcelain clay!
      const keyLight = new THREE.DirectionalLight(0xfffcf7, 2.25)
      keyLight.position.set(2.8, 4.2, 5.6)
      const fillLight = new THREE.DirectionalLight(0xf3f6fc, 1.85)
      fillLight.position.set(-4.2, 1.8, 3.4)
      const rimLight = new THREE.DirectionalLight(0xffffff, 1.05)
      rimLight.position.set(0.4, 3.2, -4.8)
      const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 2.35)
      scene.add(keyLight, fillLight, rimLight, hemi)

      const group = new THREE.Group()
      group.add(root)
      scene.add(group)

      let lastClay = false

      onLoaded({
        group,
        update(dt) {
          if (activeAction) mixer.update(Math.min(0.05, Math.max(0, dt)))
        },
        setClay(useClay) {
          if (useClay === lastClay) return
          lastClay = useClay
          root.traverse((obj) => {
            if (!obj.isMesh) return
            obj.material = useClay ? clayMap.get(obj) : origMats.get(obj)
          })
        },
        setDark(darkAmt) {
          // Matte cotton folds + crisp dark-mode rim separation; luminous snow-white porcelain in ABOUT/CONTACT!
          rimLight.intensity = lastClay ? (1.35 + darkAmt * 0.65) : (1.05 + darkAmt * 1.85)
          fillLight.intensity = lastClay ? 1.65 : (1.85 + darkAmt * 0.65)
          hemi.intensity = lastClay ? 1.85 : (2.35 + darkAmt * 0.65)
          keyLight.intensity = lastClay ? 1.65 : 2.25
        },
        setOpacity(alpha) {
          group.visible = alpha > 0.02
        },
        dispose() {
          mixer.stopAllAction()
          mixer.uncacheRoot(root)
          scene.remove(group, keyLight, fillLight, rimLight, hemi)
          clayHeadTex.dispose()
          clayBodyTex.dispose()
          clayHeadMat.dispose()
          clayBodyMat.dispose()
          clayGlowMat.dispose()
          root.traverse((obj) => {
            if (!obj.isMesh) return
            obj.geometry?.dispose()
            const m = origMats.get(obj)
            if (m && !Array.isArray(m)) {
              m.map?.dispose()
              m.normalMap?.dispose()
              m.roughnessMap?.dispose()
              m.metalnessMap?.dispose()
              m.dispose()
            }
          })
        },
      })
    },
    undefined,
    onError
  )
}
