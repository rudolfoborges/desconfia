import * as THREE from 'three'
import { itemModel } from './carried'
import { ease, moving } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { bone, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// What the island does to the engine room: the compass by the door, the engine without its parts and the pipes that
// nobody can touch.

export function compass(g: THREE.Group): Prop {
  g.add(part(tube(0.36, 0.36, 0.08, 20), paint(0x8a5a34), [0, 0, 0.04], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.34, 0.04, 6, 22), gold(), [0, 0, 0.09]), part(tube(0.3, 0.3, 0.02, 20), bone(), [0, 0, 0.085], [Math.PI / 2, 0, 0]))
  // North is wherever there was space for the letter.
  for (const [ch, x, y] of [['N', 0, 0.21], ['L', 0.21, 0], ['?', 0, -0.21], ['O', -0.21, 0]] as const) {
    const plate = lettering(ch, 0.1, 0.1, { back: '#f1e6cf', front: ch === '?' ? '#b23350' : '#20141f' })
    plate.position.set(x, y, 0.1)
    g.add(plate)
  }
  const sign = lettering('Bússola de bordo.\nEla também não sabe', 0.8, 0.2, { back: '#23365c', front: '#eab13c' })
  sign.position.set(0, -0.52, 0.02)
  g.add(sign)
  const needle = moving(g, 0, 0, 0.115)
  needle.add(part(new THREE.ConeGeometry(0.03, 0.2, 4), paint(0xe0533d, 0.5), [0, 0.1, 0]), part(new THREE.ConeGeometry(0.03, 0.2, 4), paint(0x23365c, 0.3), [0, -0.1, 0], [Math.PI, 0, 0]), part(ball(0.03), gold()))
  return {
    gadget: {
      update: ({ time, done }) => void (needle.rotation.z = done.has('magnet') ? 0.1 : Math.sin(time * 0.9) * 3 + Math.sin(time * 7) * 0.25),
    },
  }
}

const PARTS = ['spark-plug', 'fan-belt', 'extra-screw']

export function motor(g: THREE.Group, o: Thing): Prop {
  // An open hatch on the side of the engine, with a hole for each part
  g.add(part(box(1.5, 1.1, 0.1), iron(), [0, -0.1, -0.06]), part(box(1.3, 0.9, 0.06), ink(), [0, -0.1, 0.01]), part(box(1.42, 0.06, 0.16), gold(), [0, 0.47, 0.02]))
  const sign = lettering('Peças aqui.\nQualquer ordem, ele não liga', 1.3, 0.24, { back: '#eab13c', front: '#20141f' })
  sign.position.set(0, 0.66, 0.02)
  g.add(sign)
  const bays = PARTS.map((_, i) => {
    const x = -0.42 + i * 0.42
    const glow = new THREE.MeshLambertMaterial({ color: 0x4a2a2a, emissive: 0xe0533d, emissiveIntensity: 0.7 })
    g.add(part(new THREE.TorusGeometry(0.15, 0.022, 5, 14), glow, [x, -0.08, 0.06]))
    const piece = moving(g, x, -0.2, 0.09)
    const model = itemModel(PARTS[i])
    model.scale.setScalar(0.72)
    piece.add(model)
    piece.visible = false
    return { glow, piece, was: false, jump: 0 }
  })
  const needle = moving(g, 0, -0.42, 0.06)
  needle.add(part(box(0.018, 0.13, 0.01), paint(0xe0533d, 0.6), [0, 0.06, 0]))
  return {
    turn: -Math.PI / 2,
    y: o.y,
    gadget: {
      update({ dt, time, things, done }) {
        const on = done.has('magnet')
        // The first three bits are the parts already in, and the next three, the ones this match does not ask for.
        const bits = things.get(o.id)?.n ?? 0
        bays.forEach((bay, i) => {
          const spare = !!(bits >> (i + 3) & 1)
          const inside = on || spare || !!(bits >> i & 1)
          if (inside && !bay.was && !spare) bay.jump = 0.5
          bay.was = inside
          bay.jump = Math.max(0, bay.jump - dt)
          bay.piece.visible = inside
          bay.piece.position.z = 0.09 + bay.jump * 0.5
          bay.glow.emissive.setHex(inside ? 0x4fe08a : 0xe0533d)
          bay.glow.emissiveIntensity = inside ? 0.9 : 0.4 + Math.sin(time * 4 + i) * 0.3
        })
        needle.rotation.z = on ? Math.sin(time * 19) * 0.2 - 0.6 : 0.9
      },
    },
  }
}

/** A pipe from the floor to the ceiling, with the sparks of who has touched it. */
export function pipe(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.split('-')[1])
  const tint = [0xb0603a, 0x7f8a5a, 0xa8764a][n % 3]
  g.add(part(tube(0.13, 0.13, 3.1, 9), paint(tint, 0.1), [0, 1.55, 0]))
  for (const y of [0.05, 1.5 + (n % 3) * 0.3, 3]) g.add(part(tube(0.19, 0.19, 0.09, 9), paint(color.iron), [0, y, 0]))
  // The coil that says it is not a place to lean on
  for (let i = 0; i < 4; i++) g.add(part(new THREE.TorusGeometry(0.17, 0.018, 4, 12), paint(0xe7b53a, 0.35), [0, 0.7 + i * 0.09, 0], [Math.PI / 2 + 0.12, 0, 0]))
  g.add(part(new THREE.RingGeometry(0.44, 0.5, 22).rotateX(-Math.PI / 2), paint(0xe7b53a, 0.45), [0, 0.012, 0]))
  if (n % 4 === 1) {
    const sign = lettering('Não encoste', 0.42, 0.14, { back: '#eab13c', front: '#20141f' })
    sign.position.set(0, 1.25, 0.15)
    g.add(sign)
  }
  const sparks = moving(g, 0, 1.1, 0)
  const light = paint(0xbfe9ff, 1)
  for (let i = 0; i < 7; i++) sparks.add(part(box(0.02, 0.34, 0.02), light, [Math.cos(i * 0.9) * 0.26, Math.sin(i * 2.1) * 0.35, Math.sin(i * 0.9) * 0.26], [i, i * 2, i * 0.7]))
  sparks.visible = false
  let zap = 0
  let level = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => (zap = 0.8),
      update({ dt, time, done }) {
        zap = Math.max(0, zap - dt)
        // Now and then one of them crackles by itself.
        const idle = !done.has('magnet') && Math.sin(time * 1.3 + n * 2.4) > 0.985
        level = ease(level, zap > 0 || idle ? 1 : 0, dt * 30)
        sparks.visible = level > 0.2 && Math.sin(time * 60) > -0.4
        sparks.rotation.y = Math.floor(time * 18) * 1.7
        sparks.scale.setScalar(zap > 0 ? 1.5 : 0.8)
      },
    },
  }
}
