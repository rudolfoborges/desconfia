import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { gold, lettering } from './props'
import type { Prop } from './scenarios'
import type { Spot, Thing, ThingState } from './types'

// The jelly of 1994, and how high each person is over it. The rules are in jelly.go: the server says when somebody goes up, and
// each screen draws the way until the landing.

type Pieces = Map<string, ThingState>

/** The same as jellyAt, jellySide and jellyDeep, in jelly.go. */
const AT = { x: 21.3, z: 11.3 }
const [SIDE, DEEP] = [1.4, 1.7]
/** The same as jellyAir, in jelly.go. */
const AIR = [0.7, 0.85, 1, 1.1, 1.2]
/** How high the top of it is, and how much of that is left of the legs of who got stuck. */
export const TOP = 0.32
const SUNK = 0.42

/** Which half somebody is over: 0, 1 or -1. The same as jellyUnder. */
export function sideOf(p: Spot) {
  if (p.f !== 0 || Math.abs(p.z - AT.z) > DEEP / 2 || Math.abs(p.x - AT.x) > SIDE) return -1
  return p.x < AT.x ? 0 : 1
}

export const [STANDING, STUCK, FLYING, READY] = [0, 1, 2, 3]
export function onJelly(id: number, pieces: Pieces) {
  const t = pieces.get(`on-jelly-${id}`)
  return t && { side: t.x, left: t.yaw, pose: t.n & 3, level: t.n >> 2 }
}

interface Flight { age: number; air: number; high: number; side: number }
const flights = new Map<number, Flight>()
const lifts = new Map<number, number>()
/** How deep each half is pushed, and how fast. */
const halves = [{ at: 0, v: 0 }, { at: 0, v: 0 }]

export function takeOff(id: number, level: number, high: number, x: number) {
  flights.set(id, { age: 0, air: AIR[level] ?? 1, high, side: x < AT.x ? 0 : 1 })
  halves[x < AT.x ? 0 : 1].v += 2.5
}

/** Somebody comes down on one side, and the other one goes up. */
export function splash(x: number, level: number) {
  const side = x < AT.x ? 0 : 1
  halves[side].v -= 3 + level
  halves[1 - side].v += 2 + level * 0.7
}

/** How long until the first of the others lands, if somebody is up there over the other side. */
export function nextLanding(you: number, side: number) {
  let left: number | undefined
  for (const [id, f] of flights) if (id !== you && f.side !== side) left = Math.min(left ?? Infinity, f.air - f.age)
  return left
}

export const flying = (id: number) => flights.has(id)

/** Moves everybody who is on it. Once for each frame. */
export function bounceAll(dt: number) {
  for (const [id, f] of flights) if ((f.age += dt) >= f.air) flights.delete(id)
  for (const h of halves) {
    h.v += (-h.at * 260 - h.v * 9) * dt
    h.at = Math.max(-0.2, Math.min(0.2, h.at + h.v * dt))
  }
}

/** How much higher than the floor this person is. */
export function liftOf(id: number, at: Spot, pieces: Pieces, dt: number) {
  const f = flights.get(id)
  const side = sideOf(at)
  const rest = side < 0 ? 0 : TOP + halves[side].at - (onJelly(id, pieces)?.pose === STUCK ? SUNK : 0)
  const now = ease(lifts.get(id) ?? 0, rest, dt * 14)
  if (now < 0.001 && !rest && !f) {
    lifts.delete(id)
    return 0
  }
  lifts.set(id, now)
  if (!f) return now
  const s = Math.min(1, f.age / f.air)
  return now + 4 * f.high * s * (1 - s)
}

/** A slab of jelly that gives way in the middle: each corner of the grid knows how far from the edge it is. */
function slab(tint: number, w: number) {
  const geo = new THREE.BoxGeometry(w, TOP, DEEP, 8, 1, 8)
  const p = geo.attributes.position
  const soft: number[] = []
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const edge = Math.min(1, (1 - Math.abs(x) / (w / 2)) * 2.4) * Math.min(1, (1 - Math.abs(z) / (DEEP / 2)) * 2.4)
    soft.push(y > 0 ? edge : 0)
    if (y > 0) p.setXYZ(i, x * 0.94, y, z * 0.95) // it leans in, like every pudding
  }
  geo.translate(0, TOP / 2, 0)
  const rest = Float32Array.from(p.array)
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.35, transparent: true, opacity: 0.82 }))
  return {
    mesh,
    bend(depth: number, time: number, phase: number) {
      for (let i = 0; i < p.count; i++) {
        const wave = Math.sin(time * 5 + rest[i * 3] * 4 + rest[i * 3 + 2] * 3 + phase) * 0.008
        p.setY(i, rest[i * 3 + 1] + soft[i] * (depth * 1.1 + wave))
      }
      p.needsUpdate = true
      geo.computeVertexNormals()
    },
  }
}

export function jelly(g: THREE.Group, o: Thing): Prop {
  const side = Number(o.id.slice(-1))
  const { mesh, bend } = slab(side ? 0xff5f8f : 0x62d66a, SIDE)
  const body = moving(g)
  body.add(mesh)
  // What was in it when it was new
  const fruit = moving(g)
  for (let i = 0; i < 7; i++) fruit.add(part(i % 3 ? ball(0.05 + (i % 2) * 0.02, 1) : box(0.1, 0.07, 0.08), paint([0xffd23c, 0xff8a3c, 0xc23a48][i % 3], 0.5), [Math.sin(i * 2.3) * 0.5, 0.09 + (i % 4) * 0.03, Math.cos(i * 1.7) * 0.6], [i, i * 2, 0]))
  // Half of the plate
  g.add(part(box(SIDE + 0.12, 0.035, DEEP + 0.24), paint(0xcfd2c6, 0.12), [side ? 0.06 : -0.06, 0.017, 0]))
  if (side) {
    g.add(part(tube(0.022, 0.022, 0.9, 6), gold(), [0.52, 0.62, -0.6], [0.35, 0, -0.3]), part(ball(0.09, 1), gold(), [0.66, 1.06, -0.75]))
  } else {
    const label = lettering('Validade:\n12/1994', 0.62, 0.24, { back: '#f1e6cf', front: '#8e2740' })
    label.position.set(-0.1, 0.2, DEEP / 2 + 0.125)
    label.rotation.x = -0.15
    g.add(label)
  }
  // The place to jump glows when it is time to push
  const ring = moving(g, 0, TOP + 0.05, 0)
  ring.add(part(new THREE.TorusGeometry(0.42, 0.03, 5, 26), paint(0xffffff, 1), [0, 0, 0], [Math.PI / 2, 0, 0]))
  return {
    y: 0,
    turn: 0,
    gadget: {
      update({ time, me, done }) {
        const h = halves[side]
        bend(h.at, time, side * 2)
        fruit.position.y = h.at * 0.4
        const soon = sideOf(me) === side ? nextLanding(-1, side) : undefined
        ring.visible = !done.has('jelly') && soon !== undefined
        if (soon === undefined) return
        // It closes on the feet, and it is time when it gets there.
        ring.scale.setScalar(1 + Math.max(0, soon - 0.2) * 1.3)
        ring.position.y = TOP + 0.05 + h.at
      },
    },
  }
}

/** A key in a drop of jelly that never fell. */
export function jellyKey(g: THREE.Group, o: Thing): Prop {
  const goo = () => paint(0x62d66a, 0.45)
  const long = 3.32 - o.y
  g.add(part(tube(0.09, 0.03, long, 7), goo(), [0, long / 2 + 0.08, 0]), part(tube(0.26, 0.12, 0.05, 9), goo(), [0, long + 0.05, 0]))
  const key = moving(g)
  key.add(part(ball(0.13, 1), new THREE.MeshLambertMaterial({ color: 0x62d66a, emissive: 0x62d66a, emissiveIntensity: 0.4, transparent: true, opacity: 0.45 }), [0, 0.04, 0]))
  key.add(part(new THREE.TorusGeometry(0.06, 0.018, 5, 12), gold(), [0, 0.04, 0]), part(tube(0.016, 0.016, 0.2, 5), gold(), [0, -0.11, 0]), part(box(0.06, 0.02, 0.02), gold(), [0.03, -0.17, 0]), part(box(0.045, 0.02, 0.02), gold(), [0.025, -0.13, 0]))
  const star = moving(g, 0, -0.34, 0)
  star.add(part(new THREE.OctahedronGeometry(0.045), paint(0xffd25e, 1)))
  return {
    y: o.y,
    turn: 0,
    gadget: {
      update({ time, things }) {
        g.visible = things.has(o.id)
        key.rotation.set(Math.sin(time * 1.7 + o.x) * 0.15, time * 0.8, Math.sin(time * 1.3) * 0.12)
        star.rotation.y = time * 2
      },
    },
  }
}
