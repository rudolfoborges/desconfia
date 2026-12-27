import * as THREE from 'three'
import { flame } from './furniture'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { bone, dark, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The karaoke: the machine on the stage, the light that comes from below, and the screen with the lyrics, on the bridge.

const screen = (on: number, off: number) => {
  const m = new THREE.MeshLambertMaterial({ color: off, emissive: on, emissiveIntensity: 0 })
  return m
}

export function machine(g: THREE.Group, o: Thing): Prop {
  // It stands against the wall of the ship and looks at the port side.
  g.add(part(box(0.92, 1.5, 0.42), paint(0x7a4a9c, 0.25), [0, 0.75, -0.3]), part(box(1.04, 0.12, 0.52), gold(), [0, 0.06, -0.28]), part(box(1.02, 0.34, 0.4), paint(0xb23350, 0.35), [0, 1.66, -0.3]))
  const name = lettering('Karaokê 3000', 0.92, 0.25, { back: '#b23350', front: '#ffffff' })
  name.position.set(0, 1.66, -0.09)
  g.add(name)
  for (let i = 0; i < 9; i++) g.add(part(ball(0.035), flame, [-0.48 + i * 0.12, 1.86, -0.12]))
  for (const s of [-1, 1]) g.add(part(tube(0.15, 0.15, 0.04, 12), ink(), [s * 0.24, 0.42, -0.08], [Math.PI / 2, 0, 0]), part(tube(0.055, 0.055, 0.06, 8), iron(), [s * 0.24, 0.42, -0.07], [Math.PI / 2, 0, 0]))
  const glass = screen(0x4fc4ac, 0x17262b)
  g.add(part(box(0.76, 0.5, 0.03), glass, [0, 1.12, -0.08]))
  const bars = Array.from({ length: 7 }, (_, i) => {
    const b = moving(g, -0.27 + i * 0.09, 0.9, -0.055)
    b.add(part(box(0.06, 0.4, 0.012), paint([0xeab13c, 0xe79ab0, 0xf1e6cf][i % 3], 0.9), [0, 0.2, 0]))
    return b
  })
  const slot = lettering('Ficha: 1 alma', 0.34, 0.09, { back: '#eab13c' })
  slot.position.set(0, 0.7, -0.085)
  g.add(slot)

  // The light that came through the trapdoor, and what the audience throws
  const light = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  const shaft = moving(g, 7.8 - o.x, 1.45, 2.6 - o.z)
  shaft.add(part(tube(1.15, 0.45, 2.8, 16, ), light))
  const flecks = Array.from({ length: 12 }, (_, i) => {
    const f = moving(g)
    f.add(part(box(0.07, 0.07, 0.01), paint([0xeab13c, 0x4fc4ac, 0xe79ab0, 0x8c9dff][i % 4], 0.8)))
    return f
  })
  let [level, sour] = [0, 0]
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => void (sour = 0.9),
      update({ dt, time, things, done }) {
        const lit = done.has('mirrors')
        const on = !!things.get(o.id)?.n
        sour = Math.max(0, sour - dt)
        level = ease(level, lit ? 1 : 0, dt * 2)
        light.opacity = level * (0.13 + Math.sin(time * 1.7) * 0.02)
        shaft.visible = level > 0.02
        glass.emissiveIntensity = lit ? 0.55 : 0
        glass.emissive.setHex(sour ? 0xff3b2a : 0x4fc4ac)
        bars.forEach((b, i) => {
          b.visible = lit
          b.scale.y = on ? 0.2 + Math.abs(Math.sin(time * (3 + i * 0.7) + i)) * 0.8 : 0.08
        })
        flecks.forEach((f, i) => {
          const t = (time * 0.35 + i / 12) % 1
          f.visible = done.has('karaoke')
          f.position.set(Math.sin(i * 2.4) * 1.6, 2.7 - t * 2.7, 1.4 + Math.cos(i * 1.9) * 1.3)
          f.rotation.set(time * 3 + i, time * 2 + i, 0)
        })
      },
    },
  }
}

/** Installed far from the stage, to save cable. */
export function prompter(g: THREE.Group, o: Thing): Prop {
  const set = moving(g)
  // The back to the bow: who reads looks ahead.
  set.rotation.y = Math.PI / 2
  set.add(part(box(0.72, 0.08, 0.5), dark(), [0, 0.72, 0]))
  for (const [x, z] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) set.add(part(tube(0.025, 0.03, 0.7, 5), dark(), [x, 0.35, z]))
  set.add(part(box(0.86, 0.62, 0.46), paint(0xb0603a, 0.2), [0, 1.09, -0.02]), part(box(0.56, 0.46, 0.02), ink(), [-0.09, 1.1, 0.215]))
  const glass = screen(0x8c9dff, 0x1b1a2b)
  set.add(part(box(0.5, 0.4, 0.03), glass, [-0.09, 1.1, 0.222]))
  for (const y of [1.24, 1.1]) set.add(part(tube(0.04, 0.04, 0.03, 8), gold(), [0.31, y, 0.215], [Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) set.add(part(tube(0.008, 0.008, 0.55, 4), iron(), [s * 0.14, 1.64, -0.05], [0, 0, s * -0.45]), part(ball(0.025), bone(), [s * 0.26, 1.88, -0.05]))
  const sign = lettering('Letra do karaokê.\nO cabo não chegava\nmais perto.', 0.62, 0.3, { back: '#f1e6cf', front: '#b23350' })
  sign.position.set(0, 0.5, 0.255)
  set.add(part(box(0.66, 0.34, 0.02), dark(), [0, 0.5, 0.24]), sign)
  const lines = [0.09, 0, -0.09].map((y, i) => {
    const l = moving(set, -0.09, 1.1 + y, 0.242)
    l.add(part(box(0.34 - (i % 2) * 0.09, 0.03, 0.006), paint(0xf1e6cf, 0.9)))
    return l
  })
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ time, things, done }) {
        const on = done.has('glasses') && done.has('mirrors')
        const singing = !!things.get('karaoke')?.n
        glass.emissiveIntensity = on ? 0.6 + Math.sin(time * 40) * 0.03 : 0
        lines.forEach((l, i) => {
          l.visible = on
          l.scale.x = singing ? 0.6 + Math.abs(Math.sin(time * 1.4 + i)) * 0.4 : 1
        })
        if (o.id && !on) set.rotation.z = Math.sin(time * 0.8) * 0.004
      },
    },
  }
}
