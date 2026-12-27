import * as THREE from 'three'
import { seaLevel } from './cruise-sea'
import { moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, ink, lettering } from './props'

// The island where the ship ran aground. It is on no map, and somebody has been waiting there for a while.

const [X, Z] = [15.5, 23.5]

function palm(g: THREE.Object3D, x: number, z: number, tall: number, lean: number) {
  const trunk = paint(0x8a5a34, 0.25)
  let [px, py] = [x, 0.3]
  for (let i = 0; i < 6; i++) {
    const bend = lean * (i / 6)
    g.add(part(tube(0.13 - i * 0.012, 0.16 - i * 0.012, tall / 6 + 0.06, 6), trunk, [px, py + tall / 12, z], [0, 0, -bend]))
    px += Math.sin(bend) * (tall / 6)
    py += Math.cos(bend) * (tall / 6)
  }
  const crown = moving(g, px, py, z)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const leaf = new THREE.Group()
    leaf.rotation.y = -a
    leaf.add(part(new THREE.ConeGeometry(0.28, 1.5, 4), paint(i % 2 ? 0x4f8f3a : 0x3f7f45, 0.4), [0.7, 0.05, 0], [0, 0, -1.75]), part(new THREE.ConeGeometry(0.2, 0.8, 4), paint(0x3f7f45, 0.4), [1.5, -0.28, 0], [0, 0, -2.3]))
    crown.add(leaf)
  }
  for (let i = 0; i < 3; i++) crown.add(part(ball(0.15), paint(0x7a4a28, 0.3), [Math.cos(i * 2.1) * 0.2, -0.14, Math.sin(i * 2.1) * 0.2]))
  return crown
}

/** Who lives there, on a beach chair, with sunglasses on. It waves at the ship. */
function resident(g: THREE.Object3D) {
  const body = moving(g, 1.6, 0.95, -4)
  body.rotation.y = Math.PI
  body.scale.setScalar(1.5)
  const red = paint(0xe0533d, 0.4)
  body.add(part(box(0.7, 0.06, 0.8), red, [0, 0.3, 0.25]), part(box(0.7, 0.9, 0.06), red, [0, 0.68, -0.32], [-0.45, 0, 0]))
  for (const s of [-1, 1]) body.add(part(box(0.05, 0.6, 0.05), ink(), [s * 0.32, 0.1, 0.5], [0.3, 0, 0]), part(box(0.05, 0.6, 0.05), ink(), [s * 0.32, 0.1, 0], [-0.3, 0, 0]))
  body.add(part(tube(0.03, 0.03, 0.5, 5), bone(), [0, 0.66, -0.12], [-0.4, 0, 0]))
  for (let i = 0; i < 4; i++) body.add(part(new THREE.TorusGeometry(0.15 - i * 0.012, 0.022, 4, 9), bone(), [0, 0.82 - i * 0.09, -0.16 + i * 0.03], [Math.PI / 2 - 0.4, 0, 0]))
  for (const s of [-1, 1]) body.add(part(tube(0.03, 0.03, 0.5, 5), bone(), [s * 0.1, 0.38, 0.2], [1.5, 0, 0]), part(tube(0.028, 0.028, 0.45, 5), bone(), [s * 0.1, 0.18, 0.5], [0.25, 0, 0]))
  blob(body, 0xf1e6cf, 0, 1.1, -0.26, 0.17, 0.18, 0.17, 0.4)
  body.add(part(box(0.18, 0.08, 0.12), bone(), [0, 0.96, -0.2]), part(box(0.34, 0.085, 0.05), ink(), [0, 1.12, -0.1]))
  body.add(part(new THREE.ConeGeometry(0.34, 0.22, 9), paint(0xe3c683, 0.4), [0, 1.32, -0.27], [-0.15, 0, 0]))
  body.add(part(tube(0.025, 0.025, 0.4, 5), bone(), [-0.26, 0.72, -0.02], [0.5, 0, -0.6]))
  const arm = moving(body, 0.18, 0.9, -0.18)
  arm.add(part(tube(0.025, 0.025, 0.56, 5), bone(), [0, 0.28, 0]), part(box(0.1, 0.12, 0.03), bone(), [0, 0.6, 0]))
  return arm
}

/** Around o, the middle of the pool. */
export function isle(g: THREE.Group, o: { x: number; z: number }) {
  const land = moving(g, X - o.x, 0, Z - o.z)
  const beach = part(ball(1, 3), paint(0xe3c683, 0.3))
  beach.scale.set(9.5, 1.5, 6)
  land.add(beach)
  blob(land, 0x6f9a4c, 1.5, 0.75, 1.6, 6, 1.5, 3.2, 0.25)
  for (const [x, y, z, r] of [[-3.4, 1.5, 1.2, 1], [4.6, 1.5, 0.8, 1.2], [0.2, 1.9, 2, 1.3]]) blob(land, 0x4f8f3a, x, y, z, r, r * 0.7, r, 0.25)
  const crowns = [palm(land, -3.6, -1.4, 4.6, -0.7), palm(land, 3.8, -0.8, 5.4, 0.5), palm(land, 6, 0.8, 3.8, 0.9)]
  const sign = lettering('Ilha Nenhuma\n1 habitante', 2.6, 1, { back: '#c79257', front: '#20141f' })
  sign.position.set(-0.9, 2, -4.1)
  sign.rotation.y = Math.PI
  land.add(sign, part(box(0.12, 1.8, 0.12), paint(0x8a5a34, 0.2), [-0.9, 1, -4.04]))
  const arm = resident(land)
  let sunk = 0
  return (dt: number, time: number, gone: boolean) => {
    // The sea and the land stay level: it is the ship that leans.
    const { y, angle } = seaLevel(Z)
    // Once the ship is free, the island goes back to where nobody can find it, and who lives there keeps waving.
    sunk = gone ? Math.min(9, sunk + dt * 1.1) : 0
    land.visible = sunk < 9
    land.position.y = y - 2 * 3.4 - sunk
    land.rotation.x = -angle
    crowns.forEach((c, i) => (c.rotation.z = Math.sin(time * 0.9 + i) * 0.05))
    arm.rotation.z = -0.35 + Math.sin(time * 5) * (Math.sin(time * 0.6) > 0 ? 0.45 : 0.05)
  }
}
