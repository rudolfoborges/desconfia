import * as THREE from 'three'
import { isle } from './cruise-isle'
import { ripples } from './cruise-patterns'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { bone, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The pool full of sand, with the marks of who stopped on it, the plane that reads them and the springboard.

/** The same as in server/internal/game/sand.go. */
const [COLS, ROWS] = [6, 4]
const [WIDE, DEEP] = [5.4, 3.4]
const PLANE_TIME = 4.2

/** What just happened on the sand: main.ts writes it before the startle. */
export const splash = { x: 0, z: 0, down: true, plane: false }

const grain = (tint: number, glow = 0.12) => paint(tint, glow)

function crab(g: THREE.Object3D) {
  const red = () => paint(0xd9502f, 0.35)
  const body = part(ball(0.09), red(), [0, 0.07, 0])
  body.scale.set(1.3, 0.7, 1)
  g.add(body)
  for (const s of [-1, 1]) {
    g.add(part(tube(0.008, 0.008, 0.07, 4), red(), [s * 0.035, 0.15, 0.05]), part(ball(0.022), bone(), [s * 0.035, 0.19, 0.05]), part(ball(0.011), ink(), [s * 0.035, 0.192, 0.07]))
    g.add(part(ball(0.05), red(), [s * 0.16, 0.12, 0.08]), part(tube(0.004, 0.03, 0.08, 4), red(), [s * 0.17, 0.19, 0.09], [0, 0, s * 0.3]))
    for (let i = 0; i < 3; i++) g.add(part(tube(0.01, 0.006, 0.12, 4), red(), [s * 0.15, 0.04, -0.05 + i * 0.045], [0, 0, s * 1]))
  }
}

function plane(g: THREE.Object3D) {
  const yellow = () => paint(0xe7b53a, 0.5)
  g.add(part(tube(0.5, 0.28, 3.6, 9), yellow(), [0, 0, 0], [0, 0, -Math.PI / 2]), part(box(1.1, 0.09, 7), paint(0xd9502f, 0.5), [0.5, 0.55, 0]), part(box(1.1, 0.09, 6.4), paint(0xd9502f, 0.5), [0.5, -0.45, 0]))
  g.add(part(box(0.6, 0.07, 2), paint(0xd9502f, 0.5), [-1.7, 0.1, 0]), part(box(0.7, 0.9, 0.07), yellow(), [-1.7, 0.5, 0]), part(ball(0.32), paint(0x9fe6ee, 0.6), [0.1, 0.6, 0]))
  for (const z of [-2.4, 2.4]) g.add(part(box(0.05, 1, 0.05), iron(), [0.5, 0.05, z]))
  const spin = moving(g, 1.95, 0, 0)
  spin.add(part(box(0.06, 2.1, 0.16), ink()), part(ball(0.16), iron()))
  return spin
}

export function sand(g: THREE.Group, o: Thing): Prop {
  // A frame low enough to step over, and dunes that do not hide the marks
  for (const s of [-1, 1]) g.add(part(box(WIDE + 0.3, 0.09, 0.15), paint(0xbfd8e0), [0, 0.045, s * (DEEP / 2 + 0.07)]), part(box(0.15, 0.09, DEEP), paint(0xbfd8e0), [s * (WIDE / 2 + 0.07), 0.045, 0]))
  const floor = new THREE.PlaneGeometry(WIDE, DEEP, 22, 14).rotateX(-Math.PI / 2)
  const at = floor.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, 0.03 + Math.abs(Math.sin(at.getX(i) * 3.1) * Math.cos(at.getZ(i) * 2.7 + at.getX(i))) * 0.022)
  const uv = floor.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2)
  floor.computeVertexNormals()
  g.add(part(floor, ripples('#e3c683', '#cfae66', '#efd79c')))
  for (const [x, z, tint] of [[-2.45, -1.45, 0xf1c9c0], [2.5, 1.4, 0xf1e6cf], [2.42, -1.5, 0xf1c9c0], [-2.4, 1.5, 0xe0e6ea]]) g.add(part(ball(0.06), paint(tint, 0.3), [x, 0.06, z]))
  for (const [x, z] of [[-2.55, 0.9], [2.55, -0.7]]) g.add(part(tube(0.09, 0.07, 0.16, 8), paint(0xe0533d, 0.3), [x, 0.1, z], [0, 0, 0.3]))
  const sign = lettering('Praia particular.\nNão pare.', 0.95, 0.32, { back: '#ffffff', front: '#b23350' })
  sign.position.set(-WIDE / 2 - 0.16, 0.62, 0.9)
  sign.rotation.y = -Math.PI / 2
  g.add(sign, part(box(0.05, 0.7, 0.05), paint(0x8a5a34), [-WIDE / 2 - 0.12, 0.33, 0.9]))

  const [w, d] = [WIDE / COLS, DEEP / ROWS]
  const pits = Array.from({ length: COLS * ROWS }, (_, i) => {
    const p = moving(g, -WIDE / 2 + ((i % COLS) + 0.5) * w, 0.056, -DEEP / 2 + (Math.floor(i / COLS) + 0.5) * d)
    const hole = part(new THREE.CircleGeometry(0.3, 12).rotateX(-Math.PI / 2), grain(0x8a6532, 0.05), [0, 0.004, 0])
    const ring = part(new THREE.TorusGeometry(0.33, 0.055, 5, 14).rotateX(Math.PI / 2), grain(0xf0d79a, 0.22), [0, 0.008, 0])
    ring.scale.y = 0.6
    p.add(hole, ring)
    p.visible = false
    return p
  })
  const puffs = Array.from({ length: 10 }, (_, i) => {
    const p = moving(g, 0, 0, 0)
    p.add(part(ball(0.045 + (i % 3) * 0.015), grain(0xf0d79a, 0.3)))
    p.visible = false
    return p
  })
  const guest = moving(g, 0, 0, 0)
  crab(guest)
  guest.scale.setScalar(1.6)
  guest.visible = false
  const flyer = moving(g, 0, 0, 0)
  const blades = plane(flyer)
  flyer.visible = false
  const shore = isle(g, o)
  let [burst, flight] = [0, 0]
  let from = { x: 0, z: 0 }
  const size = pits.map(() => 0)
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle() {
        if (splash.plane) {
          flight = PLANE_TIME
          return
        }
        burst = splash.down ? 0.6 : 0.35
        from = { x: splash.x - o.x, z: splash.z - o.z }
      },
      update({ dt, time, things, done }) {
        shore(dt, time, done.has('refloat'))
        const bits = things.get(o.id)?.n ?? 0
        pits.forEach((p, i) => {
          const on = !!(bits >> i & 1)
          size[i] = ease(size[i], on ? 1 : 0, dt * 12)
          p.visible = size[i] > 0.03
          p.scale.set(size[i], 1, size[i])
        })
        burst = Math.max(0, burst - dt)
        puffs.forEach((p, i) => {
          p.visible = burst > 0
          const t = 0.6 - burst
          const a = i * 0.63
          p.position.set(from.x + Math.cos(a) * t * (0.9 + (i % 3) * 0.3), 0.1 + t * 2.4 - t * t * 5, from.z + Math.sin(a) * t * (0.9 + (i % 2) * 0.4))
        })
        const c = things.get('crab')
        guest.visible = !!c && c.f === o.f
        if (c) {
          guest.position.set(c.x - o.x + 0.16, 0.02 + Math.abs(Math.sin(time * 9)) * 0.03, c.z - o.z)
          guest.rotation.set(0, time * 0.8, Math.sin(time * 9) * 0.16)
        }
        flight = Math.max(0, flight - dt)
        flyer.visible = flight > 0
        if (flight) {
          const t = 1 - flight / PLANE_TIME
          flyer.position.set(-34 + t * 68, 8.5 + Math.sin(time * 5) * 0.3 - Math.sin(t * Math.PI) * 2.4, Math.sin(time * 1.7) * 0.7)
          flyer.rotation.set(Math.sin(time * 3) * 0.16, 0, Math.cos(t * Math.PI) * -0.16)
          blades.rotation.x = time * 40
        }
      },
    },
  }
}

export function springboard(g: THREE.Group): Prop {
  const steel = () => paint(0x8b8fa3, 0.15)
  // The ladder at the back, two feet and the board over the sand
  for (const x of [-0.22, 0.22]) g.add(part(box(0.05, 1.1, 0.05), steel(), [x, 0.55, -0.34], [0.14, 0, 0]), part(tube(0.022, 0.022, 0.75, 6), steel(), [x, 1.35, -0.26]))
  for (let i = 0; i < 3; i++) g.add(part(box(0.46, 0.04, 0.09), paint(0xc79257), [0, 0.28 + i * 0.28, -0.38 + i * 0.04]))
  g.add(part(box(0.1, 0.9, 0.1), steel(), [0, 0.45, 0.2]), part(box(0.5, 0.04, 0.3), steel(), [0, 0.02, 0.2]))
  const sign = lettering('Trampolim.\nMergulhe com os olhos', 0.62, 0.22, { back: '#23365c', front: '#eab13c' })
  sign.position.set(0, 0.72, -0.44)
  sign.rotation.y = Math.PI
  g.add(sign)
  const board = moving(g, 0, 1, -0.2)
  board.add(part(box(0.44, 0.045, 1.9), paint(0x5fb8c9, 0.2), [0, 0, 0.7]), part(box(0.44, 0.05, 0.12), paint(0xe0533d, 0.3), [0, 0.001, 1.6]))
  return {
    turn: 0,
    y: 0,
    gadget: { update: ({ time }) => void (board.rotation.x = Math.sin(time * 2.1) * 0.02) },
  }
}
