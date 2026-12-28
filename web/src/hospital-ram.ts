import * as THREE from 'three'
import { piece } from './assets'
import { ease, moving } from './gadgets'
import { hospitalFurniture } from './hospital-furniture'
import { box, paint, part, tube } from './models'
import { blob, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Spot, Thing } from './types'

// The gurney that breaks the door of the basement, and what is always in its way. The rules are in ram.go.

/** The gurney only rolls along x, at this z: ramLane, in ram.go. */
export const LANE = 10.92
/** Where somebody lying down has the eyes: over the front end, looking at the door. */
export const LYING = { ahead: 0.72, y: 1.12, top: 0.74, feet: 0.86 }
/** Half of the gurney, less what a body leans into it to push. */
const [HALF, HALF_WIDE] = [0.95, 0.36]

/** Nobody walks through the gurney, but whoever pushes leans into it: that is how the server knows. */
export function aroundRam(p: Spot, ram: { x: number; z: number }, body: number): Spot {
  const [dx, dz] = [p.x - ram.x, p.z - ram.z]
  const [ox, oz] = [HALF - Math.abs(dx), HALF_WIDE + body - Math.abs(dz)]
  if (ox <= 0 || oz <= 0) return p
  return ox < oz ? { ...p, x: p.x + Math.sign(dx || 1) * ox } : { ...p, z: p.z + Math.sign(dz || 1) * oz }
}

export function gurney(g: THREE.Group): Prop {
  const body = moving(g)
  body.add(piece('gurney'))
  // The bucket on the front is the helmet of the gurney, not of the patient.
  const front = new THREE.Group()
  front.position.set(-1.08, 0.62, 0)
  front.rotation.z = Math.PI / 2
  front.add(part(tube(0.17, 0.24, 0.32, 10), iron()), part(new THREE.TorusGeometry(0.24, 0.018, 5, 14), paint(0xa8323f, 0.15), [0, -0.15, 0], [Math.PI / 2, 0, 0]))
  body.add(front)
  for (const s of [-1, 1]) {
    body.add(part(tube(0.02, 0.02, 0.62, 6), paint(0x8b949c), [1.02, 0.86, 0], [Math.PI / 2, 0, 0]), part(tube(0.018, 0.018, 0.3, 6), paint(0x8b949c), [0.97, 0.73, s * 0.3], [0, 0, -0.35]))
    // In front, it fits between the two straps.
    const [wide, x] = s > 0 ? [0.56, -0.1] : [0.86, 0.1]
    const plate = lettering('Sem freio.\nSem convênio.', wide, 0.2, { back: '#eab13c', front: '#20141f' })
    plate.position.set(x, 0.5, s * 0.386)
    plate.rotation.y = s > 0 ? 0 : Math.PI
    body.add(plate)
  }
  let [jolt, was, pitch] = [0, { x: g.position.x, y: g.position.y }, 0]
  return {
    turn: 0,
    y: 0,
    roams: true,
    quick: true,
    gadget: {
      startle: () => (jolt = 1),
      update({ dt, time }) {
        const [dx, dy] = [g.position.x - was.x, g.position.y - was.y]
        was = { x: g.position.x, y: g.position.y }
        const speed = Math.abs(dx) / Math.max(dt, 0.001)
        pitch = ease(pitch, speed > 0.5 && Math.abs(dy) < 0.5 ? Math.atan2(dy, dx > 0 ? dx : -dx) * (dx > 0 ? 1 : -1) : 0, dt * 8)
        jolt = Math.max(0, jolt - dt * 2.4)
        const rattle = Math.min(1, speed / 4)
        body.rotation.z = pitch - Math.sin(jolt * 9) * jolt * 0.16
        body.position.y = Math.abs(Math.sin(time * 31)) * 0.012 * rattle + Math.abs(Math.sin(jolt * 9)) * jolt * 0.08
        body.rotation.y = Math.sin(time * 23) * 0.012 * rattle
      },
    },
  }
}

const junk: ((g: THREE.Object3D) => void)[] = [
  (g) => {
    const steel = paint(0x8b949c)
    g.add(part(tube(0.018, 0.018, 1.8, 5), steel, [0, 0.9, 0]), part(box(0.4, 0.02, 0.02), steel, [0, 1.8, 0]), part(box(0.5, 0.03, 0.05), steel, [0, 0.05, 0]), part(box(0.05, 0.03, 0.5), steel, [0, 0.05, 0]), part(box(0.16, 0.26, 0.06), paint(0xeab13c, 0.45), [0.17, 1.62, 0]), part(tube(0.008, 0.008, 0.8, 4), paint(0xeab13c, 0.3), [0.17, 1.1, 0]))
  },
  (g) => {
    g.add(part(tube(0.2, 0.15, 0.32, 10), paint(0x4f8fae, 0.15), [0, 0.16, 0]), part(tube(0.18, 0.18, 0.02, 10), paint(0x9fd0c4, 0.3), [0, 0.28, 0]), part(tube(0.015, 0.015, 1.2, 5), paint(0xb08a5a), [0.05, 0.72, 0], [0.12, 0, -0.16]))
    for (let i = 0; i < 7; i++) g.add(part(tube(0.018, 0.012, 0.24, 4), paint(0xd9d2b8), [Math.cos(i * 0.9) * 0.06, 0.24, Math.sin(i * 0.9) * 0.06], [Math.sin(i * 0.9) * 0.4, 0, Math.cos(i * 0.9) * -0.4]))
  },
  (g) => hospitalFurniture.wheelchair(0.68, 0.95, 0.72, g as THREE.Group),
  (g) => {
    g.add(part(tube(0.2, 0.15, 0.3, 9), paint(0x9a5a3a), [0, 0.15, 0]), part(tube(0.18, 0.18, 0.02, 9), ink(), [0, 0.3, 0]))
    for (let i = 0; i < 7; i++) {
      const leaf = part(new THREE.ConeGeometry(0.075, 0.62 - (i % 3) * 0.1, 4), paint(i % 2 ? 0x6f7a3a : 0x5a6b34, 0.1), [Math.cos(i * 0.9) * 0.13, 0.56, Math.sin(i * 0.9) * 0.13], [Math.sin(i * 0.9) * 0.5, 0, Math.cos(i * 0.9) * -0.5])
      leaf.scale.z = 0.3
      g.add(leaf)
    }
    blob(g, 0x7d4a2c, 0.26, 0.02, 0.12, 0.06, 0.02, 0.05) // a leaf that gave up
  },
]

/** The drip, the bucket, the wheelchair and the plant: whoever leaves them there is long dead. */
export function clutter(g: THREE.Group, o: Thing): Prop {
  const body = moving(g)
  junk[Number(o.id.split('-')[1]) % junk.length](body)
  const mark = moving(g, 0, 2.02, 0)
  mark.add(part(new THREE.ConeGeometry(0.09, 0.2, 4), paint(0xff5a3c, 0.9), [0, 0, 0], [Math.PI, 0, 0]))
  let was = g.position.z
  let tip = 0
  return {
    turn: 0,
    y: 0,
    roams: true,
    gadget: {
      update({ dt, time, things, done }) {
        const speed = (g.position.z - was) / Math.max(dt, 0.001)
        was = g.position.z
        tip = ease(tip, Math.max(-0.5, Math.min(0.5, speed * 0.16)), dt * 9)
        body.rotation.x = tip + Math.sin(time * 9) * tip * 0.3
        // The mark is over what still has to leave the lane.
        const at = things.get(o.id)
        mark.visible = !done.has('ram') && !!at && Math.abs(at.z - LANE) < 0.2
        mark.position.y = 2.02 + Math.sin(time * 5) * 0.06
      },
    },
  }
}
