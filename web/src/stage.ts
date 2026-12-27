import * as THREE from 'three'
import { isTouch } from './input'

// O palco: placa de vídeo, câmera e lanterna.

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
export function darken() {
  ;(scene.background as THREE.Color).set(0x070b0d)
  scene.fog = new THREE.FogExp2(0x0a1214, 0.055)
}

let covered = 0
let drawn = 0

/** Empurra a cena para o lado livre da tela quando um painel cobre a esquerda. */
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
  // Na tela em pé, abre mais o ângulo para não virar um corredor de fechadura.
  camera.fov = camera.aspect < 1 ? 82 : 70
  if (covered) camera.setViewOffset(width, height, -covered / 2, 0, width, height)
  else camera.clearViewOffset()
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
// The size on the page can change on its own, after the window has already told its size.
new ResizeObserver(([{ target }]) => target.clientWidth + target.clientHeight * 1e5 !== drawn && resize()).observe(renderer.domElement)
resize()

/** Manda materiais e imagens para a placa de vídeo antes da partida, para ninguém chegar junto com uma travada. */
export function warmUp(reflects = false) {
  const hidden: THREE.Object3D[] = []
  scene.traverse((o) => {
    if (!o.visible) hidden.push(o)
    o.visible = true
  })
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
  for (const o of hidden) o.visible = false
}

const trips = new WeakMap<THREE.Object3D, { from: THREE.Vector2; to: THREE.Vector2; time: number }>()

/** Leva o objeto até a última posição recebida em velocidade constante, sem os trancos de cada mensagem. Devolve a velocidade. */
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
  const t = Math.min(1, trip.time / 0.1) // um pouco mais que o intervalo entre mensagens, para nunca parar no meio
  object.position.x = trip.from.x + (x - trip.from.x) * t
  object.position.z = trip.from.y + (z - trip.from.y) * t
  let turn = (yaw - object.rotation.y) % (Math.PI * 2)
  if (turn > Math.PI) turn -= Math.PI * 2
  if (turn < -Math.PI) turn += Math.PI * 2
  object.rotation.y += turn * (1 - Math.exp(-turning * dt))
  return Math.min(5, Math.hypot(object.position.x - oldX, object.position.z - oldZ) / Math.max(dt, 0.001))
}
