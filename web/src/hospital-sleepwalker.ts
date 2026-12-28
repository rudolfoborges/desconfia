import * as THREE from 'three'
import { alone, ease, moving, type Gadget } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Box, Spot } from './types'

// The patient who walks in his sleep, and the spring doors of the basement. The rules are in sleepwalker.go.

/** What the number of the patient says. */
const [WALKING, BUMPED, AWAKE, , IN_BED] = [0, 1, 2, 3, 4]
/** The gurney of the cold room: how high the mattress is. */
const BED = 0.74

const skin = () => paint(0xd9d2b8, 0.12)
const cloth = () => paint(0x8fb4c9, 0.12)
const stripe = () => paint(0x3f6484, 0.1)

/** He looks at -z, like the people. */
export function sleepwalker(g: THREE.Group): Prop {
  const body = moving(g)
  body.rotation.order = 'YXZ'
  body.add(part(box(0.42, 0.6, 0.25), cloth(), [0, 1.03, 0]), part(box(0.44, 0.16, 0.27), cloth(), [0, 0.72, 0]))
  for (const x of [-0.15, -0.05, 0.05, 0.15]) body.add(part(box(0.025, 0.61, 0.262), stripe(), [x, 1.03, 0]))
  body.add(part(tube(0.05, 0.05, 0.1, 6), skin(), [0, 1.37, 0]))
  const head = moving(body, 0, 1.42, 0)
  blob(head, 0xd9d2b8, 0, 0.13, 0, 0.15, 0.165, 0.16, 0.12)
  head.add(part(box(0.15, 0.06, 0.1), skin(), [0, 0, -0.06]), part(box(0.028, 0.03, 0.02), ink(), [0, 0.09, -0.155]))
  for (let i = 0; i < 4; i++) head.add(part(box(0.022, 0.03, 0.012), ink(), [-0.045 + i * 0.03, 0.01, -0.113]))
  // The nightcap falls to one side
  head.add(part(tube(0.165, 0.17, 0.06, 12), paint(0xf1e6cf, 0.2), [0, 0.215, 0]), part(tube(0.05, 0.15, 0.2, 9), paint(0xa8323f, 0.2), [0.02, 0.32, 0]), part(tube(0.02, 0.055, 0.26, 7), paint(0xa8323f, 0.2), [0.13, 0.37, 0.02], [0, 0, -1.7]))
  blob(head, 0xf1e6cf, 0.26, 0.33, 0.02, 0.05)
  const shut = alone(head, ...[-1, 1].map((s) => part(box(0.075, 0.016, 0.02), ink(), [s * 0.06, 0.13, -0.15], [0, 0, -s * 0.22])))
  const open = alone(head, ...[-1, 1].flatMap((s) => [part(ball(0.045, 1), paint(0xffffff, 0.4), [s * 0.06, 0.14, -0.125]), part(ball(0.02, 1), ink(), [s * 0.06, 0.14, -0.165])]))
  const arms = [-1, 1].map((s) => {
    const arm = moving(body, s * 0.25, 1.24, 0)
    arm.add(part(box(0.11, 0.11, 0.42), cloth(), [0, 0, -0.2]), part(box(0.115, 0.115, 0.03), stripe(), [0, 0, -0.4]), part(box(0.07, 0.05, 0.16), skin(), [0, 0, -0.48]))
    return arm
  })
  const mug = alone(arms[1], part(tube(0.055, 0.05, 0.12, 9), paint(0xeab13c, 0.3), [-0.04, 0.08, -0.52], [Math.PI / 2 - 1.2, 0, 0]), part(tube(0.045, 0.045, 0.01, 9), paint(0x3a2024), [-0.04, 0.135, -0.505]))
  const legs = [-1, 1].map((s) => {
    const leg = moving(body, s * 0.11, 0.66, 0)
    leg.add(part(box(0.15, 0.56, 0.17), cloth(), [0, -0.29, 0]), part(box(0.155, 0.04, 0.175), stripe(), [0, -0.5, 0]))
    // One of the slippers stayed on the way
    if (s < 0) leg.add(part(box(0.14, 0.08, 0.27), paint(0xd98fa8, 0.2), [0, -0.62, -0.05]), part(ball(0.045, 1), paint(0xffffff, 0.3), [0, -0.56, -0.13]))
    else leg.add(part(box(0.1, 0.05, 0.22), skin(), [0, -0.63, -0.04]))
    return leg
  })
  const snore = [0, 1, 2].map((i) => {
    const z = moving(g)
    for (const r of [0, Math.PI]) {
      const face = lettering('Z', 0.18 + i * 0.05, 0.18 + i * 0.05, { back: '#1f3d37', front: '#8fe0c0' })
      face.rotation.y = r
      z.add(face)
    }
    return z
  })
  const lie = new THREE.Vector3()
  let stride = 0
  return {
    turn: 0,
    y: 0,
    roams: true,
    gadget: {
      update({ dt, time, things }) {
        const n = things.get('sleeper')?.n ?? 3
        const [walks, up, bed] = [n === WALKING, n === AWAKE, n === IN_BED]
        shut.visible = !up
        open.visible = mug.visible = up
        if (walks) stride += dt * 4.4
        const swing = walks ? Math.sin(stride) * 0.42 : 0
        legs.forEach((l, i) => (l.rotation.x = ease(l.rotation.x, i ? -swing : swing, dt * 12)))
        arms.forEach((a, i) => (a.rotation.x = ease(a.rotation.x, bed ? -1.35 : up ? (i ? 0.45 + Math.sin(time * 2) * 0.3 : -1.2) : Math.sin(time * 1.7 + i) * 0.06, dt * 7)))
        head.rotation.set(bed ? 0 : up ? -0.05 : n === BUMPED ? 0.12 : 0.18 + Math.sin(time * 1.1) * 0.06, up ? Math.sin(time * 1.6) * 0.6 : n === BUMPED ? Math.sin(time * 16) * 0.35 : 0, bed ? 0 : Math.sin(time * 0.9) * 0.08)
        body.position.set(0, walks ? Math.abs(Math.sin(stride)) * 0.03 : 0, 0)
        body.rotation.set(0, 0, bed ? 0 : Math.sin(walks ? stride : time * 1.2) * 0.035)
        if (bed) {
          // On his back, along the gurney, with the head on the pillow
          const turn = -Math.PI / 2 - g.rotation.y
          body.position.copy(lie.set(0, 0, -0.82).applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn)).setY(BED + 0.13 + Math.sin(time * 1.6) * 0.012)
          body.rotation.set(Math.PI / 2, turn, 0)
        }
        snore.forEach((z, i) => {
          const t = (time * 0.45 + i / 3) % 1
          z.visible = !up
          z.position.set(Math.sin(t * 5 + i) * 0.12 + 0.1, (bed ? BED + 0.45 : 1.75) + t * 0.55, bed ? 0 : -0.05)
          z.scale.setScalar(Math.sin(t * Math.PI))
          z.rotation.y = time * 0.6 + i
        })
      },
    },
  }
}

const pane = () => new THREE.MeshLambertMaterial({ color: 0x9fd0c4, emissive: 0x9fd0c4, emissiveIntensity: 0.25 })
let glass: THREE.MeshLambertMaterial | undefined

/** Two leaves that swing and shut by themselves. They are only there in the plot of the sleepwalker. */
export function nightDoor(w: number, h: number, d: number, g: THREE.Group): Gadget {
  glass ??= pane()
  const id = g.userData.id as string
  const wide = Math.max(w, d)
  const frame = moving(g)
  if (d > w) frame.rotation.y = Math.PI / 2
  for (const s of [-1, 1]) frame.add(part(box(0.06, h, 0.14), iron(), [s * (wide / 2 - 0.02), h / 2, 0]))
  frame.add(part(box(wide, 0.08, 0.14), iron(), [0, h - 0.02, 0]))
  const leaves = [-1, 1].map((s) => {
    const leaf = moving(frame, s * (wide / 2 - 0.04), 0, 0)
    const half = wide / 2 - 0.05
    leaf.add(part(box(half, h - 0.12, 0.05), paint(0x5f8f86, 0.06), [-s * half / 2, h / 2 - 0.04, 0]), part(box(half - 0.06, 0.32, 0.056), iron(), [-s * half / 2, 0.22, 0]))
    leaf.add(part(tube(0.14, 0.14, 0.06, 14), gold(), [-s * half / 2, 1.55, 0], [Math.PI / 2, 0, 0]), part(tube(0.11, 0.11, 0.066, 14), glass!, [-s * half / 2, 1.55, 0], [Math.PI / 2, 0, 0]))
    for (const k of [-1, 1]) leaf.add(part(box(0.05, 0.3, 0.03), gold(), [-s * (half - 0.09), 1.05, k * 0.04]))
    return leaf
  })
  let [angle, speed] = [0, 0]
  return {
    update({ dt, things, doors }) {
      frame.visible = things.has('sleeper')
      if (!frame.visible) return
      // The spring goes past the middle a few times before it settles.
      const goal = doors.includes(id) ? 1.45 : 0
      const step = Math.min(dt, 0.03)
      speed += ((goal - angle) * 85 - speed * (goal ? 13 : 5.5)) * step
      angle += speed * step
      leaves.forEach((l, i) => (l.rotation.y = i ? angle : -angle))
    },
  }
}

/** The side of a door that this person can touch: its middle is inside of the box that shuts the way. The same as handle(), in sleepwalker.go. */
export function doorHandle<T extends Spot & { id: string }>(o: T, me: Spot, boxes: Box[]): T {
  const b = boxes.find((b) => b.id === o.id)
  if (!b) return o
  return b.x2 - b.x1 > b.z2 - b.z1 ? { ...o, z: o.z + Math.sign(me.z - o.z || 1) * 0.15 } : { ...o, x: o.x + Math.sign(me.x - o.x || 1) * 0.15 }
}
