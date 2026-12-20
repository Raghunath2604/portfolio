import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'

// Drop your custom 3D mesh at public/models/avatar.glb (exported from Tripo, Meshy,
// TRELLIS.2, or Hunyuan3D using public/assets/fall-front.png) and flip HAS_AVATAR_GLB
// to true (or import loadGlbAvatar inside StudioRoomCanvas.jsx) to render true 360° geometry
// with automatic PBR -> porcelain white-clay swapping in ABOUT.
export const HAS_AVATAR_GLB = false
export const AVATAR_GLB_PATH = '/models/avatar.glb'

export function createClayMaterial(originalMap) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f1f3f7'),
    roughness: 0.92,
    metalness: 0.0,
    map: null,
  })
  // Preserve vivid crimson sneaker pixels directly on the real 3D mesh when texture is present
  if (originalMap) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uOrigMap = { value: originalMap }
      shader.fragmentShader = `uniform sampler2D uOrigMap;\n` + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec4 origC = texture2D(uOrigMap, vMapUv);
        float redLead = origC.r - max(origC.g, origC.b);
        float keepRed = smoothstep(0.18, 0.36, redLead);
        diffuseColor.rgb = mix(diffuseColor.rgb, origC.rgb * 1.15, keepRed);
        `
      )
    }
  }
  return mat
}

export function loadGlbAvatar(scene, onLoaded, onError) {
  const loader = new GLTFLoader()
  loader.load(
    AVATAR_GLB_PATH,
    (gltf) => {
      const root = gltf.scene
      const box = new THREE.Box3().setFromObject(root)
      const size = new THREE.Vector3()
      const center = new THREE.Vector3()
      box.getSize(size)
      box.getCenter(center)

      const targetH = 4.6
      const scale = targetH / Math.max(0.001, size.y)
      root.scale.setScalar(scale)
      root.position.set(-center.x * scale, -center.y * scale, -center.z * scale)

      const origMats = new Map()
      const clayMats = new Map()
      root.traverse((obj) => {
        if (!obj.isMesh) return
        obj.castShadow = false
        obj.receiveShadow = false
        const m = obj.material
        origMats.set(obj, m)
        clayMats.set(obj, createClayMaterial(m?.map || null))
      })

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
      keyLight.position.set(3.5, 5.0, 5.5)
      const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.1)
      rimLight.position.set(-4.0, 2.5, -4.5)
      const hemi = new THREE.HemisphereLight(0xffffff, 0xc7cdd6, 1.2)
      scene.add(keyLight, rimLight, hemi)

      const group = new THREE.Group()
      group.add(root)
      scene.add(group)

      onLoaded({
        group,
        setClay(useClay) {
          root.traverse((obj) => {
            if (!obj.isMesh) return
            obj.material = useClay ? clayMats.get(obj) : origMats.get(obj)
          })
        },
        dispose() {
          scene.remove(group, keyLight, rimLight, hemi)
          clayMats.forEach((cm) => cm.dispose())
          root.traverse((obj) => {
            if (!obj.isMesh) return
            obj.geometry?.dispose()
          })
        },
      })
    },
    undefined,
    onError
  )
}
