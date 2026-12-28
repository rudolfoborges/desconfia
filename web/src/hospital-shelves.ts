import * as THREE from 'three'
import { alone, ease, moving, type Gadget } from './gadgets'
import { airlockGadgets } from './hospital-airlock'
import { pillar } from './hospital-mummy'
import { nightDoor } from './hospital-sleepwalker'
import { ball, box, paint, part, tube } from './models'
import { dark, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Spot, Thing, ThingState } from './types'

// The dead archive: shelves on tracks, with a single aisle between them. The numbers are the ones of shelves.go.

const [FROM, SHELF, AISLE, NORTH, SOUTH] = [8, 0.6, 1.5, 1.5, 6]
/** The aisle that is open where the crank does nothing. */
const FIRST = 3
const SLIDE = 0.9
/** Everybody in an aisle has the same last name, so its initial says which one it is. */
export const initials = ['A', 'D', 'G', 'M', 'S']

export const openAisle = (things: Map<string, ThingState>) => things.get('crank')?.n || FIRST

/** How far each shelf has slid from the west side, in meters. The shelves and what is on them share it. */
const slid = Array.from({ length: initials.length + 1 }, (_, i) => (i < FIRST ? 0 : AISLE))
const goal = (i: number, aisle: number) => (i < aisle ? 0 : AISLE)

/** This person is inside the aisle that is open now. */
export function inAisle(me: Spot, things: Map<string, ThingState>) {
  const x = FROM + SHELF * openAisle(things)
  return me.f === -1 && me.x > x && me.x < x + AISLE && me.z > NORTH && me.z < SOUTH
}

export const aisleOf = (folder: string) => Number(folder.split('-')[1])

/** One shelf, with a hand wheel at each end. The server knows it twice, at the west and at the east; it is drawn once. */
export function trackShelf(w: number, h: number, d: number, g: THREE.Group): Gadget {
  const id = g.userData.id as string | undefined
  if (id?.endsWith('-e')) return { update() {} }
  const i = id ? Number(id.split('-')[1]) : g.position.x > FROM + 2 ? initials.length : 0
  const body = moving(g)
  const steel = paint(0x4f6f6a)
  for (const s of [-1, 1]) {
    const z = s * (d / 2 - 0.03)
    body.add(part(box(w, h, 0.05), steel, [0, h / 2, z]))
    for (const [k, letter] of [initials[i - 1], initials[i]].entries()) {
      if (!letter) continue
      // Seen from each end, west and east change sides.
      const plate = lettering(letter, 0.25, 0.3, { back: '#f1e6cf', front: '#a8323f' })
      plate.position.set((k ? 1 : -1) * 0.145, 1.72, z + s * 0.028)
      plate.rotation.y = s > 0 ? 0 : Math.PI
      body.add(plate)
    }
    body.add(part(new THREE.TorusGeometry(0.17, 0.018, 5, 14), iron(), [0, 1.12, z + s * 0.06]), part(ball(0.04), gold(), [0, 1.12, z + s * 0.07]))
  }
  for (let r = 0; r < 5; r++) {
    const y = 0.12 + r * 0.53
    body.add(part(box(w, 0.035, d - 0.1), iron(), [0, y, 0]))
    if (r === 4) break
    for (let k = 0; k < 9; k++) {
      const n = (k * 5 + r * 3 + i) % 9
      if (n === 7) continue
      const z = -d / 2 + 0.32 + k * 0.475
      body.add(part(box(w * 0.94, 0.27 + (n % 3) * 0.05, 0.4), paint([0x9a7046, 0x8a6238, 0xa88457][n % 3]), [0, y + 0.15 + (n % 3) * 0.025, z]))
      for (const s of [-1, 1]) body.add(part(box(0.01, 0.08, 0.17), paint(0xd9d2b8, 0.1), [s * (w * 0.47 + 0.004), y + 0.18, z]))
    }
  }
  body.add(part(box(0.05, h - 0.3, d - 0.12), steel, [0, h / 2 - 0.1, 0]))
  if (i === 0) for (const z of [-1, 1]) g.add(part(box(SHELF * 6 + AISLE, 0.02, 0.05), iron(), [(SHELF * 5 + AISLE) / 2, 0.01, z * 1.4]))
  if (!id) return { update() {} }
  return {
    update({ dt, things }) {
      const to = goal(i, openAisle(things))
      const step = (AISLE / SLIDE) * dt
      slid[i] += Math.max(-step, Math.min(step, to - slid[i]))
      body.position.x = slid[i]
    },
  }
}

/** A file that sticks out of the shelf, with the name on the tab. It goes along when the shelf slides. */
export function folder(g: THREE.Group, o: Thing): Prop {
  const aisle = aisleOf(o.id)
  const west = o.x < FROM + SHELF * aisle + AISLE / 2 // on the shelf at the west of its aisle
  const [shelf, side] = west ? [aisle - 1, 1] : [aisle, -1]
  const home = west ? 0 : AISLE
  const body = moving(g)
  const name = o.label.replace(/^a ficha de /, '')
  const card = lettering(name.replace(' ', '\n'), 0.46, 0.2, { back: '#f1e6cf', front: '#20141f' })
  card.position.set(side * 0.045, 0.06, 0)
  card.rotation.y = (side * Math.PI) / 2
  body.add(part(box(0.08, 0.34, 0.5), paint(0xd9a441, 0.12)), card)
  return { turn: 0, y: 1.32, gadget: { update: () => void (body.position.x = (slid[shelf] ?? home) - home) } }
}

/** The crank that moves two tons of paper, and the sign of what is open. */
export function crank(g: THREE.Group): Prop {
  g.add(part(box(0.62, 0.05, 0.4), iron(), [0, 0.025, 0]), part(box(0.34, 1.05, 0.22), dark(), [0, 0.54, 0]), part(tube(0.05, 0.05, 0.16, 8), iron(), [0, 1.08, 0.16], [Math.PI / 2, 0, 0]))
  const wheel = moving(g, 0, 1.08, 0.24)
  wheel.add(part(new THREE.TorusGeometry(0.24, 0.026, 6, 18), gold()), part(box(0.46, 0.035, 0.025), gold()), part(box(0.035, 0.46, 0.025), gold()), part(tube(0.022, 0.022, 0.14, 6), ink(), [0.22, 0, 0.08], [Math.PI / 2, 0, 0]))
  g.add(part(box(0.78, 0.24, 0.05), dark(), [0, 1.56, 0]))
  const lamps = initials.map((letter, i) => {
    const on = moving(g, -0.3 + i * 0.15, 1.56, 0.03)
    const [dim, lit] = [alone(on, lettering(letter, 0.13, 0.17, { back: '#3a2024', front: '#8a7a6a' })), alone(on, lettering(letter, 0.13, 0.17, { back: '#eab13c', front: '#20141f' }))]
    return { dim, lit }
  })
  let turn = 0
  return {
    turn: Math.PI,
    y: 0,
    gadget: {
      update({ dt, things }) {
        const now = openAisle(things)
        lamps.forEach((l, i) => {
          l.lit.visible = i + 1 === now
          l.dim.visible = !l.lit.visible
        })
        turn = ease(turn, now * 2.4, dt * 5)
        wheel.rotation.z = turn
      },
    },
  }
}

export const hospitalGadgets: Record<string, (w: number, h: number, d: number, g: THREE.Group) => Gadget> = { 'track-shelf': trackShelf, ...airlockGadgets, 'night-door': nightDoor, pillar }
