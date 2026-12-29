import * as THREE from 'three'
import type { Dusk } from './gloom'
import { isTouch } from './input'

// The stage: renderer, camera and flashlight.

const canvas = document.querySelector<HTMLCanvasElement>('#view')!

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2))
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 1.15

export const scene = new THREE.Scene()
scene.background = new THREE.Color(0x140d1a)
scene.fog = new THREE.FogExp2(0x1d1426, 0.04)

export const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 40)
camera.rotation.order = 'YXZ'
export const torch = new THREE.SpotLight(0xffe9c8, 11, 17, 0.52, 0.75, 0.9)
torch.position.set(0.25, -0.2, 0)
torch.target.position.set(0, -0.1, -4)
camera.add(torch, torch.target)
scene.add(camera)

/** Colder and closer, for a place without much light. */
export function darken(dusk?: Dusk) {
  ;(scene.background as THREE.Color).set(dusk?.beyond ?? 0x140d1a)
  const fog = scene.fog as THREE.FogExp2
  fog.color.set(dusk?.fog ?? 0x1d1426)
  fog.density = dusk?.density ?? 0.04
}

/** Gives back what a set takes in the graphics card. What is shared with others goes there again when somebody draws it. */
export function strike(...sets: THREE.Object3D[]) {
  const textures = new Set<THREE.Texture>()
  for (const set of sets) {
    set.removeFromParent()
    set.traverse((o) => {
      if (o instanceof THREE.InstancedMesh || o instanceof THREE.Light) o.dispose()
      const { geometry, material } = o as Partial<THREE.Mesh>
      geometry?.dispose()
      for (const m of [material ?? []].flat()) {
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v)
      }
    })
    set.clear() // the renderer remembers the last lights, and through them it would hold the whole set
  }
  renderer.renderLists.dispose()
  for (const t of textures) t.dispose()
}

let covered = 0
let drawn = 0

/** Pushes the scene to the free side of the screen when a panel covers the left. */
export function makeRoom(left: number) {
  if (left === covered) return
  covered = left
  resize()
}

function resize() {
  // The size on the page, because the iPhone gives a wrong innerHeight to a game opened by its icon.
  const { clientWidth: width, clientHeight: height } = renderer.domElement
  if (!width || !height) return // the styles have not arrived yet
  drawn = width + height * 1e5
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  // On a portrait screen, the angle is wider, to not look through a keyhole.
  camera.fov = camera.aspect < 1 ? 82 : 70
  if (covered) camera.setViewOffset(width, height, -covered / 2, 0, width, height)
  else camera.clearViewOffset()
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
// The size on the page can change on its own, after the window has already told its size.
new ResizeObserver(([{ target }]) => target.clientWidth + target.clientHeight * 1e5 !== drawn && resize()).observe(renderer.domElement)
resize()

/** How the world looks to somebody thin as paper: 1 is as always, and less is narrower. */
export function squeeze(by: number) {
  camera.updateProjectionMatrix()
  if (by === 1) return
  camera.projectionMatrix.elements[0] *= by
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

/** A phone can take the graphics card away at any moment, even halfway through a picture. What was left undone waits for it to come back. */
function safely(work: () => void) {
  try {
    work()
  } catch (e) {
    // A reflection that stopped halfway would receive every picture after it, and the screen would stay black.
    renderer.setRenderTarget(null)
    renderer.shadowMap.autoUpdate = true
    if (!renderer.getContext().isContextLost()) throw e
  }
}

export function draw() {
  safely(() => renderer.render(scene, camera))
}

/** Sends materials and images to the graphics card before the match, so that nobody arrives together with a freeze. */
export function warmUp(reflects = false) {
  const hidden: THREE.Object3D[] = []
  scene.traverse((o) => {
    if (!o.visible) hidden.push(o)
    o.visible = true
  })
  safely(() => {
    renderer.compile(scene, camera)
    if (reflects) {
      // A picture of the scene uses other programs than the screen does.
      const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })
      renderer.setRenderTarget(target)
      renderer.compile(scene, camera)
      renderer.setRenderTarget(null)
      target.dispose()
    }
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      for (const m of [o.material].flat()) if (m.map) renderer.initTexture(m.map)
    })
  })
  for (const o of hidden) o.visible = false
}

const trips = new WeakMap<THREE.Object3D, { from: THREE.Vector2; to: THREE.Vector2; time: number }>()

/** Takes the object to the last position received at a constant speed, without the jerks of each message. Returns the speed. */
export function towards(object: THREE.Object3D, x: number, z: number, yaw: number, dt: number, turning = 13) {
  const { x: oldX, z: oldZ } = object.position
  let trip = trips.get(object)
  if (!trip || Math.hypot(x - oldX, z - oldZ) > 3) {
    trip = { from: new THREE.Vector2(x, z), to: new THREE.Vector2(x, z), time: 0 }
    trips.set(object, trip)
  }
  if (trip.to.x !== x || trip.to.y !== z) {
    trip.from.set(oldX, oldZ)
    trip.to.set(x, z)
    trip.time = 0
  }
  trip.time += dt
  const t = Math.min(1, trip.time / 0.1) // a bit more than the time between messages, to never stop halfway
  object.position.x = trip.from.x + (x - trip.from.x) * t
  object.position.z = trip.from.y + (z - trip.from.y) * t
  let turn = (yaw - object.rotation.y) % (Math.PI * 2)
  if (turn > Math.PI) turn -= Math.PI * 2
  if (turn < -Math.PI) turn += Math.PI * 2
  object.rotation.y += turn * (1 - Math.exp(-turning * dt))
  return Math.min(5, Math.hypot(object.position.x - oldX, object.position.z - oldZ) / Math.max(dt, 0.001))
}
