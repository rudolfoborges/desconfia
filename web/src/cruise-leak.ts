import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { dark, gold, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The leak: the holes, the pump and the water on the floor of the engine room.

const FULL = 0.85 // meters of water, up to the knees and a bit
const HOLD = { x1: 4, x2: 30, z1: 0, z2: 13 }

const drops = () => paint(0x9fe6ee, 0.7)

/** A hole in the hull. Open, it is a fountain. With somebody on top, it only leaks at the sides. */
export function hole(g: THREE.Group, o: Thing): Prop {
  // The last repair, with tape
  const patch = moving(g)
  patch.add(part(box(0.66, 0.012, 0.6), iron(), [0, 0.006, 0], [0, 0.3, 0]))
  for (const r of [0.7, -0.6]) patch.add(part(box(0.86, 0.01, 0.13), paint(0xd9cba0, 0.15), [0, 0.016, 0], [0, r, 0]))
  const crack = moving(g)
  crack.add(part(tube(0.42, 0.42, 0.012, 9), paint(0x8b8fa3), [0, 0.008, 0]), part(tube(0.31, 0.31, 0.016, 7), paint(0x0d1a26), [0, 0.009, 0]))
  for (let i = 0; i < 7; i++) crack.add(part(new THREE.ConeGeometry(0.07, 0.16, 3), paint(0x8b8fa3), [Math.cos(i * 0.9) * 0.33, 0.07, Math.sin(i * 0.9) * 0.33], [Math.sin(i * 0.9) * -0.5, 0, Math.cos(i * 0.9) * 0.5]))
  const jet = moving(g)
  jet.add(part(tube(0.17, 0.12, 1, 7), new THREE.MeshLambertMaterial({ color: 0x5fc4dc, emissive: 0x2f8fae, emissiveIntensity: 0.7, transparent: true, opacity: 0.75, depthWrite: false }), [0, 0.5, 0]))
  const crown = Array.from({ length: 9 }, (_, i) => {
    const d = part(ball(0.07 - (i % 3) * 0.015), drops())
    const holder = moving(g)
    holder.add(d)
    return holder
  })
  let level = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, time, things }) {
        const n = things.get(o.id)?.n ?? 0
        patch.visible = !n
        crack.visible = !!n
        level = ease(level, n === 1 ? 1 : n === 2 ? 0.12 : 0, dt * 9)
        jet.visible = level > 0.02
        const h = level * (1.75 + Math.sin(time * 13 + o.x) * 0.14)
        jet.scale.set(1 + Math.sin(time * 21) * 0.08, Math.max(0.01, h), 1)
        crown.forEach((d, i) => {
          d.visible = jet.visible
          const t = (time * 1.5 + i / crown.length) % 1
          const a = i * 2.4
          const wide = n === 2 ? 0.45 + t * 0.35 : t * 0.75
          d.position.set(Math.cos(a) * wide, (n === 2 ? 0.75 : h) + (0.5 * t - 1.3 * t * t) * (n === 2 ? 0.7 : 1), Math.sin(a) * wide)
        })
      },
    },
  }
}

/** The pump, older than the ship, and all the water it has to take out. */
export function pump(g: THREE.Group, o: Thing): Prop {
  const body = new THREE.Group()
  body.rotation.y = -Math.PI / 2 // its back is to the wall of the hold
  body.add(part(box(0.9, 0.12, 0.7), dark(), [0, 0.06, 0]), part(tube(0.26, 0.3, 0.8, 11), paint(0xb23350, 0.1), [0, 0.5, 0]), part(tube(0.29, 0.29, 0.08, 11), gold(), [0, 0.9, 0]), part(tube(0.05, 0.05, 0.4, 7), iron(), [0, 1.08, 0]))
  body.add(part(tube(0.08, 0.08, 1.9, 8), iron(), [-0.34, 1, -0.24]), part(tube(0.08, 0.08, 0.5, 8), iron(), [-0.34, 1.95, -0.05], [Math.PI / 2, 0, 0]))
  const sign = lettering('Segure e sue', 0.62, 0.16, { back: '#e9e4ee', front: '#23365c' })
  sign.position.set(0, 0.5, 0.31)
  body.add(sign)
  g.add(body)
  const beam = moving(body, 0, 1.28, 0)
  beam.add(part(box(1.5, 0.07, 0.07), iron()))
  for (const s of [-1, 1]) beam.add(part(tube(0.035, 0.035, 0.34, 7), paint(0xeab13c, 0.3), [s * 0.74, 0, 0], [Math.PI / 2, 0, 0]))
  const sea = new THREE.MeshLambertMaterial({ color: 0x2f8fae, emissive: 0x14506a, emissiveIntensity: 0.7, transparent: true, opacity: 0.62, depthWrite: false })
  const [w, d] = [HOLD.x2 - HOLD.x1, HOLD.z2 - HOLD.z1]
  const water = moving(g, (HOLD.x1 + HOLD.x2) / 2 - o.x, 0, (HOLD.z1 + HOLD.z2) / 2 - o.z)
  water.add(part(new THREE.PlaneGeometry(w - 0.1, d - 0.1), sea, [0, 0, 0], [-Math.PI / 2, 0, 0]))
  // What came loose
  const junk = [[0x7a4a2c, 3.2], [0xe0533d, 6.8], [0xf2c230, 10.4], [0xe9e4ee, 14.9]].map(([tint, x], i) => {
    const j = moving(water, x - w / 2, 0, (i % 2 ? 1.2 : -4.8) + i * 0.3)
    j.add(i === 2 ? part(ball(0.16), paint(tint, 0.3)) : part(box(0.34, 0.12, 0.24), paint(tint, 0.15)))
    return j
  })
  let level = 1
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, time, things }) {
        const p = things.get(o.id)
        level = ease(level, p ? p.n / 100 : -0.15, dt * (p ? 5 : 1.2))
        beam.rotation.z = ease(beam.rotation.z, p?.x ? Math.sin(time * 7) * 0.4 : 0.25, dt * 12)
        water.visible = level > 0
        water.position.y = level * FULL + Math.sin(time * 1.1) * 0.015
        water.rotation.set(Math.sin(time * 0.8) * 0.004, 0, Math.sin(time * 0.6) * 0.003)
        junk.forEach((j, i) => j.rotation.set(Math.sin(time * 1.4 + i) * 0.15, time * 0.12 + i, Math.sin(time * 1.1 + i * 2) * 0.15))
      },
    },
  }
}
