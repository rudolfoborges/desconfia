import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { bone, dark, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The radio of the bridge, where the customs answers, and the phones where the inspector calls back.

const CALLS = 6

export function radio(g: THREE.Group, o: Thing): Prop {
  // Whoever talks looks at the bow, or at what the gulls left of the glass.
  g.add(part(box(0.9, 0.74, 0.44), dark(), [0, 0.37, 0]), part(box(0.98, 0.05, 0.52), paint(0x7d4a35), [0, 0.77, 0]), part(box(0.74, 0.42, 0.32), paint(0x3f6e63, 0.15), [0, 1.01, -0.04]))
  const sign = lettering('Alfândega\nLigue e tema', 0.8, 0.26, { back: '#23365c', front: '#eab13c' })
  sign.position.set(0, 0.42, 0.225)
  g.add(sign)
  g.add(part(box(0.3, 0.13, 0.012), bone(), [-0.17, 1.11, 0.122]))
  for (const [x, r] of [[0.1, 0.05], [0.26, 0.06]]) g.add(part(tube(r, r, 0.04, 10), ink(), [x, 1.1, 0.13], [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 4; i++) g.add(part(box(0.3, 0.016, 0.012), ink(), [-0.17, 0.97 - i * 0.03, 0.122]))
  g.add(part(tube(0.01, 0.014, 0.7, 5), iron(), [0.3, 1.56, -0.1]), part(ball(0.025), paint(0xe0533d, 0.6), [0.3, 1.92, -0.1]))
  g.add(part(box(0.1, 0.15, 0.07), ink(), [0.5, 0.87, 0.08], [0, -0.4, 0.2]), part(tube(0.012, 0.012, 0.3, 4), ink(), [0.4, 0.84, 0.06], [0, 0, 1.2]))
  const needle = moving(g, -0.17, 1.06, 0.135)
  needle.add(part(box(0.012, 0.1, 0.006), paint(0xe0533d, 0.5), [0, 0.05, 0]))
  const bulbs = Array.from({ length: CALLS }, (_, i) => {
    const m = new THREE.MeshLambertMaterial({ color: 0x3a2f3f, emissive: 0xeab13c, emissiveIntensity: 0 })
    g.add(part(ball(0.026), m, [-0.3 + i * 0.12, 1.24, 0]))
    return m
  })
  // The three copies, for whoever contradicts themselves
  const copies = [0, 1, 2].map((i) => {
    const c = moving(g, -0.38, 0.81 + i * 0.03, 0.14)
    c.add(part(box(0.2, 0.024, 0.15), i % 2 ? bone() : paint(0xe8dcc0, 0.3), [0, 0, 0], [0, i * 0.2, 0]))
    return c
  })
  return {
    turn: Math.PI / 2,
    y: 0,
    gadget: {
      update({ time, things, done }) {
        const t = things.get(o.id)
        const step = done.has('customs') ? CALLS + 1 : (t?.n ?? 0)
        needle.rotation.z = t ? Math.sin(time * 7) * 0.5 + Math.sin(time * 17) * 0.2 : -0.9
        bulbs.forEach((m, i) => (m.emissiveIntensity = i + 1 < step ? 0.9 : i + 1 === step && t ? 0.5 + Math.sin(time * 6) * 0.4 : 0))
        copies.forEach((c, i) => (c.visible = !!t && i < 1 + t.x * 2))
      },
    },
  }
}

export function hotline(g: THREE.Group, o: Thing): Prop {
  const red = () => paint(0xb23350, 0.25)
  g.add(part(box(0.34, 0.5, 0.05), dark(), [0, 0, 0.03]), part(box(0.27, 0.36, 0.1), red(), [0, -0.03, 0.09]), part(tube(0.085, 0.085, 0.025, 14), bone(), [0, -0.07, 0.15], [Math.PI / 2, 0, 0]), part(tube(0.04, 0.04, 0.03, 10), red(), [0, -0.07, 0.155], [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 8; i++) g.add(part(ball(0.011), ink(), [Math.sin(i * 0.7) * 0.062, -0.07 + Math.cos(i * 0.7) * 0.062, 0.165]))
  const plate = lettering('Só alfândega', 0.3, 0.075, { back: '#f1e6cf', front: '#b23350' })
  plate.position.set(0, -0.215, 0.143)
  g.add(plate)
  const bells = [-1, 1].map((s) => {
    const b = moving(g, s * 0.075, 0.24, 0.1)
    b.add(part(ball(0.055, 2), gold()))
    return b
  })
  const receiver = moving(g, 0, 0.13, 0.17)
  receiver.add(part(box(0.24, 0.04, 0.045), ink()), part(tube(0.045, 0.045, 0.05, 9), ink(), [-0.12, -0.025, 0]), part(tube(0.045, 0.045, 0.05, 9), ink(), [0.12, -0.025, 0]))
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
  const waves = [0, 1].map(() => {
    const w = moving(g, 0, 0, 0.12)
    w.add(part(new THREE.RingGeometry(0.29, 0.32, 24), glow))
    return w
  })
  return {
    turn: o.f === 2 ? -Math.PI / 2 : undefined, // on the funnel, which is not a wall
    gadget: {
      update({ time, things }) {
        const n = things.get(o.id)?.n ?? 0
        // Two rings and a pause, like a phone of its age
        const loud = n === 1 && time % 1.6 < 1 ? 1 : 0
        receiver.visible = n !== 2
        receiver.position.set(0, 0.13 + loud * Math.abs(Math.sin(time * 34)) * 0.045, 0.17)
        receiver.rotation.z = loud * Math.sin(time * 41) * 0.16
        bells.forEach((b, i) => (b.rotation.z = loud * Math.sin(time * 50 + i) * 0.5))
        glow.opacity = loud * 0.55
        waves.forEach((w, i) => {
          w.visible = n === 1
          w.scale.setScalar(1 + ((time * 1.4 + i * 0.5) % 1) * 0.45)
        })
      },
    },
  }
}
