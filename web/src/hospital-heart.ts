import * as THREE from 'three'
import { piece } from './assets'
import { alone, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { PlayerState, Spot, ThingState } from './types'

// The rubber heart and the dummy that wants it back. The rules are in heart.go.

type Pieces = Map<string, ThingState>

/** What the server says it is doing. */
const [STILL, HELD, FLYING, LOOSE] = [0, 1, 2, 3]
/** The same as heartThrow, heartShort and heartAim, in heart.go. */
const [FAR, SHORT, AIM] = [8, 0.8, 0.7]
/** How fast somebody can walk with it: the hands are busy with the panic. */
export const CAREFUL = 1.7
const HOME = { x: 30.3, z: 11.87 }

export const heartOf = (pieces: Pieces) => {
  const t = pieces.get('rubber-heart')
  return t && { state: t.n & 3, who: t.n >> 2, panic: t.yaw, x: t.x, z: t.z, f: t.f }
}
/** Who has it in the hands, or 0. */
export const heartHolder = (pieces: Pieces) => {
  const t = pieces.get('rubber-heart')
  return t && (t.n & 3) === HELD ? t.n >> 2 : 0
}
/** It can be taken from where it is. */
export const heartFree = (pieces: Pieces) => {
  const t = pieces.get('rubber-heart')
  return !!t && ((t.n & 3) === STILL || (t.n & 3) === LOOSE)
}

/** Who would get it if this person threw it now. The same as throwHeart, in heart.go. */
export function receiver(me: Spot, yaw: number, you: number, players: PlayerState[], clear: (to: Spot) => boolean) {
  let best: PlayerState | undefined
  let least = AIM
  for (const p of players) {
    if (p.id === you || !p.on || p.f !== me.f || p.hide || p.closet) continue
    const d = Math.hypot(p.x - me.x, p.z - me.z)
    const turn = Math.atan2(me.x - p.x, me.z - p.z) - yaw
    const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))
    if (d > SHORT && d <= FAR && off < least && clear(p)) [best, least] = [p, off]
  }
  return best
}

/** From this screen: where it left from, and for how long it has been in the air. */
const flight = { from: { x: 0, y: 0, z: 0 }, age: 0, time: 1 }
export function throwFrom(at: Spot, seconds: number) {
  Object.assign(flight, { from: { x: at.x, y: 1.1, z: at.z }, age: 0, time: Math.max(0.1, seconds) })
}

/** Beats per second. */
export const pulse = (panic: number) => 1.3 + panic * 5

/** A heart with a face, that is not enjoying this. */
export function heartModel(g: THREE.Object3D) {
  const red = () => paint(0xe0304a, 0.4)
  for (const s of [-1, 1]) {
    const lobe = part(ball(0.12, 2), red(), [s * 0.075, 0.235, 0])
    lobe.scale.set(1, 1, 0.85)
    g.add(lobe)
  }
  const point = part(new THREE.ConeGeometry(0.175, 0.24, 10), red(), [0, 0.1, 0], [Math.PI, 0, 0])
  point.scale.z = 0.72
  g.add(point)
  g.add(part(tube(0.035, 0.04, 0.12, 7), paint(0x4f8fae, 0.35), [0.05, 0.36, 0], [0, 0, -0.3]), part(tube(0.03, 0.035, 0.1, 7), paint(0xff8fa0, 0.35), [-0.05, 0.355, 0], [0, 0, 0.35]))
  for (const s of [-1, 1]) g.add(part(ball(0.042, 1), paint(0xffffff, 0.7), [s * 0.055, 0.225, 0.1]), part(ball(0.02, 1), ink(), [s * 0.052, 0.222, 0.138]))
  g.add(part(ball(0.026, 1), ink(), [0, 0.145, 0.115]))
}

/** Where it is when nobody has it in the hands. */
export function rubberHeart(g: THREE.Group): Prop {
  const level = moving(g) // what the walk turns, this turns back
  const body = moving(level)
  heartModel(body)
  const star = moving(level, 0, 0.62, 0)
  star.add(part(new THREE.OctahedronGeometry(0.06), paint(0xffd25e, 1)))
  return {
    y: 0,
    turn: 0,
    roams: true,
    gadget: {
      update({ dt, time, things, done }) {
        const h = heartOf(things)
        body.visible = !!h && h.state !== HELD && !done.has('heart')
        star.visible = body.visible && h!.state === STILL
        if (!h || !body.visible) return
        level.rotation.y = -g.rotation.y
        body.rotation.z = 0
        body.position.set(0, 0, 0)
        const beat = 1 + Math.max(0, Math.sin(time * Math.PI * 2 * 1.3)) ** 3 * 0.12
        body.scale.setScalar(1.15 * beat)
        if (h.state === FLYING) {
          flight.age = Math.min(flight.time, flight.age + dt)
          const s = flight.age / flight.time
          body.position.set(flight.from.x + (h.x - flight.from.x) * s - g.position.x, 1.1 + Math.sin(s * Math.PI) * 0.55, flight.from.z + (h.z - flight.from.z) * s - g.position.z)
          body.rotation.z = s * Math.PI * 4
        } else if (h.state === LOOSE) {
          const s = (time * 2.4) % 1
          body.position.y = Math.sin(s * Math.PI) * 0.55
          body.scale.y *= 1 - Math.max(0, 0.12 - Math.min(s, 1 - s)) * 3 // it gets flat on the floor
          body.rotation.y = time * 6
        } else {
          const home = Math.hypot(h.x - HOME.x, h.z - HOME.z) < 0.3
          body.position.y = home ? 0.52 : 0
          body.rotation.y = -Math.PI / 2 + Math.sin(time * 0.9) * 0.3
        }
        star.position.y = body.position.y + 0.62 + Math.sin(time * 3) * 0.04
        star.rotation.y = time * 2
      },
    },
  }
}

/** The practice dummy, on a stand, with a hole of the right shape. The drawer where the heart lives is at the other end of the floor. */
export function heartDummy(g: THREE.Group, o: Spot): Prop {
  // The one from the operating room, on its feet. It lies along x with the face up, so it has to be turned.
  const small = 0.75
  const upright = (o: THREE.Object3D) => {
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)))
    o.scale.setScalar(small)
    return o
  }
  const body = upright(piece('training-dummy'))
  body.position.y = 0.77
  g.add(body, part(tube(0.34, 0.38, 0.06, 14), iron(), [0, 0.03, 0]), part(tube(0.03, 0.03, 1.1, 8), iron(), [0, 0.6, -0.03]))
  // The empty place
  for (const s of [-1, 1]) g.add(part(tube(0.075, 0.075, 0.03, 12), ink(), [s * 0.05 + 0.04, 1.23, 0.13], [Math.PI / 2, 0, 0]))
  g.add(part(new THREE.ConeGeometry(0.115, 0.16, 3), ink(), [0.04, 1.13, 0.12], [Math.PI, 0, 0]))
  const [skull, nose] = ['head', 'nose'].map((name) => piece('training-dummy', name))
  const neck = skull.position.clone()
  const head = moving(g, 0, body.position.y - neck.x * small, neck.y * small)
  for (const o of [skull, nose]) {
    const { x, y, z } = o.position.clone().sub(neck).multiplyScalar(small)
    upright(o).position.set(-z, -x, y)
    head.add(o)
  }
  // The eyes and the mouth are holes: sad, there are only the brows.
  const sad = alone(head, ...[-1, 1].map((s) => part(box(0.075, 0.014, 0.02), ink(), [s * 0.066, 0.092, 0.135], [-0.5, 0, s * -0.4])))
  const happy = alone(head, ...[-1, 1].flatMap((s) => [part(ball(0.04, 1), paint(0xffffff, 0.6), [s * 0.064, 0.03, 0.145]), part(ball(0.018, 1), ink(), [s * 0.064, 0.03, 0.182]), part(ball(0.032, 1), paint(0xff8fa0, 0.5), [s * 0.105, -0.05, 0.118])]),
    part(new THREE.TorusGeometry(0.05, 0.012, 4, 9, Math.PI), ink(), [0, -0.075, 0.148], [0.3, 0, Math.PI]))
  const heart = moving(g, 0.04, 1.03, 0.12)
  heartModel(heart)
  const sign = lettering('Procura-se\num coração', 0.52, 0.22, { back: '#f1e6cf', front: '#a8323f' })
  sign.position.set(0, 0.62, 0.17)
  const wanted = alone(g, sign)
  // The open drawer, and a cushion
  const drawer = new THREE.Group()
  drawer.position.set(HOME.x - o.x, 0, HOME.z - o.z)
  drawer.add(part(box(0.95, 0.05, 0.6), iron(), [0.25, 0.42, 0]), part(box(0.05, 0.16, 0.6), paint(0x8b949c, 0.1), [-0.23, 0.46, 0]))
  for (const s of [-1, 1]) drawer.add(part(box(0.95, 0.12, 0.03), iron(), [0.25, 0.47, s * 0.29]))
  blob(drawer, 0x8e2740, 0.02, 0.47, 0, 0.2, 0.06, 0.22)
  g.add(drawer)
  return {
    y: 0,
    turn: 0,
    gadget: {
      update({ time, done }) {
        const well = done.has('heart')
        sad.visible = wanted.visible = !well
        happy.visible = heart.visible = well
        head.rotation.set(well ? Math.sin(time * 5) * 0.05 : 0.3, Math.sin(time * 0.8) * 0.3, well ? Math.sin(time * 2.5) * 0.12 : 0)
        heart.scale.setScalar(0.66 * (1 + Math.max(0, Math.sin(time * 8)) ** 3 * 0.15))
      },
    },
  }
}
