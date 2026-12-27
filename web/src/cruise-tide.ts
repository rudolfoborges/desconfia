import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { bone, dark, gold, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The tide marker of the bridge, and the two sides of the deck that the group runs to. Red is port and green is
// starboard, as in the lights of any ship.

/** The same as in server/internal/game/refloat.go. */
const [PORT, STARBOARD] = [9.2, 2.8]
export const RED = 0xe0533d
export const GREEN = 0x3fae6a

/** A line on the deck, and arrows that point out of the ship. */
function side(g: THREE.Object3D, o: Thing, z: number, tint: number, name: string, out: number) {
  const mat = paint(tint, 0.45)
  for (let x = 8.6; x < 22.6; x += 1) g.add(part(box(0.66, 0.012, 0.13), mat, [x - o.x, 0.012, z - o.z]))
  for (let x = 0.5; x < 8.2; x += 1) g.add(part(box(0.66, 0.012, 0.13), mat, [x - o.x, 0.012, z - o.z]))
  for (const x of [5, 9.4, 15.8, 22.4]) {
    for (const s of [-1, 1]) g.add(part(box(0.5, 0.012, 0.14), mat, [x - o.x + s * 0.17, 0.012, z - o.z + out * 0.62], [0, s * out * 0.78, 0]))
  }
  for (const x of [11.2, 18.9]) {
    const word = lettering(name, 1.7, 0.42, { back: `#${new THREE.Color(tint).getHexString()}`, front: '#ffffff' })
    word.rotation.set(-Math.PI / 2, 0, out > 0 ? Math.PI : 0) // read by who runs to it
    word.position.set(x - o.x, 0.014, z - o.z + out * 0.45)
    g.add(word)
  }
}

export function tide(g: THREE.Group, o: Thing): Prop {
  side(g, o, PORT, RED, 'Vermelho', 1)
  side(g, o, STARBOARD, GREEN, 'Verde', -1)
  const stand = new THREE.Group()
  stand.rotation.y = Math.PI / 2 // who reads it looks to the bow
  g.add(stand)
  stand.add(part(box(0.62, 0.86, 0.3), dark(), [0, 0.43, 0]), part(box(0.7, 0.05, 0.38), gold(), [0, 0.88, 0]))
  // Looking to the bow, port is on the left.
  for (const [s, tint] of [[-1, RED], [1, GREEN]] as const) stand.add(part(new THREE.CircleGeometry(0.36, 14, s < 0 ? Math.PI / 2 : 0, Math.PI / 2), paint(tint, 0.4), [0, 0.98, 0.03]))
  stand.add(part(box(0.8, 0.44, 0.06), paint(0x7d4a35), [0, 1.14, -0.02]), part(new THREE.TorusGeometry(0.37, 0.03, 5, 16, Math.PI), gold(), [0, 0.98, 0.04]))
  const plate = lettering('Maré\n(não discuta)', 0.5, 0.2, { back: '#f1e6cf', front: '#23365c' })
  plate.position.set(0, 0.5, 0.16)
  stand.add(plate)
  const needle = moving(stand, 0, 0.99, 0.06)
  needle.add(part(box(0.024, 0.33, 0.012), bone(), [0, 0.165, 0]), part(ball(0.035), gold()))
  const bubble = moving(stand, 0, 0.76, 0.16)
  bubble.add(part(tube(0.03, 0.03, 0.4, 8), paint(0x4fc4ac, 0.4), [0, 0, 0], [0, 0, Math.PI / 2]), part(ball(0.035), bone()))
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ time, done }) {
        needle.rotation.z = done.has('refloat') ? Math.sin(time) * 0.1 : Math.sin(time * 1.1) * 0.9
        bubble.rotation.z = Math.sin(time * 1.1) * 0.12
      },
    },
  }
}
