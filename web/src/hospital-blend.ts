import * as THREE from 'three'
import { alone, moving } from './gadgets'
import { germBody } from './germ'
import { ball, box, paint, part, tube } from './models'
import { bone, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Spot, Thing } from './types'

// The three dishes of the basement and the microscope. The rules are in blend.go.

/** The colours of the simple germs, in the order of their bits. */
const goo = [0xff4a4a, 0xffd23c, 0x3f8cff]
const names = ['Vermelho', 'Amarelo', 'Azul']

/** Turns a piece that stands in the middle of a room to whoever looks at it. */
function facing(body: THREE.Object3D, me: Spot, dt: number) {
  const at = body.getWorldPosition(new THREE.Vector3())
  const turn = Math.atan2(me.x - at.x, me.z - at.z) - body.rotation.y
  body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 4)
}

/** Where the germ of each colour lives. Whoever touches it, takes it along. */
export function dish(g: THREE.Group, o: Thing): Prop {
  const i = Number(o.id.slice(-1))
  const tint = goo[i]
  g.add(part(tube(0.2, 0.18, 0.05, 14), paint(0xbfe6f5, 0.35), [0, 0.03, 0]), part(tube(0.175, 0.175, 0.02, 14), paint(tint, 0.8), [0, 0.052, 0]))
  for (let k = 0; k < 6; k++) g.add(part(ball(0.03 + (k % 3) * 0.012, 0), paint(tint, 0.9), [Math.cos(k * 1.7) * 0.1, 0.065, Math.sin(k * 1.7) * 0.1]))
  const front = moving(g)
  const plate = lettering(`${names[i]}. Não toque.`, 0.4, 0.09, { back: '#f1e6cf', front: '#20141f' })
  plate.position.set(0, 0.05, 0.255)
  plate.rotation.x = -0.75
  front.add(part(box(0.42, 0.105, 0.012), ink(), [0, 0.045, 0.25], [-0.75, 0, 0]), plate)
  const pet = moving(front, 0, 0.2, 0)
  pet.add(germBody(tint, 2))
  pet.scale.setScalar(0.085)
  return {
    turn: 0,
    gadget: {
      update({ dt, me, time, done }) {
        facing(front, me, dt)
        pet.visible = !done.has('blend')
        pet.position.y = 0.2 + Math.abs(Math.sin(time * 3 + i)) * 0.09
        pet.rotation.y = Math.sin(time * 0.9 + i * 2) * 0.7
      },
    },
  }
}

/** A microscope as big as the problem. */
export function microscope(root: THREE.Group): Prop {
  const g = moving(root) // it looks at whoever comes in, like a hungry animal
  const [body, steel] = [paint(0xc3cbbf, 0.06), iron()]
  g.add(part(box(0.42, 0.05, 0.5), ink(), [0, 0.025, 0]), part(box(0.1, 0.62, 0.12), body, [0, 0.33, -0.18]), part(box(0.1, 0.1, 0.4), body, [0, 0.6, -0.02]))
  g.add(part(box(0.3, 0.03, 0.28), steel, [0, 0.2, 0.05]), part(tube(0.055, 0.055, 0.4, 10), body, [0, 0.58, 0.1], [0.25, 0, 0]), part(tube(0.07, 0.06, 0.08, 10), ink(), [0, 0.79, 0.15], [0.25, 0, 0]), part(tube(0.03, 0.02, 0.14, 8), steel, [0, 0.34, 0.04], [0.25, 0, 0]))
  for (const s of [-1, 1]) g.add(part(tube(0.06, 0.06, 0.03, 10), steel, [s * 0.075, 0.42, -0.18], [0, 0, Math.PI / 2]))
  g.add(part(box(0.16, 0.012, 0.06), paint(0x6fe0c0, 0.9), [0, 0.22, 0.05]))
  const sign = lettering('Traga o germe em você', 0.5, 0.1, { back: '#a8323f', front: '#ffffff' })
  sign.position.set(0, 0.06, 0.296)
  sign.rotation.x = -0.35
  g.add(part(box(0.53, 0.13, 0.02), ink(), [0, 0.055, 0.283], [-0.35, 0, 0]), sign)
  const lamps = [0, 1, 2].map((i) => {
    const l = moving(g, -0.12 + i * 0.12, 0.6, 0.19)
    return { off: alone(l, part(ball(0.028), bone())), on: alone(l, part(ball(0.03), paint(0x5fc98f, 1.4))) }
  })
  return {
    turn: 0,
    gadget: {
      update({ dt, me, things, done }) {
        facing(g, me, dt)
        const at = done.has('blend') ? 3 : (things.get('microscope')?.n ?? 0)
        lamps.forEach(({ off, on }, i) => ([on.visible, off.visible] = [i < at, i >= at]))
      },
    },
  }
}
