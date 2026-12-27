import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, dark, gold, ink, lettering, pale, wood } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The boxes that look the same. What jumps out of the wrong ones is in the order of sillyBoxes, in scent.go.

export const silly: { what: string; draw(g: THREE.Object3D): void }[] = [
  {
    what: 'um pato de borracha, que já sabia de tudo',
    draw(g) {
      blob(g, 0xf2c832, 0, 0.1, 0, 0.17, 0.13, 0.2, 0.4)
      blob(g, 0xf2c832, 0, 0.27, 0.1, 0.11, 0.11, 0.11, 0.4)
      g.add(part(box(0.1, 0.04, 0.1), paint(0xf0922c, 0.4), [0, 0.25, 0.22]), part(ball(0.022), ink(), [0.06, 0.3, 0.19]), part(ball(0.022), ink(), [-0.06, 0.3, 0.19]))
    },
  },
  {
    what: 'meias, todas do pé esquerdo',
    draw(g) {
      for (const [x, c, r] of [[-0.12, 0xb23350, 0.3], [0.02, 0x4fc4ac, -0.1], [0.14, 0xeab13c, -0.4]]) {
        const s = new THREE.Group()
        s.position.set(x, 0, 0)
        s.rotation.z = r
        s.add(part(box(0.09, 0.3, 0.09), paint(c, 0.25), [0, 0.15, 0]), part(box(0.09, 0.09, 0.2), paint(c, 0.25), [0, 0.02, 0.07]), part(box(0.095, 0.05, 0.095), bone(), [0, 0.29, 0]))
        g.add(s)
      }
    },
  },
  {
    what: 'uma luva de boxe em uma mola',
    draw(g) {
      blob(g, 0xd9433a, 0, 0.16, 0.02, 0.17, 0.18, 0.2, 0.35)
      blob(g, 0xd9433a, 0.15, 0.13, 0.06, 0.07, 0.11, 0.09, 0.35)
      g.add(part(tube(0.12, 0.13, 0.1, 9), bone(), [0, 0, 0]))
    },
  },
  {
    what: 'outra caixa, menor e mais triste',
    draw(g) {
      g.add(part(box(0.24, 0.2, 0.2), wood(), [0, 0.1, 0]), part(box(0.26, 0.03, 0.22), pale(), [0, 0.21, 0]), part(ball(0.02), ink(), [-0.05, 0.12, 0.105]), part(ball(0.02), ink(), [0.05, 0.12, 0.105]), part(new THREE.TorusGeometry(0.04, 0.008, 4, 8, Math.PI), ink(), [0, 0.04, 0.105]))
    },
  },
  {
    what: 'um cacto de estimação',
    draw(g) {
      blob(g, 0x3f9a58, 0, 0.24, 0, 0.09, 0.19, 0.09, 0.25)
      blob(g, 0x3f9a58, 0.13, 0.26, 0, 0.05, 0.09, 0.05, 0.25)
      blob(g, 0x3f9a58, -0.12, 0.2, 0, 0.05, 0.08, 0.05, 0.25)
      g.add(part(tube(0.11, 0.08, 0.13, 8), paint(0xc06a3c, 0.2), [0, 0.04, 0]), part(ball(0.035), paint(0xe79ab0, 0.6), [0, 0.43, 0]))
    },
  },
  {
    what: 'a peruca do capitão',
    draw(g) {
      for (let i = 0; i < 7; i++) blob(g, 0xd8a13c, Math.cos(i * 0.9) * 0.11, 0.12 + (i % 2) * 0.05, Math.sin(i * 0.9) * 0.1, 0.09, 0.08, 0.09, 0.3)
      blob(g, 0xd8a13c, 0, 0.18, 0, 0.13, 0.1, 0.13, 0.3)
    },
  },
]

function smallCheese(g: THREE.Object3D) {
  const rind = () => paint(0xf2c14a, 0.35)
  g.add(part(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 12, 1, false, 0, 5.2), rind(), [0, 0.1, 0]))
  for (const [x, z, r] of [[-0.09, 0.05, 0.035], [0.06, 0.1, 0.028], [0.08, -0.08, 0.036]]) g.add(part(tube(r, r, 0.01, 8), paint(0xc98a24, 0.2), [x, 0.18, z]))
  // It is offended, and it shows.
  for (const s of [-1, 1]) g.add(part(ball(0.026), ink(), [s * 0.06, 0.12, 0.19]), part(box(0.07, 0.014, 0.012), ink(), [s * 0.06, 0.165, 0.2], [0, 0, s * 0.5]))
}

/** What the next box to open has inside: main.ts writes it right before the scare. */
export const surprise = { silly: 0, cheese: false }

const LASTS = 2.4 // seconds

export function stash(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.split('-')[1])
  const [w, h, d] = [0.62, 0.44, 0.46]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) g.add(part(box(w, h / 3 - 0.016, 0.03), i % 2 ? pale() : wood(), [0, h / 6 + (i * h) / 3, (s * d) / 2]), part(box(0.03, h / 3 - 0.016, d), i % 2 ? pale() : wood(), [(s * w) / 2, h / 6 + (i * h) / 3, 0]))
    for (const t of [-1, 1]) g.add(part(box(0.06, h + 0.01, 0.06), dark(), [(s * w) / 2, h / 2, (t * d) / 2]))
  }
  g.add(part(box(w, 0.03, d), dark(), [0, 0.02, 0]))
  const sign = lettering('NÃO É\nQUEIJO', 0.34, 0.22, { back: '#f1e6cf', front: '#b23350' })
  sign.position.set(0, h * 0.5, d / 2 + 0.018)
  sign.rotation.z = ((n * 37) % 7) / 40 - 0.08
  g.add(sign)
  const lid = moving(g, 0, h, -d / 2)
  lid.add(part(box(w + 0.06, 0.035, d + 0.06), pale(), [0, 0.018, d / 2]), part(box(0.07, 0.02, d + 0.07), dark(), [-w * 0.3, 0.045, d / 2]), part(box(0.07, 0.02, d + 0.07), dark(), [w * 0.3, 0.045, d / 2]))

  let left = 0
  let jack: THREE.Group | undefined
  let coil: THREE.Mesh | undefined
  const cloud: THREE.Mesh[] = []
  const clean = () => {
    jack?.removeFromParent()
    for (const c of cloud.splice(0)) c.removeFromParent()
    jack = undefined
  }
  return {
    y: 0,
    gadget: {
      startle() {
        clean()
        left = LASTS
        jack = new THREE.Group()
        const thing = new THREE.Group()
        thing.position.y = 0.3
        if (surprise.cheese) smallCheese(thing)
        else silly[surprise.silly].draw(thing)
        coil = part(tube(0.05, 0.05, 0.3, 7), gold(), [0, 0.15, 0])
        jack.add(thing, coil)
        g.add(jack)
        for (let i = 0; surprise.cheese && i < 6; i++) {
          const c = part(ball(0.09), new THREE.MeshBasicMaterial({ color: 0x9ccf3c, transparent: true, opacity: 0.6, depthWrite: false }))
          cloud.push(c)
          g.add(c)
        }
      },
      update({ dt, time }) {
        if (!left) return
        left = Math.max(0, left - dt)
        const t = LASTS - left
        const open = Math.min(1, t * 8) * Math.min(1, left * 4)
        lid.rotation.x = -open * 1.9
        if (!left) return clean()
        const bounce = open * (1 + Math.exp(-t * 3) * Math.sin(t * 22) * 0.45)
        jack!.position.y = h * 0.4 * open
        jack!.scale.set(1, 1, 1)
        coil!.scale.y = Math.max(0.05, bounce)
        coil!.position.y = 0.15 * bounce
        jack!.children[0].position.y = 0.3 * bounce
        jack!.children[0].rotation.set(Math.sin(t * 14) * 0.14 * left, Math.sin(time * 3) * 0.3, Math.sin(t * 17) * 0.2 * left)
        cloud.forEach((c, i) => {
          const p = (t * 0.7 + i / 6) % 1
          c.position.set(Math.sin(i * 2.3 + t) * 0.35 * p, h + 0.2 + p * 0.9, Math.cos(i * 1.7 + t) * 0.35 * p)
          c.scale.setScalar(0.6 + p * 1.6)
          ;(c.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - p) * open
        })
      },
    },
  }
}
