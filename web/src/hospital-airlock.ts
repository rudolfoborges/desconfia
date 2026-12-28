import * as THREE from 'three'
import { alone, ease, moving, type Gadget } from './gadgets'
import { hospitalFurniture, skeleton } from './hospital-furniture'
import { ball, box, paint, part, tube } from './models'
import { gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { PlayerState, Spot, Thing, ThingState } from './types'

// The airlock of the closed wing. The rules are in airlock.go.

/** The bracelets: whoever has the same one cannot be left alone with the other. The shape is for who does not tell the colours apart. */
export const bracelets = [
  { name: '', tint: 0xf1e6cf, shape: '' },
  { name: 'vermelha', tint: 0xff4a4a, shape: '●' },
  { name: 'amarela', tint: 0xffd23c, shape: '▲' },
  { name: 'azul', tint: 0x4fa0ff, shape: '■' },
]

const HIGH = 2.3

export interface Passenger {
  name: string
  pair: number
  east: boolean
  own: boolean
}

export interface Crossing {
  left: number
  room: number
  busy: boolean
  /** Which door is open: false is the side where everybody starts. */
  east: boolean
  list: Passenger[]
}

const door = (n = 0) => ({ run: !!(n & 1), busy: !!(n & 2), east: !!(n & 4) })
const chair = (n: number) => ({ on: n > 0, pair: (n - 1) & 3, east: !!((n - 1) & 4), by: (n - 1) >> 3 })

/** What the number of a wheelchair says. `on` is being on the list of this crossing. */
export const chairState = (t?: ThingState) => chair(t?.n ?? 0)

/** The crossing that is going on, or undefined. */
export function crossing(pieces: Map<string, ThingState>, players: PlayerState[], you: number): Crossing | undefined {
  const t = pieces.get('airlock')
  const { run, busy, east } = door(t?.n)
  if (!t || !run) return
  const list: Passenger[] = []
  for (const p of players) {
    const s = pieces.get(`pass-${p.id}`)
    if (s) list.push({ name: p.id === you ? 'Você' : p.name, pair: s.n, east: !!s.x, own: p.id === you })
  }
  for (const [i, name] of ['Ivone', 'Juarez'].entries()) {
    const s = chairState(pieces.get(`chair-${i}`))
    if (s.on) list.push({ name, pair: s.pair, east: s.east, own: false })
  }
  return { left: t.x, room: t.z, busy, east, list }
}

/** The bracelet of this person, or 0. */
export const braceletOf = (id: number, pieces: Map<string, ThingState>) => pieces.get(`pass-${id}`)?.n ?? 0

export const pushing = (id: string, you: number, pieces: Map<string, ThingState>) => chairState(pieces.get(id)).by === you

/** This person is inside, where the lever is. */
export const inAirlock = (me: Spot) => me.f === 2 && me.x > 23.4 && me.x < 25.93 && me.z > 2.95 && me.z < 4.55

const pane = () => new THREE.MeshLambertMaterial({ color: 0x9fd0c4, transparent: true, opacity: 0.2, depthWrite: false })
let glass: THREE.MeshLambertMaterial | undefined

/** One side of the airlock. It is only there in the plot that uses it. */
function airlockGlass(w: number, _h: number, d: number, g: THREE.Group): Gadget {
  glass ??= pane()
  const body = moving(g)
  body.add(part(box(w, HIGH, 0.03), glass, [0, HIGH / 2, 0]))
  for (let i = 0; i <= 3; i++) body.add(part(box(0.05, HIGH, d), iron(), [-w / 2 + (w / 3) * i, HIGH / 2, 0]))
  for (const y of [0.04, 1.02, HIGH]) body.add(part(box(w, 0.06, d), iron(), [0, y, 0]))
  const plate = lettering('Ala fechada: um germe por vez', 1.3, 0.2, { back: '#eab13c', front: '#20141f' })
  const south = g.position.z > 3.5
  plate.position.set(0, 1.75, south ? 0.06 : -0.06)
  plate.rotation.y = south ? 0 : Math.PI
  body.add(plate)
  return { update: ({ things }) => void (body.visible = things.has('airlock')) }
}

/** It goes up to open. The one to the south is the seal of the other way in. */
function airlockDoor(w: number, h: number, d: number, g: THREE.Group): Gadget {
  glass ??= pane()
  const id = g.userData.id as string
  const across = d > w // it closes a way along x
  const wide = Math.max(w, d)
  const frame = moving(g)
  const leaf = moving(g)
  for (const o of [frame, leaf]) if (across) o.rotation.y = Math.PI / 2
  const seal = id === 'airlock-s'
  if (!seal && id === 'airlock-w') for (const s of [-1, 1]) frame.add(part(box(0.09, h + 0.5, 0.13), iron(), [s * (wide / 2 + 0.03), (h + 0.5) / 2, 0]))
  frame.add(part(box(wide + 0.15, 0.3, 0.16), paint(0xeab13c, 0.1), [0, h + 0.16, 0]))
  const lamps = [paint(0x3a2024), paint(0xff3b30, 1.6), paint(0x5fc98f, 1.4)].map((m) => alone(frame, ...[-1, 1].map((s) => part(ball(0.07), m, [wide * 0.36, h + 0.16, s * 0.09]))))
  leaf.add(part(box(wide, h, 0.03), seal ? paint(0x6d7772) : glass, [0, h / 2, 0]))
  for (const y of [0.05, h / 2, h - 0.03]) leaf.add(part(box(wide, 0.09, 0.05), iron(), [0, y, 0]))
  for (const s of [-1, 1]) {
    const plate = lettering(seal ? 'Lacrado' : 'Aguarde.\nRespire menos.', wide * 0.6, 0.3, { back: '#a8323f', front: '#ffffff' })
    plate.position.set(0, h * 0.7, s * 0.03)
    plate.rotation.y = s > 0 ? 0 : Math.PI
    leaf.add(plate)
  }
  let up = 1
  return {
    update({ dt, things }) {
      const t = things.get('airlock')
      frame.visible = leaf.visible = !!t
      if (!t) return
      const { run, busy, east } = door(t.n)
      const open = !run || !busy && !seal && east === (id === 'airlock-e')
      up = ease(up, open ? 1 : 0, dt * 7)
      leaf.position.y = up * (h - 0.1)
      leaf.scale.y = 1 - up * 0.88 // it folds into the box over the door
      lamps.forEach((l, i) => (l.visible = i === (!run ? 0 : open ? 2 : 1)))
    },
  }
}

export const airlockGadgets: Record<string, (w: number, h: number, d: number, g: THREE.Group) => Gadget> = { 'airlock-glass': airlockGlass, 'airlock-door': airlockDoor }

/** The button outside, with what is left of the time as a bar over the glass. */
export function airlockButton(g: THREE.Group): Prop {
  g.add(part(box(0.3, 0.36, 0.08), paint(0xeab13c, 0.1), [0, 0, 0]))
  const cap = moving(g, 0, -0.02, 0.05)
  const [ready, off] = [paint(0x5fc98f, 1.3), paint(0x7d2a34, 0.2)].map((m) => alone(cap, part(tube(0.09, 0.1, 0.06, 12), m, [0, 0, 0], [Math.PI / 2, 0, 0])))
  const label = lettering('Começar', 0.24, 0.07, { back: '#20141f', front: '#eab13c' })
  label.position.set(0, 0.13, 0.043)
  g.add(label)
  const clock = moving(g, -0.4, 1.42, -0.1)
  clock.add(part(box(1.6, 0.24, 0.05), ink()))
  const bar = moving(clock, 0, 0, 0.032)
  const [calm, late] = [paint(0x5fc98f, 1.2), paint(0xff3b30, 1.6)].map((m) => alone(bar, part(box(1.5, 0.14, 0.01), m)))
  let whole = 1
  return {
    turn: 0,
    y: 1.2,
    gadget: {
      update({ things, done, time }) {
        const t = things.get('airlock')
        const { run } = door(t?.n)
        const left = run ? t!.x : 0
        whole = run ? Math.max(whole, left) : 1
        off.visible = run || done.has('quarantine')
        ready.visible = !off.visible
        bar.visible = run
        bar.scale.x = Math.max(0.001, left / whole)
        bar.position.x = (bar.scale.x - 1) * 0.75
        late.visible = left < 15 && Math.sin(time * 9) > 0
        calm.visible = !late.visible
      },
    },
  }
}

export function airlockLever(g: THREE.Group): Prop {
  g.add(part(box(0.24, 0.4, 0.06), iron(), [0, 0, 0.03]), part(box(0.05, 0.3, 0.02), ink(), [0, 0, 0.065]))
  const arm = moving(g, 0, 0, 0.05)
  arm.add(part(tube(0.02, 0.02, 0.34, 6), gold(), [0, 0, 0.16], [Math.PI / 2, 0, 0]), part(ball(0.055), paint(0xa8323f, 0.35), [0, 0, 0.34]))
  const label = lettering('Trocar de porta', 0.5, 0.12, { back: '#eab13c', front: '#20141f' })
  label.position.set(0, 0.34, 0.05)
  g.add(label)
  let tilt = -0.5
  return {
    turn: 0,
    y: 1.2,
    gadget: {
      update({ dt, things }) {
        const { busy, east } = door(things.get('airlock')?.n)
        tilt = ease(tilt, east !== busy ? 0.6 : -0.6, dt * 7)
        arm.rotation.x = tilt
      },
    },
  }
}

/** A skeleton in a wheelchair, with a bracelet of its own. */
export function quarantineChair(g: THREE.Group, o: Thing): Prop {
  const body = moving(g)
  hospitalFurniture.wheelchair(0.68, 0.95, 0.72, body as THREE.Group)
  const who = skeleton(o.id.endsWith('0') ? 'raised' : 'reading')
  who.position.set(0, 0.46, 0.04)
  who.userData.moves = true
  body.add(who)
  const bands = bracelets.slice(1).map(({ tint }) => alone(body, part(new THREE.TorusGeometry(0.24, 0.045, 6, 18), paint(tint, 0.9), [0, 0.86, -0.01], [Math.PI / 2, 0, 0])))
  let was = { x: g.position.x, z: g.position.z }
  return {
    turn: Math.PI,
    y: 0,
    roams: true,
    gadget: {
      update({ time, things }) {
        const { on, pair } = chairState(things.get(o.id))
        bands.forEach((b, i) => (b.visible = on && pair === i + 1))
        const moved = Math.hypot(g.position.x - was.x, g.position.z - was.z) > 0.004
        was = { x: g.position.x, z: g.position.z }
        // The front of the piece is +z, and who pushes it looks at -z.
        body.rotation.y = Math.PI
        body.position.y = moved ? Math.abs(Math.sin(time * 27)) * 0.015 : 0
        who.rotation.z = Math.sin(time * (moved ? 13 : 1.3)) * (moved ? 0.09 : 0.03)
      },
    },
  }
}
