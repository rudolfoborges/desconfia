import * as THREE from 'three'
import { alone, ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, ink, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The training dummy on the operating table and the three lamps around it. The rules are in surgery.go.

const [LONG, WIDE] = [1.86, 0.74]
/** Where the cuts are, in the units of the panel: the ends of the ways in surgery.go. */
const cuts = [[8, 14], [30, 46], [52, 4], [94, 12], [94, 38], [16, 46], [44, 22], [60, 18], [56, 38], [58, 34], [44, 28], [32, 14]]

/** What the number of the dummy says: the lamps that are on, a scream, somebody at the table. */
export const surgeryState = (n = 0) => ({ lit: n & 7, scream: !!(n & 8), busy: !!(n & 16) })

const at = (x: number, y: number): [number, number] => [(x / 100 - 0.5) * LONG, (y / 50 - 0.5) * WIDE]

/** It lies along x, with the head to -x and the surgeon at +z. */
export function dummy(g: THREE.Group): Prop {
  const rubber = paint(0xe0b48a, 0.08)
  g.add(part(box(LONG, 0.16, WIDE), rubber, [0, 0.08, 0]), part(box(LONG + 0.03, 0.03, WIDE + 0.03), paint(0xc79257), [0, 0.17, 0]))
  for (const [x, y] of cuts) {
    const [px, pz] = at(x, y)
    g.add(part(tube(0.055, 0.055, 0.012, 9), ink(), [px, 0.187, pz]))
  }
  for (const s of [-1, 1]) {
    g.add(part(tube(0.05, 0.06, 0.62, 7), rubber, [-0.3, 0.08, s * (WIDE / 2 + 0.09)], [0, 0, Math.PI / 2]), part(ball(0.075, 1), rubber, [0.05, 0.08, s * (WIDE / 2 + 0.09)]))
    g.add(part(box(0.1, 0.2, 0.13), rubber, [LONG / 2 + 0.04, 0.13, s * 0.17]))
  }
  const plate = lettering('Boneco de treino. Ele sente.', 0.9, 0.09, { back: '#f1e6cf', front: '#a8323f' })
  plate.position.set(0.1, 0.09, WIDE / 2 + 0.018)
  g.add(plate)
  const head = moving(g, -LONG / 2 - 0.2, 0.14, 0)
  blob(head, 0xe0b48a, 0, 0.02, 0, 0.22, 0.2, 0.2, 0.08)
  const [dead, awake] = [moving(head), moving(head)]
  for (const s of [-1, 1]) {
    for (const r of [-0.8, 0.8]) dead.add(part(box(0.08, 0.012, 0.016), ink(), [-0.06, 0.2, s * 0.085], [0, r, 0.3]))
    awake.add(part(ball(0.055, 1), bone(), [-0.06, 0.2, s * 0.085]), part(ball(0.022, 1), ink(), [-0.06, 0.255, s * 0.085]))
  }
  const [off, on] = [paint(0xa8323f, 0.15), paint(0xff2a1c, 2.2)].map((m) => alone(head, part(ball(0.062, 1), m, [0.02, 0.23, 0])))
  const mouth = moving(head, 0.13, 0.165, 0)
  mouth.add(part(tube(0.06, 0.06, 0.02, 10), ink(), [0, 0, 0], [0, 0, -0.55]))
  // The tweezers, where the surgeon has them now
  const tweezers = moving(g)
  for (const s of [-1, 1]) tweezers.add(part(box(0.014, 0.44, 0.018), paint(0xdfe6ea, 0.35), [0.012 * s, 0.24, 0.04 + 0.02], [0.16, 0, s * 0.05]))
  tweezers.add(part(ball(0.018, 0), paint(0xffd25e, 1.2), [0, 0.02, 0.02]))
  let shake = 0
  return {
    turn: 0,
    y: 0.96,
    gadget: {
      startle: () => (shake = 1),
      update({ dt, time, things }) {
        const t = things.get('dummy')
        const { scream, busy } = surgeryState(t?.n)
        shake = Math.max(0, shake - dt * 0.9)
        const wild = scream ? 1 : shake
        on.visible = scream && Math.sin(time * 40) > -0.4
        off.visible = !on.visible
        awake.visible = wild > 0.05
        dead.visible = !awake.visible
        mouth.scale.set(1 + wild * 0.9, 1, 1 + wild * 0.5)
        head.rotation.set(Math.sin(time * 44) * 0.12 * wild, 0, Math.sin(time * 37) * 0.1 * wild)
        g.rotation.z = Math.sin(time * 50) * 0.008 * wild
        tweezers.visible = busy
        if (!t) return
        const [x, z] = at(t.x, t.z)
        tweezers.position.set(ease(tweezers.position.x, x, dt * 14), 0.18, ease(tweezers.position.z, z, dt * 14))
      },
    },
  }
}

const TARGET = { x: 20.2, y: 1.1, z: 3.9 }

/** A lamp on a stand. It only stays on while somebody holds it, and a bit after that. */
export function surgeryLamp(g: THREE.Group, o: Thing): Prop {
  const i = Number(o.id.split('-')[2])
  const steel = paint(0x8b949c)
  g.add(part(tube(0.24, 0.28, 0.05, 12), steel, [0, 0.025, 0]), part(tube(0.022, 0.022, 1.7, 6), steel, [0, 0.88, 0]))
  const [tx, tz] = [TARGET.x + (i - 1) * 0.62 - o.x, TARGET.z - o.z]
  const head = moving(g, 0, 1.76, 0)
  head.rotation.order = 'YXZ'
  const far = Math.hypot(tx, tz)
  head.rotation.y = Math.atan2(tx, tz)
  head.rotation.x = Math.atan2(1.76 - TARGET.y, far)
  const [dead, live] = [paint(0x59625e), paint(0xfff3c4, 1.6)].map((m) => alone(head, part(tube(0.13, 0.13, 0.03, 12), m, [0, 0, 0.14], [Math.PI / 2, 0, 0])))
  head.add(part(tube(0.17, 0.08, 0.24, 12), paint(0xc3cbbf), [0, 0, 0.02], [Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) head.add(part(tube(0.014, 0.014, 0.2, 5), steel, [s * 0.18, 0, -0.06], [Math.PI / 2, 0, 0]))
  const reach = Math.hypot(far, 1.76 - TARGET.y) - 0.1
  const ray = new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const beam = alone(head, part(new THREE.CylinderGeometry(0.12, 0.34, reach, 14, 1, true), ray, [0, 0, 0.15 + reach / 2], [-Math.PI / 2, 0, 0]))
  let level = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, time, things }) {
        const lit = !!(surgeryState(things.get('dummy')?.n).lit & (1 << i))
        level = ease(level, lit ? 1 : 0, dt * 9)
        live.visible = level > 0.4
        dead.visible = !live.visible
        beam.visible = level > 0.02
        ray.opacity = level * (0.17 + Math.sin(time * 21) * 0.01)
      },
    },
  }
}

/** The shelf of the pharmacy that has what the doctor asked for. Nobody reads the labels from afar. */
export function bottles(g: THREE.Group): Prop {
  g.add(part(box(1.5, 0.04, 0.3), paint(0xc3cbbf), [0, 0, 0.06]), part(box(1.5, 0.07, 0.02), paint(0x5f8f86), [0, 0.03, 0.21]))
  for (let i = 0; i < 6; i++) {
    const [x, tint] = [-0.6 + i * 0.24, [0x7d4a2c, 0x3f7f6a, 0x7d4a2c, 0x4f6f9a, 0x3f7f6a, 0x7d4a2c][i]]
    g.add(part(tube(0.07, 0.07, 0.24, 9), paint(tint, 0.25), [x, 0.14, 0.07]), part(tube(0.035, 0.05, 0.07, 8), paint(tint, 0.25), [x, 0.29, 0.07]), part(tube(0.045, 0.045, 0.05, 8), bone(), [x, 0.34, 0.07]))
    g.add(part(box(0.1, 0.12, 0.012), bone(), [x, 0.14, 0.138]), part(box(0.05, 0.012, 0.014), ink(), [x - 0.01, 0.16, 0.14], [0, 0, 0.4]), part(box(0.05, 0.012, 0.014), ink(), [x + 0.01, 0.13, 0.14], [0, 0, -0.3]))
  }
  const sign = lettering('Confira o rosto na receita', 1.2, 0.13, { back: '#a8323f', front: '#ffffff' })
  sign.position.set(0, 0.5, 0.05)
  g.add(part(box(1.24, 0.17, 0.02), paint(0x20141f), [0, 0.5, 0.035]), sign)
  return { turn: 0, y: 1.02 }
}
