import * as THREE from 'three'
import { piece } from './assets'
import { alone, ease, hinged, moving, type Gadget } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { bone, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Spot, ThingState } from './types'

// The generator that runs on laughter. The rules are in laughter.go.

type Pieces = Map<string, ThingState>

/** The same as laughMarks and laughRoom, in laughter.go. */
export const MARKS = 3
const ROOM = { x1: 19.6, z1: 0.5, x2: 29, z2: 7.7 }
/** How thin the voices are after each mark. */
const THIN = [1, 1.25, 1.5, 1.75]
/** For how long the gas stays in the room after the last one, in milliseconds. */
const STAYS = 45_000

export const byGenerator = (p: Spot) => p.f === -1 && p.x > ROOM.x1 && p.x < ROOM.x2 && p.z > ROOM.z1 && p.z < ROOM.z2
/** 0 is serious, 1 is laughing at the wall, and 2 is laughing at somebody. */
export const laughing = (id: number, pieces: Pieces) => pieces.get(`laughing-${id}`)?.n ?? 0
export const meterOf = (pieces: Pieces) => {
  const t = pieces.get('laugh-meter')
  return { needle: t?.x ?? 0, mark: t?.n ?? 0 }
}

let filled = 0
/** How much higher than usual the voice of whoever is in the room gets. */
export function gas(p: Spot, pieces: Pieces, done: Set<string>, now: number) {
  if (!done.has('laughter')) filled = 0
  else filled ||= now
  if (!byGenerator(p) || filled && now - filled > STAYS) return 1
  return THIN[Math.min(MARKS, meterOf(pieces).mark)]
}

/** The generator. Its horns take in the laughter: the more there is, the more they shake. */
export function laughGenerator(_w: number, _h: number, _d: number, g: THREE.Group): Gadget {
  g.add(piece('laugh-generator'))
  const sign = lettering('Alta tensão.\nBaixa também.', 0.84, 0.5, { back: '#eab13c', front: '#20141f' })
  sign.position.set(-0.825, 0.835, 0.815)
  g.add(sign)
  const horns = ['horn-big', 'horn-small'].map((name) => hinged(g, 'laugh-generator', name))
  const valve = hinged(g, 'laugh-generator', 'valve')
  let power = 0
  return {
    update({ dt, time, things, done }) {
      power = ease(power, done.has('laughter') ? 1 : meterOf(things).needle / MARKS, dt * 3)
      horns.forEach((o, i) => {
        const swing = 0.02 + power * 0.12
        o.rotation.set(Math.sin(time * (1.3 + i * 0.4) + i) * swing, 0, Math.sin(time * (1.7 + i * 0.5)) * swing)
        o.scale.setScalar(1 + Math.max(0, Math.sin(time * 9 + i * 2)) * power * 0.09)
      })
      valve.rotation.x += dt * (0.15 + power * 2.5)
    },
  }
}

export function laughMeter(root: THREE.Group): Prop {
  const g = moving(root, 0.55) // clear of the warning on the generator
  for (const x of [-0.6, 0.6]) g.add(part(tube(0.035, 0.05, 1, 7), iron(), [x, -0.72, -0.06]))
  g.add(part(box(1.5, 1.1, 0.12), iron(), [0, 0.2, -0.05]), part(box(1.4, 1, 0.02), paint(0x2a1a2e, 0.1), [0, 0.2, 0.02]))
  // The dial: from a straight face to tears
  for (let i = 0; i < 18; i++) {
    const a = Math.PI - (i / 17) * Math.PI
    const tint = [0x4f8fae, 0xffd23c, 0xff5f8f][Math.min(2, Math.floor((i / 18) * 3))]
    g.add(part(box(0.075, 0.12, 0.03), paint(tint, 0.55), [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.04], [0, 0, a - Math.PI / 2]))
  }
  const face = (x: number, y: number, mood: number) => {
    g.add(part(tube(0.1, 0.1, 0.04, 14), gold(), [x, y, 0.05], [Math.PI / 2, 0, 0]), ...[-1, 1].map((s) => part(box(0.02, 0.035, 0.02), ink(), [x + s * 0.035, y + 0.025, 0.075])))
    if (mood < 1) g.add(part(box(0.075, 0.014, 0.02), ink(), [x, y - 0.035, 0.075]))
    else g.add(part(tube(0.045, 0.045, 0.02, 10), paint(0x8e2740, 0.4), [x, y - 0.035, 0.07], [Math.PI / 2, 0, 0]))
  }
  face(-0.6, -0.14, 0)
  face(0.6, -0.14, 2)
  const sign = lettering('Riso', 0.42, 0.17, { back: '#2a1a2e', front: '#ffd25e' })
  sign.position.set(0, 0.22, 0.045)
  const small = lettering('Só funciona com gente achando graça', 0.95, 0.1, { back: '#f1e6cf', front: '#20141f' })
  small.position.set(0, -0.24, 0.045)
  g.add(sign, small)
  const needle = moving(g, 0, 0.02, 0.07)
  needle.add(part(box(0.022, 0.46, 0.014), bone(), [0, 0.2, 0]), part(tube(0.05, 0.05, 0.03, 12), gold(), [0, 0, 0], [Math.PI / 2, 0, 0]))
  // One lamp for each mark
  const lamps = [0, 1, 2].map((i) => {
    const at: [number, number, number] = [-0.24 + i * 0.24, 0.84, 0]
    g.add(part(tube(0.07, 0.08, 0.05, 10), iron(), [at[0], 0.77, 0]))
    return [alone(g, part(ball(0.07, 1), paint(0x4a3a52), at)), alone(g, part(ball(0.075, 1), paint(0xff5f8f, 1.2), at))]
  })
  // The gas, that comes out at each mark
  const mist = new THREE.MeshLambertMaterial({ color: 0xff9fc4, emissive: 0xff7fae, emissiveIntensity: 0.5, transparent: true, opacity: 0.13, depthWrite: false })
  const puffs = Array.from({ length: 16 }, (_, i) => {
    const p = moving(g)
    p.add(part(ball(0.13 + (i % 3) * 0.05, 2), mist))
    return p
  })
  let shown = 0
  let cloud = 0
  return {
    turn: 0,
    gadget: {
      startle: () => void (cloud = 1.6),
      update({ dt, time, things, done }) {
        const { needle: at, mark } = meterOf(things)
        const over = done.has('laughter')
        shown = ease(shown, over ? MARKS : at, dt * 6)
        needle.rotation.z = Math.PI / 2 - (shown / MARKS) * Math.PI + (over ? Math.sin(time * 14) * 0.06 : Math.sin(time * 9) * 0.02)
        lamps.forEach(([off, on], i) => {
          on.visible = i < (over ? MARKS : mark)
          off.visible = !on.visible
        })
        cloud = Math.max(mark || over ? 0.25 + mark * 0.12 : 0, cloud - dt * 0.4)
        puffs.forEach((p, i) => {
          const t = (time * 0.14 + i / puffs.length) % 1
          p.visible = cloud > 0.05
          p.position.set(Math.sin(i * 2.4 + time * 0.3) * (0.7 + t * 1.6), -0.9 + t * 2.4, 0.25 + Math.abs(Math.cos(i * 1.7)) * 0.7)
          p.scale.setScalar(Math.min(1.6, cloud * 1.6) * Math.sin(t * Math.PI))
        })
      },
    },
  }
}
