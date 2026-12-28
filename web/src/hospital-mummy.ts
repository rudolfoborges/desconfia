import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { alone, moving, type Gadget } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, ink } from './props'
import type { Prop } from './scenarios'
import type { Thing, ThingState } from './types'

// The mummy and the columns that its bandages went around. The rules are in mummy.go.

type Pieces = Map<string, ThingState>

export const bandages = [
  { name: 'branca', tint: 0xf4efe0 },
  { name: 'rosa', tint: 0xff7fae },
  { name: 'verde', tint: 0x62d69a },
]

/** The same as bandageFull, in mummy.go. */
const FULL = 0.92
/** The turns on a column: the lowest one, and how far apart they are. */
const [LOW, GAP] = [0.8, 0.27]
const UP = new THREE.Vector3(0, 1, 0)

interface Wrap { end: number; pillar: number; north: boolean }

/** All the turns that are left, in the order they were made. */
function wrapsOf(things: Pieces) {
  const list: Wrap[] = []
  for (let i = 0; ; i++) {
    const t = things.get(`wrap-${i}`)
    if (!t) return list
    list.push({ end: t.n >> 1, pillar: t.x, north: !!(t.n & 1) })
  }
}

const holder = (t?: ThingState) => (t ? t.n >> 3 : 0)

/** Who has this end in the hand, or 0. */
export const holderOf = (id: string, pieces: Pieces) => holder(pieces.get(id))

/** The end that this person has in the hand. */
export function endOf(you: number, pieces: Pieces) {
  for (const t of pieces.values()) if (t.id.startsWith('bandage-') && holder(t) === you) return t
}

/** How much of a turn around the column is done, from 0 to 1. */
export const turnDone = (t: ThingState) => (t.n & 7 ? Math.min(1, Math.abs(t.yaw) / FULL) : 0)

let shapes: { ring: THREE.BufferGeometry; arrows: THREE.BufferGeometry; ribbon: THREE.BufferGeometry } | undefined
/** Built once, for all the columns of all the matches. */
function bandShapes() {
  if (shapes) return shapes
  const layer = (r: number, h: number, y: number) => new THREE.CylinderGeometry(r, r, h, 16).toNonIndexed().translate(0, y, 0)
  const arrows: THREE.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    // They point to where the angle grows: from north to west.
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(-Math.cos(a), 0, Math.sin(a)))
    const [x, z] = [-Math.sin(a) * 0.37, -Math.cos(a) * 0.37]
    arrows.push(new THREE.ConeGeometry(0.085, 0.16, 4).toNonIndexed().applyQuaternion(turn).translate(x, 0, z))
  }
  return (shapes = {
    ring: mergeGeometries([layer(0.33, 0.13, 0), layer(0.35, 0.05, 0.055), layer(0.345, 0.05, -0.05)]),
    arrows: mergeGeometries(arrows),
    ribbon: new THREE.BoxGeometry(0.02, 0.13, 1),
  })
}

/** A column with the turns that go around it, and the bandage that runs from it to whoever holds the end. */
export function pillar(w: number, h: number, _d: number, g: THREE.Group): Gadget {
  const id = g.userData.id as string
  const n = Number(id.split('-')[1])
  g.add(part(box(w, h, w), paint(0x7f8c86)), part(box(w + 0.12, 0.22, w + 0.12), paint(0x59625e), [0, 0.11, 0]), part(box(w + 0.12, 0.16, w + 0.12), paint(0x59625e), [0, h - 0.1, 0]))
  g.children[0].position.y = h / 2
  const { ring, arrows, ribbon } = bandShapes()
  const mats = bandages.map((b) => paint(b.tint, 0.35))
  const bands: { ring: THREE.Mesh; arrows: THREE.Mesh }[] = []
  let ribbons: THREE.Mesh[] | undefined
  const [from, to] = [new THREE.Vector3(), new THREE.Vector3()]
  return {
    update({ time, things, doors }) {
      g.visible = !doors.includes(id)
      if (!g.visible) return
      if (!ribbons) {
        ribbons = mats.map((m) => new THREE.Mesh(ribbon, m))
        g.add(...ribbons)
      }
      for (const r of ribbons) r.visible = false
      const all = wrapsOf(things)
      const here = all.filter((v) => v.pillar === n)
      while (bands.length < here.length) {
        const band = { ring: new THREE.Mesh(ring, mats[0]), arrows: new THREE.Mesh(arrows, paint(0x20141f, 0.1)) }
        band.ring.add(band.arrows)
        g.add(band.ring)
        bands.push(band)
      }
      bands.forEach((band, i) => {
        const v = here[i]
        band.ring.visible = !!v
        if (!v) return
        const top = i === here.length - 1
        const last = !all.slice(all.indexOf(v) + 1).some((o) => o.end === v.end)
        const y = LOW + i * GAP
        band.ring.material = mats[v.end]
        band.ring.position.y = y
        // Only the one on top comes off, and only when it is also the last of its colour.
        const free = top && last
        band.ring.scale.setScalar(free ? 1.06 + Math.sin(time * 5) * 0.03 : 1)
        band.arrows.visible = free
        // It comes off the opposite way it went around.
        band.arrows.rotation.set(v.north ? Math.PI : 0, time * 1.5, 0)
        const end = things.get(`bandage-${v.end}`)
        if (!last || !end) return
        const strip = ribbons![v.end]
        from.set(0, y, 0)
        to.set(end.x - g.position.x, holder(end) ? 1.02 : 0.06, end.z - g.position.z)
        const long = from.distanceTo(to)
        strip.visible = end.f === 2
        strip.position.copy(from).add(to).multiplyScalar(0.5)
        strip.lookAt(to.clone().add(g.position).setY(to.y + (g.parent?.position.y ?? 0)))
        strip.scale.z = long
      })
    },
  }
}

/** A loose end on the floor. In a hand, there is only the bandage. */
export function bandageEnd(g: THREE.Group, o: Thing): Prop {
  const { tint } = bandages[Number(o.id.split('-')[1])]
  const roll = moving(g)
  roll.add(part(tube(0.15, 0.15, 0.16, 14), paint(tint, 0.4), [0, 0.15, 0], [Math.PI / 2, 0, 0]), part(tube(0.05, 0.05, 0.17, 9), ink(), [0, 0.15, 0], [Math.PI / 2, 0, 0]), part(box(0.34, 0.014, 0.14), paint(tint, 0.4), [0.16, 0.012, 0]))
  const star = moving(g, 0, 0.6, 0)
  star.add(part(new THREE.OctahedronGeometry(0.085), paint(tint, 1)))
  return {
    turn: 0,
    y: 0,
    roams: true,
    gadget: {
      update({ time, things, done }) {
        const t = things.get(o.id)
        roll.visible = star.visible = !!t && !holder(t) && !done.has('mummy')
        star.position.y = 0.55 + Math.sin(time * 3) * 0.05
        star.rotation.y = time * 2
      },
    },
  }
}

/** The oldest patient of the house, lying along x with the head to -x. It gets thinner with each turn, and in the end there was nobody inside. */
export function mummy(g: THREE.Group): Prop {
  const body = moving(g)
  const cloth = () => paint(0xe9e2cb, 0.14)
  const seam = () => paint(0xb9ae8c, 0.1)
  const long = part(ball(1, 2), cloth(), [0.05, 0.2, 0])
  long.scale.set(0.78, 0.2, 0.27)
  body.add(long)
  for (const s of [-1, 1]) body.add(part(tube(0.07, 0.11, 0.6, 9), cloth(), [0.78, 0.15, s * 0.1], [0, 0, Math.PI / 2 + 0.05]), part(ball(0.1, 1), cloth(), [1.05, 0.2, s * 0.1]))
  for (let i = 0; i < 8; i++) body.add(part(new THREE.TorusGeometry(0.235 - Math.abs(i - 3.5) * 0.017, 0.012, 4, 18), seam(), [-0.42 + i * 0.13, 0.2, 0], [0, Math.PI / 2 + (i % 2 ? 0.18 : -0.18), 0]))
  const head = moving(body, -0.86, 0.22, 0)
  blob(head, 0xe9e2cb, 0, 0, 0, 0.2, 0.18, 0.17, 0.14)
  for (const r of [-0.35, 0.05, 0.4]) head.add(part(new THREE.TorusGeometry(0.182, 0.011, 4, 16), seam(), [r * 0.1, 0, 0], [0, Math.PI / 2 + r, 0]))
  const eyes = moving(head)
  eyes.add(...[-1, 1].flatMap((s) => [part(ball(0.045, 1), paint(0xffffff, 0.6), [-0.02, 0.155, s * 0.07]), part(ball(0.02, 1), ink(), [-0.02, 0.196, s * 0.07])]))
  const arms = [-1, 1].map((s) => {
    const arm = moving(body, -0.42, 0.3, s * 0.2)
    arm.add(part(tube(0.055, 0.065, 0.55, 8), cloth(), [0.26, 0.03, 0], [0, 0, Math.PI / 2]), part(ball(0.075, 1), cloth(), [0.55, 0.03, 0]))
    return arm
  })
  // Nobody inside: only the eyes and the underwear are still there.
  const ghost = alone(g, ...[-1, 1].flatMap((s) => [part(ball(0.055, 1), paint(0xffffff, 0.8), [s * 0.085, 1.12, 0]), part(ball(0.025, 1), ink(), [s * 0.085, 1.12, 0.048])]),
    part(box(0.36, 0.16, 0.24), paint(0xffffff, 0.3), [0, 0.5, 0]), ...[-1, 1].map((s) => part(box(0.165, 0.14, 0.24), paint(0xffffff, 0.3), [s * 0.097, 0.38, 0])),
    ...[[-0.1, 0.5], [0.07, 0.53], [-0.06, 0.38], [0.12, 0.4]].map(([x, y]) => part(ball(0.03, 1), paint(0xff4a6a, 0.6), [x, y, 0.115])))
  const pile = alone(g, ...[0, 1, 2, 3, 4].map((i) => part(new THREE.TorusGeometry(0.22 - i * 0.03, 0.035, 5, 14), cloth(), [i * 0.05 - 0.1, 0.03 + i * 0.05, 0.03 * i], [Math.PI / 2, 0.1 * i, 0])))
  let whole = 1
  let thin = 1
  return {
    turn: 0,
    gadget: {
      update({ dt, time, things, done }) {
        const over = done.has('mummy')
        const left = wrapsOf(things).length
        whole = Math.max(whole, left)
        body.visible = !over
        ghost.visible = pile.visible = over
        ghost.position.y = Math.sin(time * 1.3) * 0.05
        ghost.rotation.y = Math.sin(time * 0.6) * 0.7
        thin += ((left ? 0.55 + 0.45 * (left / whole) : 1) - thin) * Math.min(1, dt * 3)
        body.scale.set(1, thin * (1 + Math.sin(time * 1.4) * 0.02), thin)
        // Every now and then it raises an arm, to ask how long this will take.
        const ask = Math.max(0, Math.sin(time * 0.7) * 3 - 2)
        arms.forEach((a, i) => (a.rotation.z = i ? ask * 1.3 : Math.max(0, Math.sin(time * 0.7 + 2.4) * 3 - 2.3) * 1.2))
        head.rotation.x = Math.sin(time * 0.9) * 0.25
        eyes.scale.y = Math.sin(time * 1.7) > 0.97 ? 0.1 : 1
      },
    },
  }
}
