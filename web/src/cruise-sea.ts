import * as THREE from 'three'
import { roundBeam, roundPatch } from './glow'
import type { HouseView } from './house'
import { ball, box, color, paint, part } from './models'
import type { Swell } from './wave'

// Everything around the ship: the sky and the sea seen from the deck, the portholes, and what rolls when the ship leans.

const DECK = 2
const LEVEL = 6.2 // the sea is drawn much higher than it should be, so the horizon shows above the bulwark
const CELL = 2.8
const CELLS = 24
const HULL = { x1: -1.5, x2: 31.5, z1: -1.5, z2: 13.5 }

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [w, h]
  draw(c.getContext('2d')!)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

let seed = 11
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function sky() {
  const map = canvas(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    for (const [at, tint] of [[0, '#0e1030'], [0.3, '#1d1f4d'], [0.46, '#4a3478'], [0.5, '#7a4a86'], [1, '#1d1426']] as const) g.addColorStop(at, tint)
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 512)
    for (const mx of [250, 760]) { // one moon to each side: nobody sees both, and no one plays in the dark
      c.fillStyle = 'rgb(241 230 207 / 0.12)'
      c.beginPath()
      c.arc(mx, 150, 40, 0, 7)
      c.fill()
      c.fillStyle = '#f4e3b0'
      c.beginPath()
      c.arc(mx, 150, 24, 0, 7)
      c.fill()
    }
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 14), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }))
  dome.renderOrder = -2 // the far end of the sea is behind it
  return dome
}

function stars() {
  const at: number[] = []
  while (at.length < 3 * 240) {
    const [a, up] = [rand() * Math.PI * 2, 0.06 + rand() * 0.9]
    const flat = Math.sqrt(1 - up * up)
    at.push(Math.cos(a) * flat * 32, up * 32, Math.sin(a) * flat * 32)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  const all = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xf1e6cf, size: 2.4, sizeAttenuation: false, fog: false, depthWrite: false }))
  all.renderOrder = -1
  return all
}

/** The view through a porthole. The horizon goes up and down with the ship, so each side has its own. */
function views() {
  const map = canvas(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#1b1d49')
    g.addColorStop(1, '#4a3f86')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#f1e6cf'
    for (const [x, y] of [[20, 60], [48, 84], [96, 70], [110, 100], [70, 50], [34, 108]]) c.fillRect(x, y, 3, 3)
    c.fillStyle = '#1f5470'
    c.fillRect(0, 128, 128, 128)
    c.fillStyle = '#2f7f97'
    for (let y = 128; y < 256; y += 22) {
      c.beginPath()
      c.moveTo(0, y + 6)
      for (let x = 0; x <= 128; x += 8) c.lineTo(x, y + Math.sin(x / 9 + y) * 4)
      c.lineTo(128, y + 8)
      c.lineTo(0, y + 8)
      c.fill()
    }
  })
  return [1, -1, 0].map((side) => {
    const own = side === 1 ? map : map.clone()
    return { side, map: own, material: new THREE.MeshBasicMaterial({ map: own }) }
  })
}

interface Roller {
  o: THREE.Object3D
  f: number
  from: number
  to: number
  radius: number
  speed: number
  spins: boolean
}

/** How the water is right now, for what floats in it. */
const tide = { time: 0, angle: 0, eye: 0 }
const swellAt = (x: number, z: number, t: number) => Math.sin(x * 0.42 + t * 1.1) * 0.34 + Math.sin(z * 0.55 - t * 0.9 + x * 0.21) * 0.3

/** The height of the water at a point, in the world. */
export const waterAt = (x: number, z: number) => LEVEL + swellAt(x, z, tide.time) + (z - tide.eye) * Math.sin(tide.angle)

/** The sea with no waves at a distance to the side, and how much it leans for who is on the ship. */
export const seaLevel = (z: number) => ({ y: LEVEL + (z - tide.eye) * Math.sin(tide.angle), angle: tide.angle })

export class Ocean {
  private outside = new THREE.Group()
  private water: THREE.Mesh<THREE.PlaneGeometry>
  private glass = views()
  /** The moon on the floor, one for each view. */
  private beams?: ReturnType<typeof roundBeam>[]
  private rollers: Roller[] = []
  private clock = 0

  constructor(private view: HouseView) {
    if (view.gloom) this.beams = this.glass.map(roundBeam)
    const geo = new THREE.PlaneGeometry(CELL * CELLS, CELL * CELLS, CELLS, CELLS).rotateX(-Math.PI / 2)
    this.water = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x1f5f80, emissive: 0x123a58, emissiveIntensity: 0.6, flatShading: true, fog: false }))
    this.outside.add(sky(), stars(), this.water)
    for (const o of this.outside.children) o.frustumCulled = false
    view.root.add(this.outside) // out of the floors, which get merged
  }

  /** The view for a wall: 1 looks to +z, -1 to -z and 0 along the ship. */
  through(side: number) {
    return this.glass.find((g) => g.side === side)!.material
  }

  /** What the moon draws on the floor through a porthole of that side. */
  beam(side: number) {
    return this.beams && roundPatch(this.beams[this.glass.findIndex((g) => g.side === side)])
  }

  /** Something loose, that goes from one side of the ship to the other. */
  loose(f: number, o: THREE.Object3D, x: number, y: number, from: number, to: number, radius: number, spins = true) {
    o.userData.moves = true
    o.position.set(x, y, (from + to) / 2)
    this.view.add(f, o)
    this.rollers.push({ o, f, from, to, radius, speed: 0, spins })
  }

  update(dt: number, swell: Swell, eye: THREE.Vector3) {
    this.clock += dt
    const t = this.clock
    Object.assign(tide, { time: t, angle: swell.angle, eye: eye.z })
    const lean = swell.angle * 1.9
    this.glass.forEach(({ side, map }, i) => (map.offset.y = -side * lean + Math.sin(t * 0.8 + i) * 0.018))
    this.beams?.forEach(({ map }, i) => (map!.offset.y = -this.glass[i].side * swell.angle * 2.4 + Math.sin(t * 0.8 + i) * 0.02))
    this.outside.visible = this.view.sees(DECK)
    if (this.outside.visible) {
      this.outside.position.copy(eye)
      this.outside.rotation.x = -swell.angle // the sea stays level: it is the ship that leans
      this.swells(t, eye)
    }
    for (const r of this.rollers) {
      r.speed += (Math.abs(swell.slope) > 0.15 ? swell.slope * 4.5 : 0) * dt
      r.speed *= 1 - Math.min(1, dt * (r.spins ? 0.7 : 1.6))
      const z = r.o.position.z + r.speed * dt
      if (z < r.from || z > r.to) r.speed *= -0.45
      r.o.position.z = Math.max(r.from, Math.min(r.to, z))
      if (r.spins) r.o.rotation.x += (r.speed * dt) / r.radius
      else r.o.rotation.y = Math.sin(t * 0.6) * 0.7
    }
  }

  /** Each corner of the water stays in its place in the world while the mesh follows who looks. */
  private swells(t: number, eye: THREE.Vector3) {
    const snap = (v: number) => Math.round(v / CELL) * CELL
    const [cx, cz] = [snap(eye.x), snap(eye.z)]
    this.water.position.set(cx - eye.x, LEVEL - eye.y, cz - eye.z)
    const at = this.water.geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i) + cx, at.getZ(i) + cz]
      const under = x > HULL.x1 && x < HULL.x2 && z > HULL.z1 && z < HULL.z2
      at.setY(i, under ? -14 : swellAt(x, z, t))
    }
    at.needsUpdate = true
  }
}

/** A round window. `open` is the one somebody got in through. */
export function porthole(ocean: Ocean, view: HouseView, f: number, x: number, z: number, turn: number, { size = 0.36, open = false } = {}) {
  const g = new THREE.Group()
  g.position.set(x, 1.72, z)
  g.rotation.y = turn
  const side = Math.abs(Math.cos(turn)) < 0.5 ? 0 : Math.cos(turn) > 0 ? -1 : 1
  const glass = new THREE.CircleGeometry(size, 16)
  const uv = glass.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + (uv.getY(i) - 0.5) * 0.45)
  const brass = paint(color.mustard, 0.12)
  // The furniture would be in the way of the moon.
  const [mx, mz] = [x + 0.15 * Math.cos(turn) + 1.55 * Math.sin(turn), z - 0.15 * Math.sin(turn) + 1.55 * Math.cos(turn)]
  const covered = view.house.boxes.some((b) => b.f === f && b.y < 1 && mx > b.x1 - 0.4 && mx < b.x2 + 0.4 && mz > b.z1 - 0.4 && mz < b.z2 + 0.4)
  const beam = covered ? undefined : ocean.beam(side)
  if (beam) {
    beam.position.y = -g.position.y
    g.add(beam)
  }
  g.add(part(glass, ocean.through(side), [0, 0, 0.02]), part(new THREE.TorusGeometry(size + 0.03, 0.06, 5, 16), brass, [0, 0, 0.02]))
  for (let i = 0; i < 6; i++) g.add(part(ball(0.025), paint(color.iron), [Math.cos(i * 1.047) * (size + 0.04), Math.sin(i * 1.047) * (size + 0.04), 0.07]))
  if (open) {
    g.add(part(new THREE.TorusGeometry(size, 0.05, 5, 16), brass, [size + 0.12, 0, 0.34], [0, 1.9, 0]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.3 - i * 0.04, 0.012, 0.22), paint(0x4f8fae, 0.4), [(i % 2) * 0.24 - 0.1, -1.71, 0.24 + i * 0.32], [0, i * 0.7, 0])) // wet footprints
  }
  view.add(f, g)
}

export function fishbowl(view: HouseView, f: number, x: number, z: number, turn: number, tint: number) {
  const g = new THREE.Group()
  g.position.set(x, 1.72, z)
  g.rotation.y = turn
  g.add(part(new THREE.CircleGeometry(0.42, 16), paint(0x1f6f86, 0.5), [0, 0, 0.02]), part(new THREE.TorusGeometry(0.45, 0.06, 5, 16), paint(color.iron), [0, 0, 0.02]))
  const body = part(ball(0.24), paint(tint, 0.4), [0.02, -0.02, 0.03])
  body.scale.z = 0.25
  g.add(body, part(new THREE.ConeGeometry(0.12, 0.16, 4), paint(tint, 0.4), [0.28, -0.02, 0.03], [0, 0, Math.PI / 2]))
  for (const s of [-1, 1]) g.add(part(ball(0.07), paint(color.bone, 0.5), [-0.08 + s * 0.075, 0.06, 0.09]), part(ball(0.03), paint(0x120b18), [-0.09 + s * 0.075, 0.05, 0.15]))
  g.add(part(box(0.1, 0.03, 0.02), paint(0x120b18), [-0.08, -0.1, 0.1]))
  view.add(f, g)
}

