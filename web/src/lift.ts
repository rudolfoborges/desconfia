import * as THREE from 'three'
import { ball, box, color, paint, part, tube } from './models'

// The lift: the gate of each floor and the cabin. Plan.ride moves it, so that the eyes go up with it.

const brass = () => paint(color.mustard, 0.15)
const iron = () => paint(color.iron)

function moving(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.userData.moves = true
  parent.add(g)
  return g
}

/** The door of a floor: two gates that slide to the sides. The group is in the middle of the opening, with the front to +z. */
export function liftGate(g: THREE.Group, w: number, h: number) {
  const leaves = [-1, 1].map((side) => {
    const leaf = moving(g, (side * w) / 4)
    for (let i = 0; i < 5; i++) leaf.add(part(box(0.045, h, 0.05), iron(), [(-0.4 + i * 0.2) * (w / 2), h / 2, 0]))
    for (const y of [0.06, h / 2, h - 0.06]) leaf.add(part(box(w / 2 - 0.02, 0.07, 0.06), brass(), [0, y, 0]))
    for (const tilt of [0.9, -0.9]) for (const y of [0.62, 1.7]) leaf.add(part(box(0.03, 1.15, 0.02), brass(), [0, y, 0.03], [0, 0, tilt * 0.62]))
    return { leaf, side }
  })
  for (const s of [-1, 1]) g.add(part(box(0.16, h + 0.1, 0.24), brass(), [s * (w / 2 + 0.05), h / 2, 0]))
  g.add(part(box(w + 0.5, 0.3, 0.26), brass(), [0, h + 0.13, 0]))
  // The dial, with a needle for the floor the cabin is on.
  g.add(part(tube(0.24, 0.24, 0.05, 14), paint(color.bone, 0.35), [0, h + 0.42, 0.12], [Math.PI / 2, 0, 0]))
  const needle = moving(g, 0, h + 0.36, 0.16)
  needle.add(part(box(0.035, 0.2, 0.02), paint(color.wine, 0.4), [0, 0.09, 0]))
  let shift = 0
  return (dt: number, open: boolean, at: number, low: number, high: number) => {
    shift += ((open ? 1 : 0) - shift) * Math.min(1, dt * 5)
    for (const { leaf, side } of leaves) {
      leaf.position.x = side * (w / 4 + shift * w * 0.43)
      leaf.scale.x = 1 - shift * 0.8 // the folding gate shrinks
    }
    needle.rotation.z = 1.1 - ((at - low) / Math.max(1, high - low)) * 2.2
  }
}

/** The cabin, with the base at zero. */
export function liftCabin(w: number, d: number) {
  const g = new THREE.Group()
  const wall = () => paint(0x6e2b3a)
  g.add(part(box(w, 0.06, d), paint(0x8a3550), [0, 0.01, 0]), part(box(w, 0.06, d), paint(color.woodDark), [0, 2.5, 0]))
  g.add(part(box(w, 2.5, 0.05), wall(), [0, 1.25, -d / 2 + 0.05]))
  for (const s of [-1, 1]) {
    g.add(part(box(0.05, 2.5, d), wall(), [s * (w / 2 - 0.05), 1.25, 0]))
    g.add(part(tube(0.025, 0.025, d - 0.3, 6), brass(), [s * (w / 2 - 0.13), 0.95, 0], [Math.PI / 2, 0, 0]))
    // The front closes at the sides of the door, so that nobody sees the shaft go by.
    g.add(part(box(0.3, 2.5, 0.05), wall(), [s * (w / 2 - 0.15), 1.25, d / 2 - 0.03]))
  }
  g.add(part(box(w, 0.2, 0.05), wall(), [0, 2.4, d / 2 - 0.03]))
  for (let i = 0; i < 4; i++) g.add(part(box(0.03, 2.3, 0.02), brass(), [(-0.375 + i * 0.25) * w, 1.2, -d / 2 + 0.09]))
  g.add(part(box(0.8, 1, 0.03), brass(), [0, 1.55, -d / 2 + 0.1], [0, 0, 0.05]), part(box(0.7, 0.9, 0.03), paint(0x9fb8c9, 0.25), [0, 1.55, -d / 2 + 0.115], [0, 0, 0.05]))
  // The buttons, on the inside.
  const panel = part(box(0.04, 0.5, 0.26), brass(), [w / 2 - 0.09, 1.3, 0.35])
  g.add(panel)
  for (let i = 0; i < 4; i++) g.add(part(ball(0.035), paint([0xe0533d, 0x4fc4ac, 0x8c9dff, 0xf1e6cf][i], 0.6), [w / 2 - 0.115, 1.13 + i * 0.115, 0.35]))
  g.add(part(tube(0.14, 0.2, 0.08, 8), paint(0xffc765, 1.1), [0, 2.43, 0]))
  return g
}
