import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ease, moving, type Mood } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Spot, Thing, ThingState } from './types'

// The tube mail. The way comes from the server, corner by corner, in the order that a capsule goes through it (tube.go).

/** The shape is for who does not tell the colours apart. */
export const capsules = [
  { name: 'vermelha', tint: 0xff4a4a, shape: '●' },
  { name: 'amarela', tint: 0xffd23c, shape: '▲' },
  { name: 'azul', tint: 0x4fa0ff, shape: '■' },
  { name: 'verde', tint: 0x5fd07a, shape: '◆' },
]

/** The same as story and tubeSpeed, in tube.go. */
const [STORY, SPEED] = [3.4, 1.8]
/** Half of the width of the pipe. */
const SHELL = 0.125
const UP = new THREE.Vector3(0, 1, 0)

interface Corner extends Spot { y: number; at: number }
const way: Corner[] = []

const tile = (color: number, size: number) => lettering(capsules[color].shape, size, size, { back: `#${capsules[color].tint.toString(16)}`, front: '#20141f' }).material as THREE.Material
const glowing = (color: number) => paint(capsules[color].tint, 1.1)

/** The capsules on the way now, by id: how far along the pipe, and their colour. */
function* running(things: Mood['things']) {
  for (const t of things.values()) if (t.id.startsWith('capsule-')) yield t
}

/** Where a point of the pipe is, with the height above the floor `f`. */
function point(at: number, f: number, out: THREE.Vector3, dir: THREE.Vector3) {
  let i = way.findIndex((c, k) => k > 0 && at < c.at) - 1
  if (i < 0) i = way.length - 2
  const [a, b] = [way[i], way[i + 1]]
  const t = Math.min(1, (at - a.at) / (b.at - a.at))
  dir.set(b.x - a.x, b.y - a.y + (b.f - a.f) * STORY, b.z - a.z)
  out.set(a.x, a.y + (a.f - f) * STORY, a.z).addScaledVector(dir, t)
  dir.normalize()
  return Math.min(a.f, b.f) <= f && Math.max(a.f, b.f) >= f
}

function model() {
  const g = new THREE.Group()
  const body = part(tube(0.085, 0.085, 0.34, 10), glowing(0))
  g.add(body, ...[-1, 1].map((s) => part(tube(0.1, 0.1, 0.06, 10), ink(), [0, s * 0.18, 0])))
  return { g, paint: (color: number) => void (body.material = glowing(color)) }
}

/** What came out by the wrong way: the colour and when, by the switch. */
const lost = new Map<string, { color: number; age: number }>()
export const popOut = (id: string, color: number) => void lost.set(id, { color, age: 0 })

/** Everything of the pipe that is on this floor, in as few pieces as it takes, and the capsules inside it. */
function layer(g: THREE.Group, f: number, o: Thing) {
  const [glass, metal]: THREE.BufferGeometry[][] = [[], []]
  const lay = (list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, x: number, y: number, z: number, dir?: THREE.Vector3) => {
    const turn = new THREE.Quaternion()
    if (dir) turn.setFromUnitVectors(UP, dir)
    list.push((geo.index ? geo.toNonIndexed() : geo).applyQuaternion(turn).translate(x - o.x, y - o.y, z - o.z))
  }
  way.forEach((b, i) => {
    if (b.f === f) lay(metal, ball(SHELL * 1.35, 1), b.x, b.y, b.z)
    const a = way[i - 1]
    if (!a || a.f !== f && b.f !== f) return
    const [from, to] = [new THREE.Vector3(a.x, a.y + (a.f - f) * STORY, a.z), new THREE.Vector3(b.x, b.y + (b.f - f) * STORY, b.z)]
    if (a.f !== b.f) a.f === f ? (to.y = STORY) : (from.y = 0)
    const dir = to.clone().sub(from)
    const long = dir.length()
    dir.normalize()
    const mid = from.clone().add(to).multiplyScalar(0.5)
    lay(glass, tube(SHELL, SHELL, long, 9), mid.x, mid.y, mid.z, dir)
    for (let d = 0.7; d < long - 0.3; d += 1.5) {
      const at = from.clone().addScaledVector(dir, d)
      lay(metal, tube(SHELL * 1.12, SHELL * 1.12, 0.07, 9), at.x, at.y, at.z, dir)
      if (Math.abs(dir.y) < 0.5) lay(metal, box(0.03, 0.34, 0.03), at.x, at.y + 0.2, at.z)
    }
  })
  g.add(new THREE.Mesh(mergeGeometries(glass), new THREE.MeshLambertMaterial({ color: 0xa8dcd0, emissive: 0x4f8f86, emissiveIntensity: 0.45, transparent: true, opacity: 0.42, depthWrite: false })))
  g.add(new THREE.Mesh(mergeGeometries(metal), gold()))
  const end = way.at(-1)!
  if (end.f === f) {
    const box1 = part(tube(0.2, 0.26, 0.5, 10), iron(), [end.x - o.x, end.y - o.y - 0.35, end.z - o.z])
    const sign = lettering('Chegada', 0.5, 0.15, { back: '#1f3d37', front: '#eab13c' })
    sign.position.set(end.x - o.x - 0.27, end.y - o.y - 0.35, end.z - o.z)
    sign.rotation.y = -Math.PI / 2
    g.add(box1, sign)
  }
  const pool = [model(), model()]
  g.add(...pool.map((m) => m.g))
  const places = new Map<string, number>()
  const [at, dir] = [new THREE.Vector3(), new THREE.Vector3()]
  return ({ dt, things }: Mood) => {
    let n = 0
    for (const t of running(things)) {
      // It runs on its own between two messages, and the server only pulls it to the right place.
      let x = places.get(t.id) ?? t.x
      x = Math.abs(t.x - x) > 1.5 ? t.x : x + Math.min(SPEED * dt, Math.max(0, t.x + 0.25 - x)) + (t.x + 0.12 - x) * Math.min(1, dt * 4)
      places.set(t.id, x)
      const m = pool[n]
      if (!m || x < 0 || !point(x, f, at, dir)) continue
      n++
      m.paint(t.n)
      m.g.position.set(at.x - o.x, at.y - o.y, at.z - o.z)
      m.g.quaternion.setFromUnitVectors(UP, dir)
    }
    pool.forEach((m, i) => (m.g.visible = i < n))
    for (const id of places.keys()) if (!things.has(id)) places.delete(id)
  }
}

/** A corner of the pipe. The first one of each floor draws all that is on it. */
export function tubeBend(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.slice(-2))
  if (!n) way.length = 0
  const last = way.at(-1)
  way.push({ f: o.f, x: o.x, y: o.y, z: o.z, at: last ? last.at + Math.hypot(o.x - last.x, o.z - last.z, o.y - last.y + (o.f - last.f) * STORY) : 0 })
  if (last?.f === o.f) return { turn: 0, y: o.y }
  let move: ((m: Mood) => void) | undefined // the rest of the way is only known after all the corners are here
  return { turn: 0, y: o.y, gadget: { update: (m) => (move ??= layer(g, o.f, o))(m) } }
}

/** The machine that sends them, with the next one at the window. */
export function tubeStation(g: THREE.Group): Prop {
  g.add(part(box(0.62, 0.92, 0.26), iron(), [0, 0, 0.02]), part(box(0.68, 0.06, 0.3), gold(), [0, 0.48, 0.02]), part(box(0.68, 0.06, 0.3), gold(), [0, -0.48, 0.02]), part(tube(0.16, 0.13, 0.2, 10), gold(), [0, 0.58, 0]))
  const [name, next] = [lettering('Correio', 0.5, 0.15, { back: '#1f3d37', front: '#eab13c' }), lettering('Próxima:', 0.24, 0.08, { back: '#d9d6c2', front: '#20141f' })]
  name.position.set(0, 0.34, 0.155)
  next.position.set(-0.14, 0.12, 0.155)
  g.add(name, next)
  const button = moving(g, 0, -0.24, 0.16)
  button.add(part(tube(0.1, 0.11, 0.07, 14), paint(0xff3b30, 0.7), [0, 0, 0], [Math.PI / 2, 0, 0]))
  let window: THREE.Mesh | undefined
  let press = 0
  return {
    gadget: {
      startle: () => (press = 1),
      update({ dt, time, things, done }) {
        if (!window) {
          window = part(new THREE.PlaneGeometry(0.22, 0.22), tile(0, 0.22), [0.16, 0.12, 0.156])
          g.add(window)
        }
        const t = things.get('tube-station')
        const waiting = [...running(things)].find((c) => c.x < 0)
        if (t) window.material = tile(waiting?.n ?? t.n, 0.22)
        window.scale.setScalar(waiting ? 1 + Math.sin(time * 22) * 0.12 : 1)
        window.visible = !done.has('tube')
        press = ease(press, 0, dt * 6)
        button.position.z = 0.16 - press * 0.06
      },
    },
  }
}

/** The switch of a junction: the plate with the colours that turn there, the lever and the way out over the head of whoever is under it. */
export function tubeSwitch(g: THREE.Group, o: Thing): Prop {
  const high = (way.at(-1)?.y ?? 2.88) - o.y
  g.add(part(box(0.62, 0.62, 0.05), iron(), [0, 0.1, 0.02]), part(box(0.04, high - 0.4, 0.04), iron(), [0, high / 2 + 0.2, 0.02]))
  g.add(part(tube(0.2, 0.2, 0.34, 12), gold(), [0, high, 0], [0, 0, Math.PI / 2]), part(tube(0.12, 0.2, 0.2, 10), ink(), [0, high - 0.24, 0.04]))
  const title = lettering('Vira aqui:', 0.52, 0.12, { back: '#d9d6c2', front: '#20141f' })
  title.position.set(0, 0.32, 0.05)
  g.add(title)
  const arm = moving(g, 0, -0.26, 0.06)
  arm.add(part(tube(0.022, 0.022, 0.3, 6), gold(), [0, 0.15, 0]), part(ball(0.06, 1), paint(0xa8323f, 0.4), [0, 0.32, 0]))
  arm.rotation.z = 0.9
  let tiles: THREE.Mesh[] | undefined
  let fallen: ReturnType<typeof model> | undefined
  return {
    gadget: {
      update({ dt, things }) {
        if (!tiles) {
          tiles = [-1, 1].map((s) => part(new THREE.PlaneGeometry(0.25, 0.25), tile(0, 0.25), [s * 0.14, 0.11, 0.05]))
          fallen = model()
          g.add(...tiles, fallen.g)
        }
        const n = things.get(o.id)?.n ?? 0
        const turning = capsules.map((_, i) => i).filter((i) => n & (2 << i))
        tiles.forEach((t, i) => {
          t.visible = turning[i] !== undefined
          if (t.visible) t.material = tile(turning[i], 0.25)
        })
        arm.rotation.z = ease(arm.rotation.z, n & 1 ? -0.9 : 0.9, dt * 16)
        const out = lost.get(o.id)
        fallen!.g.visible = !!out
        if (!out) return
        out.age += dt
        if (out.age > 2.2) lost.delete(o.id)
        fallen!.paint(out.color)
        // Down on the head, up again and then on the floor.
        const { age } = out
        const drop = high - 0.4 - 4.9 * age * age
        const bounce = Math.abs(Math.sin(age * 5)) * Math.max(0, 0.9 - age * 0.6)
        fallen!.g.position.set(age * 0.35, Math.max(0.1 - o.y, age < 0.62 ? drop : 0.1 - o.y + bounce), 0.35 + age * 0.3)
        fallen!.g.rotation.set(age * 7, 0, age * 9)
      },
    },
  }
}

/** How loud the closest capsule is for whoever is here, from 0 to 1, and where. */
export function nearestCapsule(me: Spot, pieces: Map<string, ThingState>) {
  const [at, dir] = [new THREE.Vector3(), new THREE.Vector3()]
  let best = { volume: 0, x: 0, z: 0 }
  for (const t of running(pieces)) {
    if (t.x < 0 || way.length < 2 || !point(t.x, me.f, at, dir)) continue
    const volume = Math.max(0, 1 - Math.hypot(at.x - me.x, at.z - me.z) / 11)
    if (volume > best.volume) best = { volume, x: at.x, z: at.z }
  }
  return best
}
