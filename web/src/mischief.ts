import * as THREE from 'three'
import { ball, box, color, paint, part, tube } from './models'
import type { Spot } from './types'

// What the impostor leaves around the house. Each scenario says where each one goes; the shapes are here, facing +z.

export interface Prank extends Spot {
  /** The errand, as the impostor reads it. */
  task: string
  room: string
  /** What the bar says while the button is down. */
  doing: string
  /** What whoever is near reads, and hears. */
  noise: string
  sound: string
  y: number
  turn?: number
  /** Leans to one side, because it was done in a hurry. */
  lean?: number
  size?: number
  make: () => THREE.Object3D
}

const INK = 0x140b1a
const drawn = (c: number) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
const cloth = () => paint(0xf1e6cf, 0.25)
const red = () => paint(0xb5304c, 0.3)

function heart(size = 1) {
  const p = new THREE.Shape()
  p.moveTo(0, -0.05)
  p.bezierCurveTo(-0.09, 0.02, -0.045, 0.075, 0, 0.03)
  p.bezierCurveTo(0.045, 0.075, 0.09, 0.02, 0, -0.05)
  const m = new THREE.Mesh(new THREE.ShapeGeometry(p), red())
  m.scale.setScalar(size)
  return m
}

function hearts(g: THREE.Group, spots: [x: number, y: number][], z: number) {
  for (const [x, y] of spots) {
    const h = heart()
    h.position.set(x, y, z)
    g.add(h)
  }
}

/** Two round eyes that look at nobody in particular. */
function googly(g: THREE.Object3D, r: number, gap: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    g.add(part(ball(r, 2), paint(0xffffff, 0.45), [s * gap, y, z]), part(ball(r * 0.5, 1), paint(INK), [s * gap + r * 0.25 * s, y - r * 0.3, z + r * 0.68]))
  }
}

export function moustache() {
  const g = new THREE.Group()
  for (const s of [-1, 1]) {
    const p = new THREE.Shape()
    p.moveTo(0, 0.02)
    p.bezierCurveTo(s * 0.03, 0.05, s * 0.08, 0.05, s * 0.11, 0.01)
    p.bezierCurveTo(s * 0.14, -0.02, s * 0.17, 0, s * 0.165, 0.045)
    p.bezierCurveTo(s * 0.2, 0, s * 0.18, -0.06, s * 0.12, -0.055)
    p.bezierCurveTo(s * 0.07, -0.05, s * 0.03, -0.03, 0, -0.012)
    g.add(new THREE.Mesh(new THREE.ShapeGeometry(p), drawn(INK)))
  }
  return g
}

/** Glasses, eyebrows and a goatee, drawn over a painting. */
export function spectacles() {
  const g = new THREE.Group()
  const ink = drawn(INK)
  for (const s of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 5, 18), ink)
    lens.position.set(s * 0.1, 0, 0)
    g.add(lens, part(box(0.13, 0.022, 0.006), ink, [s * 0.1, 0.13, 0], [0, 0, s * -0.35]))
  }
  g.add(part(box(0.05, 0.016, 0.006), ink))
  const beard = new THREE.Shape()
  beard.moveTo(-0.05, -0.17)
  beard.lineTo(0.05, -0.17)
  beard.lineTo(0.008, -0.29)
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(beard), ink))
  return g
}

export const clownNose = () => {
  const g = new THREE.Group()
  g.add(part(ball(0.085, 2), paint(0xc4121f, 0.12)), part(ball(0.018, 1), paint(0xffffff, 0.7), [-0.03, 0.035, 0.07]))
  return g
}

export function longJohns() {
  const g = new THREE.Group()
  g.add(part(box(0.5, 0.2, 0.09), cloth(), [0, -0.1, 0]), part(box(0.53, 0.06, 0.11), red()))
  for (const s of [-1, 1]) {
    g.add(part(box(0.22, 0.5, 0.085), cloth(), [s * 0.15, -0.42, 0], [0, 0, s * 0.07]), part(box(0.23, 0.06, 0.1), red(), [s * 0.17, -0.68, 0], [0, 0, s * 0.07]))
    g.add(part(box(0.035, 0.13, 0.05), paint(color.woodLight, 0.2), [s * 0.2, 0.05, 0.04])) // the clothespins
  }
  hearts(g, [[-0.14, -0.12], [0.1, -0.09], [-0.17, -0.33], [0.13, -0.3], [0.2, -0.5], [-0.14, -0.53], [0, -0.19]], 0.052)
  return g
}

export function underpants() {
  const g = new THREE.Group()
  g.add(part(box(0.62, 0.07, 0.5), red(), [0, 0, 0]), part(box(0.58, 0.16, 0.46), cloth(), [0, -0.1, 0]), part(box(0.24, 0.12, 0.4), cloth(), [0, -0.23, 0]))
  for (const s of [-1, 1]) g.add(part(box(0.2, 0.12, 0.44), cloth(), [s * 0.2, -0.2, 0], [0, 0, s * 0.35]))
  hearts(g, [[-0.19, -0.1], [0.02, -0.13], [0.2, -0.08]], 0.236)
  return g
}

export function teeth() {
  const g = new THREE.Group()
  const [gum, white] = [paint(0xd9576b, 0.25), paint(0xfff7e6, 0.35)]
  for (const up of [1, -1]) {
    const jaw = new THREE.Group()
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (i / 8)
      const [x, z] = [Math.cos(a) * 0.15, Math.sin(a) * 0.13]
      jaw.add(part(box(0.062, 0.05, 0.06), gum, [x, up * 0.062, z], [0, -a, 0]), part(box(0.043, 0.06, 0.036), white, [x * 1.04, up * 0.018, z * 1.05], [0, -a + Math.PI / 2, 0]))
    }
    jaw.rotation.x = up > 0 ? -0.38 : 0.12
    jaw.position.y = up > 0 ? 0.13 : 0.08
    g.add(jaw)
  }
  return g
}

/** A rubber glove full of air, with a face. */
export function glove() {
  const g = new THREE.Group()
  const skin = paint(0x8fc7e8, 0.3)
  const palm = part(ball(0.19, 2), skin, [0, 0.25, 0])
  palm.scale.set(1, 1.05, 0.8)
  g.add(palm, part(tube(0.1, 0.13, 0.12, 9), skin, [0, 0.05, 0]), part(tube(0.145, 0.145, 0.03, 9), skin, [0, 0.005, 0]))
  const finger = (x: number, y: number, lean: number, r: number, h: number) => {
    const f = new THREE.Group()
    f.add(part(new THREE.CapsuleGeometry(r, h, 3, 8), skin, [0, h / 2, 0]))
    f.position.set(x, y, 0)
    f.rotation.z = lean
    g.add(f)
  }
  finger(-0.13, 0.4, 0.42, 0.042, 0.17)
  finger(-0.05, 0.4, 0.14, 0.042, 0.22)
  finger(0.045, 0.4, -0.12, 0.042, 0.22)
  finger(0.13, 0.4, -0.4, 0.042, 0.17)
  finger(0.17, 0.24, -1.1, 0.045, 0.16)
  googly(g, 0.036, 0.062, 0.3, 0.135)
  g.add(part(new THREE.TorusGeometry(0.06, 0.011, 5, 12, Math.PI), paint(INK), [0, 0.24, 0.153], [0, 0, Math.PI]))
  return g
}

export function whoopee() {
  const g = new THREE.Group()
  const rubber = paint(0xe8697f, 0.25)
  const bag = part(ball(0.2, 2), rubber, [0, 0.07, 0])
  bag.scale.set(1.05, 0.42, 1)
  g.add(bag, part(tube(0.035, 0.06, 0.14, 8), rubber, [0, 0.07, 0.24], [Math.PI / 2, 0, 0]), part(tube(0.07, 0.05, 0.03, 8), paint(0xb5304c, 0.2), [0, 0.07, 0.31], [Math.PI / 2, 0, 0]))
  googly(g, 0.03, 0.06, 0.155, 0.02)
  return g
}

export function chicken() {
  const g = new THREE.Group()
  const [skin, beak, comb] = [paint(0xe5b22c, 0.08), paint(0xd96a18, 0.1), paint(0xb81f26, 0.12)]
  const body = part(ball(0.13, 2), skin, [0, 0.17, 0])
  body.scale.set(0.95, 1.25, 0.9)
  g.add(body, part(tube(0.05, 0.08, 0.22, 8), skin, [0, 0.38, 0]), part(ball(0.08, 2), skin, [0, 0.52, 0]))
  g.add(part(new THREE.ConeGeometry(0.035, 0.11, 6), beak, [0, 0.5, 0.11], [Math.PI / 2 - 0.35, 0, 0]), part(new THREE.ConeGeometry(0.03, 0.08, 6), beak, [0, 0.465, 0.09], [Math.PI / 2 + 0.45, 0, 0]))
  for (const [z, r] of [[-0.04, 0.03], [0.01, 0.038], [0.055, 0.028]]) g.add(part(ball(r, 1), comb, [0, 0.6, z]))
  for (const s of [-1, 1]) g.add(part(box(0.03, 0.16, 0.1), skin, [s * 0.14, 0.2, -0.01], [0, 0, s * 0.45]), part(tube(0.012, 0.012, 0.1, 5), beak, [s * 0.05, 0.03, 0.03]), part(box(0.07, 0.014, 0.09), beak, [s * 0.05, 0.007, 0.06]))
  googly(g, 0.03, 0.045, 0.55, 0.055)
  return g
}

export function rubberDuck(captain = false) {
  const g = new THREE.Group()
  const [yellow, beak] = [paint(0xeeb312, 0.08), paint(0xd9600f, 0.1)]
  const body = part(ball(0.16, 2), yellow, [0, 0.12, 0])
  body.scale.set(1, 0.8, 1.25)
  g.add(body, part(ball(0.105, 2), yellow, [0, 0.29, 0.1]), part(new THREE.ConeGeometry(0.06, 0.14, 6), yellow, [0, 0.19, -0.2], [-0.9, 0, 0]), part(box(0.1, 0.03, 0.08), beak, [0, 0.27, 0.22]))
  for (const s of [-1, 1]) g.add(part(ball(0.02, 1), paint(INK), [s * 0.05, 0.32, 0.185]))
  if (captain) {
    const [white, navy] = [paint(0xffffff, 0.35), paint(0x23365c, 0.15)]
    g.add(part(tube(0.12, 0.095, 0.06, 12), white, [0, 0.41, 0.09], [0.12, 0, 0.12]), part(tube(0.095, 0.095, 0.035, 12), navy, [0, 0.375, 0.09], [0.12, 0, 0.12]), part(box(0.13, 0.012, 0.07), navy, [0, 0.36, 0.19], [0.3, 0, 0.1]), part(ball(0.018, 1), paint(color.mustard, 0.4), [0, 0.395, 0.195]))
  }
  return g
}

/** Sitting on the bench, with somebody's skis on. */
export function snowman() {
  const g = new THREE.Group()
  const [snow, coal, wool] = [paint(0xeef3ff, 0.35), paint(INK), paint(0xb5304c, 0.25)]
  g.add(part(ball(0.23, 2), snow, [0, 0.19, 0]), part(ball(0.16, 2), snow, [0, 0.5, 0]), part(new THREE.ConeGeometry(0.028, 0.17, 6), paint(0xe8762e, 0.35), [0, 0.49, 0.22], [Math.PI / 2, 0, 0]))
  g.add(part(new THREE.TorusGeometry(0.135, 0.035, 6, 14), wool, [0, 0.37, 0], [Math.PI / 2, 0, 0]), part(box(0.07, 0.2, 0.035), wool, [0.09, 0.27, 0.19], [0.15, 0, 0.15]))
  g.add(part(tube(0.115, 0.13, 0.13, 10), wool, [0.02, 0.66, 0], [0, 0, -0.16]), part(ball(0.045, 1), snow, [0.035, 0.75, 0]))
  for (const [x, y] of [[-0.07, 0.425], [-0.025, 0.405], [0.025, 0.405], [0.07, 0.425]]) g.add(part(ball(0.013, 0), coal, [x, y, 0.145]))
  for (const s of [-1, 1]) g.add(part(tube(0.012, 0.016, 0.3, 5), paint(color.woodDark), [s * 0.3, 0.3, 0], [0, 0, s * -1.05]))
  googly(g, 0.03, 0.055, 0.545, 0.13)
  return g
}

/** Asleep on the freezer, with sunglasses. */
export function penguin() {
  const g = new THREE.Group()
  const [coat, belly, beak] = [paint(0x2b2a45, 0.12), paint(0xf4efe6, 0.35), paint(0xe8862e, 0.35)]
  const body = part(ball(0.19, 2), coat, [0, 0.22, 0])
  body.scale.set(1, 1.2, 0.9)
  const bib = part(ball(0.15, 2), belly, [0, 0.2, 0.06])
  bib.scale.set(0.95, 1.2, 0.85)
  g.add(body, bib, part(ball(0.13, 2), coat, [0, 0.51, 0]), part(new THREE.ConeGeometry(0.035, 0.1, 6), beak, [0, 0.49, 0.16], [Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) {
    g.add(part(box(0.035, 0.24, 0.11), coat, [s * 0.2, 0.25, 0], [0, 0, s * 0.4]), part(box(0.1, 0.03, 0.14), beak, [s * 0.08, 0.015, 0.1], [0, s * 0.25, 0]))
    g.add(part(box(0.095, 0.065, 0.02), paint(INK, 0), [s * 0.055, 0.54, 0.125], [0, 0, s * -0.08]))
  }
  g.add(part(box(0.06, 0.016, 0.02), paint(INK), [0, 0.555, 0.128]), part(tube(0.012, 0.012, 0.18, 6), paint(0xe0533d, 0.3), [0.13, 0.42, 0.17], [0.5, 0, -0.35])) // and a straw
  return g
}

/** A huge curly wig, for a microphone that wanted to be a star. */
export function wig() {
  const g = new THREE.Group()
  const hair = [paint(0xe07a2f, 0.25), paint(0xc9601f, 0.2)]
  for (let i = 0; i < 26; i++) {
    const [a, up] = [i * 2.4, 1 - (i / 25) * 1.45]
    const r = Math.sqrt(Math.max(0, 1 - up * up)) * 0.19
    g.add(part(ball(0.082, 1), hair[i % 2], [Math.cos(a) * r, 0.06 + up * 0.17, Math.sin(a) * r - 0.02]))
  }
  for (const s of [-1, 1]) for (const y of [-0.17, -0.27]) g.add(part(ball(0.06, 1), hair[y < -0.2 ? 1 : 0], [s * 0.17, y, 0]))
  googly(g, 0.05, 0.062, -0.03, 0.215)
  g.add(part(box(0.11, 0.035, 0.03), paint(0xb81f36, 0.2), [0, -0.13, 0.2]))
  return g
}

/** On hold for hours. */
export function fishOnThePhone() {
  const g = new THREE.Group()
  const [scale, fin, phone] = [paint(0x5fa7b8, 0.25), paint(0x3f7d92, 0.2), paint(0x2a1f33, 0.1)]
  const body = part(ball(0.15, 2), scale, [0, 0.17, 0])
  body.scale.set(1.9, 0.95, 0.75)
  g.add(body, part(new THREE.ConeGeometry(0.15, 0.2, 4), fin, [0.34, 0.18, 0], [0, 0, Math.PI / 2]), part(new THREE.ConeGeometry(0.07, 0.16, 4), fin, [0.03, 0.33, 0], [0, 0, -0.35]))
  g.add(part(new THREE.TorusGeometry(0.035, 0.016, 6, 12), paint(0xd9778a, 0.3), [-0.29, 0.14, 0.02], [0, Math.PI / 2, 0]))
  for (const s of [-1, 1]) g.add(part(ball(0.042, 2), paint(0xffffff, 0.45), [-0.17, 0.23, s * 0.075]), part(ball(0.02, 1), paint(INK), [-0.18, 0.225, s * 0.11]))
  g.add(part(box(0.3, 0.04, 0.05), phone, [-0.12, 0.35, 0.05], [0, 0, 0.18]), part(tube(0.05, 0.05, 0.05, 8), phone, [-0.25, 0.295, 0.05], [0, 0, 0.18]), part(tube(0.05, 0.05, 0.05, 8), phone, [0.02, 0.345, 0.05], [0, 0, 0.18]))
  return g
}

/** Hoisted, with honours. */
export function flagBriefs() {
  const g = new THREE.Group()
  g.add(part(box(0.62, 0.08, 0.03), red(), [0.34, 0.2, 0]), part(box(0.6, 0.18, 0.024), cloth(), [0.34, 0.08, 0]), part(box(0.22, 0.17, 0.024), cloth(), [0.34, -0.08, 0]))
  for (const s of [-1, 1]) g.add(part(box(0.22, 0.12, 0.024), cloth(), [0.34 + s * 0.17, -0.01, 0], [0, 0, s * 0.6]))
  for (const side of [1, -1]) {
    const face = new THREE.Group()
    hearts(face, [[-0.18, 0.09], [0.02, 0.06], [0.19, 0.1], [0, -0.08]], 0.014)
    face.position.x = 0.34
    if (side < 0) face.rotation.y = Math.PI
    g.add(face)
  }
  return g
}

/** A chamber pot, worn as a hat. */
export function pot() {
  const g = new THREE.Group()
  const enamel = paint(0xf4f1ea, 0.3)
  g.add(part(tube(0.13, 0.165, 0.17, 14), enamel, [0, 0.09, 0]), part(tube(0.18, 0.18, 0.022, 14), paint(0x2f5fa3, 0.3), [0, 0.008, 0]), part(new THREE.TorusGeometry(0.055, 0.015, 6, 12), enamel, [0.18, 0.09, 0]))
  g.add(part(tube(0.006, 0.006, 0.13, 5), paint(0x5a8f4a, 0.2), [0, 0.23, 0]))
  for (let i = 0; i < 5; i++) g.add(part(ball(0.03, 1), paint(0xf08bb0, 0.4), [Math.cos(i * 1.257) * 0.042, 0.3 + Math.sin(i * 1.257) * 0.042, 0]))
  g.add(part(ball(0.026, 1), paint(color.mustard, 0.45), [0, 0.3, 0.012]))
  return g
}

export function bigEyes() {
  const g = new THREE.Group()
  for (const s of [-1, 1]) {
    g.add(part(tube(0.2, 0.2, 0.05, 20), paint(0xffffff, 0.5), [s * 0.25, 0, 0], [Math.PI / 2, 0, 0]), part(tube(0.095, 0.095, 0.03, 16), paint(INK), [s * 0.25 + 0.05, -0.05 * s - 0.03, 0.035], [Math.PI / 2, 0, 0]))
    g.add(part(box(0.3, 0.06, 0.05), paint(0x3a2a1c), [s * 0.26, 0.29, 0], [0, 0, s * 0.22]))
  }
  return g
}

/** A patient made of plush, more bandage than bear. */
export function bandagedBear() {
  const g = new THREE.Group()
  const [fur, snout, gauze] = [paint(0xa9713f, 0.2), paint(0xe2bd8c, 0.25), paint(0xf6f1e6, 0.35)]
  const body = part(ball(0.18, 2), fur, [0, 0.2, 0])
  body.scale.set(1, 1.15, 0.85)
  g.add(body, part(ball(0.15, 2), fur, [0, 0.52, 0]), part(ball(0.07, 2), snout, [0, 0.48, 0.12]), part(ball(0.024, 1), paint(INK), [0, 0.505, 0.185]))
  for (const s of [-1, 1]) {
    g.add(part(ball(0.058, 1), fur, [s * 0.12, 0.65, 0]))
    g.add(part(new THREE.CapsuleGeometry(0.055, 0.17, 3, 8), s > 0 ? gauze : fur, [s * 0.2, 0.28, 0.06], [-0.5, 0, s * 0.8]), part(new THREE.CapsuleGeometry(0.07, 0.17, 3, 8), s < 0 ? gauze : fur, [s * 0.1, 0.08, 0.19], [Math.PI / 2, 0, s * -0.2]))
  }
  g.add(part(tube(0.157, 0.157, 0.075, 12), gauze, [0, 0.59, 0], [0.1, 0, 0.16]), part(box(0.11, 0.035, 0.01), paint(0xe0533d, 0.35), [-0.05, 0.6, 0.158]), part(box(0.035, 0.11, 0.01), paint(0xe0533d, 0.35), [-0.05, 0.6, 0.158]))
  googly(g, 0.028, 0.055, 0.53, 0.125)
  return g
}

/** An exercise ball that takes it seriously. */
export function sportyBall() {
  const g = new THREE.Group()
  const [skin, band, shoe] = [paint(0x58b7a5, 0.25), paint(0xe0533d, 0.35), paint(0xf4f1ea, 0.35)]
  g.add(part(ball(0.27, 3), skin, [0, 0.36, 0]), part(tube(0.262, 0.262, 0.065, 18), band, [0, 0.47, 0]))
  for (const s of [-1, 1]) g.add(part(tube(0.022, 0.022, 0.14, 6), skin, [s * 0.11, 0.09, s * 0.06]), part(box(0.1, 0.07, 0.19), shoe, [s * 0.11, 0.035, 0.03 + s * 0.06]), part(box(0.104, 0.02, 0.194), band, [s * 0.11, 0.012, 0.03 + s * 0.06]))
  googly(g, 0.05, 0.085, 0.38, 0.235)
  g.add(part(ball(0.045, 1), paint(0x7c2234, 0.1), [0, 0.265, 0.243]), part(new THREE.ConeGeometry(0.022, 0.06, 6), paint(0x9ad8f0, 0.5), [0.2, 0.53, 0.18]), part(new THREE.ConeGeometry(0.018, 0.05, 6), paint(0x9ad8f0, 0.5), [-0.22, 0.5, 0.15]))
  return g
}
