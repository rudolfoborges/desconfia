import * as THREE from 'three'
import { bake } from './bake'
import { ball, box, color, paint, part, tube } from './models'
import { heartModel } from './hospital-heart'
import { peelModel } from './pranks'
import { lettering } from './props'
import { camera } from './stage'

// O que se leva nas mãos: a casca de banana, os ingredientes da sopa e a bandeja de taças do brinde.

const gold = () => paint(color.mustard, 0.25)
const bone = () => paint(color.bone, 0.25)
const dark = () => paint(0x20141f, 0.1)
const cone = (r: number, h: number, sides = 6) => new THREE.ConeGeometry(r, h, sides)

/** Os ingredientes, com uns 40 cm e a base no zero, pelo id do servidor. */
const drawings: Record<string, (g: THREE.Group) => void> = {
  dentadura(g) {
    const gum = () => paint(0xd9576b, 0.25)
    for (const [y, tilt] of [[0.05, 0], [0.19, -0.5]]) {
      const jaw = new THREE.Group()
      jaw.position.set(0, y, y ? 0.03 : 0)
      jaw.rotation.x = tilt
      jaw.add(part(new THREE.TorusGeometry(0.14, 0.045, 5, 9, Math.PI), gum(), [0, 0, 0], [Math.PI / 2, 0, 0]))
      for (let i = 0; i < 7; i++) {
        const a = 0.3 + (i / 6) * (Math.PI - 0.6)
        jaw.add(part(box(0.052, 0.07, 0.04), bone(), [Math.cos(a) * 0.15, tilt ? -0.035 : 0.045, Math.sin(a) * 0.15], [0, Math.PI / 2 - a, 0]))
      }
      g.add(jaw)
    }
  },
  abacaxi(g) {
    const body = part(ball(0.15), paint(0xd98a1f, 0.25), [0, 0.17, 0])
    body.scale.y = 1.2
    g.add(body)
    for (let i = 0; i < 14; i++) {
      const [a, y] = [i * 2.4, 0.06 + (i / 13) * 0.24]
      const r = 0.15 * Math.sqrt(Math.max(0.15, 1 - ((y - 0.17) / 0.18) ** 2))
      g.add(part(cone(0.02, 0.04, 4), paint(0x8a5a1c), [Math.cos(a) * r, y, Math.sin(a) * r], [0, -a, -Math.PI / 2]))
    }
    for (let i = 0; i < 7; i++) g.add(part(cone(0.035, 0.2, 4), paint(0x4f8f3a, 0.2), [Math.cos(i * 0.9) * 0.05, 0.4 + (i % 2) * 0.03, Math.sin(i * 0.9) * 0.05], [Math.sin(i * 0.9) * 0.5, 0, -Math.cos(i * 0.9) * 0.5]))
  },
  pato(g) {
    const yellow = () => paint(0xf2c230, 0.25)
    const body = part(ball(0.16), yellow(), [0, 0.13, 0])
    body.scale.set(0.9, 0.8, 1.2)
    g.add(body, part(ball(0.1), yellow(), [0, 0.31, 0.1]), part(cone(0.07, 0.12, 4), yellow(), [0, 0.2, -0.19], [-0.9, 0, 0]))
    g.add(part(box(0.1, 0.025, 0.1), paint(0xe0702c, 0.25), [0, 0.29, 0.22]))
    for (const s of [-1, 1]) g.add(part(ball(0.022), dark(), [s * 0.055, 0.35, 0.17]), part(box(0.03, 0.09, 0.16), paint(0xdca51f, 0.2), [s * 0.15, 0.15, -0.02], [0.2, 0, s * 0.2]))
  },
  meia(g) {
    const red = () => paint(0xb23350, 0.25)
    g.add(part(tube(0.075, 0.07, 0.24, 7), red(), [0, 0.24, -0.06]), part(ball(0.08), red(), [0, 0.09, -0.04]), part(tube(0.07, 0.06, 0.2, 7), red(), [0, 0.075, 0.07], [Math.PI / 2, 0, 0]), part(ball(0.065), bone(), [0, 0.07, 0.17]))
    for (const y of [0.2, 0.29]) g.add(part(tube(0.078, 0.076, 0.03, 7), bone(), [0, y, -0.06]))
    g.add(part(tube(0.085, 0.085, 0.04, 7), bone(), [0, 0.36, -0.06]))
    // O dedo saiu pelo buraco.
    g.add(part(ball(0.034), paint(0xe0a88a, 0.25), [0.02, 0.09, 0.235]), part(box(0.05, 0.05, 0.02), paint(0x2c5a49, 0.2), [0.05, 0.13, 0.02], [0.5, 0.4, 0.3]))
  },
  bigode(g) {
    const hair = () => paint(0xe9e0cc, 0.3)
    for (const s of [-1, 1]) {
      let [x, y] = [s * 0.03, 0.13]
      for (const [r, dx, dy] of [[0.055, 0.05, -0.02], [0.05, 0.05, -0.02], [0.04, 0.045, 0.01], [0.03, 0.035, 0.035], [0.02, 0.01, 0.04], [0.012, -0.015, 0.03]]) {
        g.add(part(ball(r), hair(), [x, y, 0]))
        x += s * dx
        y += dy
      }
    }
    g.add(part(box(0.2, 0.05, 0.1), paint(color.wood), [0, 0.025, 0]), part(tube(0.012, 0.012, 0.09, 5), paint(color.wood), [0, 0.07, -0.02])) // um bigode desses merece pedestal
  },
  coroa(g) {
    g.add(part(new THREE.CylinderGeometry(0.17, 0.15, 0.12, 10, 1, true), both(color.mustard), [0, 0.08, 0]), part(tube(0.165, 0.165, 0.035, 10), gold(), [0, 0.02, 0]), part(ball(0.13), paint(0x7a2038, 0.15), [0, 0.11, 0]))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const [x, z] = [Math.cos(a) * 0.165, Math.sin(a) * 0.165]
      g.add(part(cone(0.055, 0.14, 4), gold(), [x, 0.2, z]), part(ball(0.026, 0), paint([0x58b7a4, 0xb23350][i % 2], 0.5), [x, 0.285, z]))
    }
  },
  caveira(g) {
    const head = part(ball(0.15), bone(), [0, 0.22, 0])
    head.scale.set(1, 0.95, 1.1)
    g.add(head, part(box(0.16, 0.09, 0.14), bone(), [0, 0.07, 0.05]))
    for (const s of [-1, 1]) g.add(part(ball(0.045), dark(), [s * 0.06, 0.21, 0.13]))
    g.add(part(cone(0.02, 0.04, 3), dark(), [0, 0.15, 0.16]))
    for (const x of [-0.05, -0.017, 0.017, 0.05]) g.add(part(box(0.006, 0.05, 0.01), dark(), [x, 0.07, 0.123]))
    // Levou o regime longe demais: ainda está com a fita métrica.
    g.add(part(tube(0.163, 0.163, 0.03, 10), paint(0x58b7a4, 0.25), [0, 0.29, 0], [0.15, 0, 0.1]))
  },
  'guarda-chuva'(g) {
    const top = new THREE.Group()
    top.add(part(new THREE.ConeGeometry(0.27, 0.15, 8, 1, true), both(0x2c7a68), [0, 0.36, 0]), part(tube(0.012, 0.012, 0.46, 5), paint(color.wood), [0, 0.22, 0]), part(new THREE.TorusGeometry(0.04, 0.013, 5, 7, Math.PI), paint(color.wood), [0.04, 0, 0], [0, 0, Math.PI]), part(cone(0.012, 0.06, 5), gold(), [0, 0.46, 0]))
    for (let i = 0; i < 8; i += 2) top.add(part(box(0.09, 0.008, 0.05), bone(), [Math.cos(i * 0.785 + 0.39) * 0.17, 0.352, Math.sin(i * 0.785 + 0.39) * 0.17], [0, -i * 0.785 - 0.39, -0.5]))
    top.position.y = 0.04
    top.rotation.z = 0.25
    g.add(top)
  },
}

const soft = (g: THREE.Group, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: number) => {
  const m = part(ball(1), paint(c, 0.22), [x, y, z])
  m.scale.set(sx, sy, sz)
  g.add(m)
}
Object.assign(drawings, {
  // O papel do cartório, já com carimbo, mancha de café e um canto mastigado.
  papelada(g) {
    g.add(part(box(0.3, 0.4, 0.014), bone(), [0, 0.24, 0], [-0.2, 0, 0.04]), part(box(0.3, 0.4, 0.012), paint(0xd8cbb0, 0.2), [0.02, 0.23, -0.02], [-0.2, 0, -0.06]))
    for (let i = 0; i < 5; i++) g.add(part(box(0.2 - (i % 2) * 0.05, 0.014, 0.01), dark(), [-0.02, 0.36 - i * 0.045, 0.028 + i * 0.009], [-0.2, 0, 0.04]))
    g.add(part(tube(0.045, 0.045, 0.012, 8), paint(0xb23350, 0.4), [0.07, 0.12, 0.05], [Math.PI / 2 - 0.2, 0, 0]))
  },
  queijo(g) {
    const wheel = part(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 12, 1, false, 0, 4.9), paint(0xf0c43c, 0.25), [0, 0.09, 0])
    g.add(wheel, part(box(0.2, 0.155, 0.012), paint(0xffdf73, 0.25), [0.1, 0.09, 0.005]), part(box(0.012, 0.155, 0.2), paint(0xffdf73, 0.25), [-0.02, 0.09, 0.1], [0, 0.2, 0]))
    for (const [x, y, z] of [[0.08, 0.17, -0.09], [-0.1, 0.17, 0.02], [-0.05, 0.17, -0.12], [0.1, 0.1, 0.012]]) g.add(part(ball(0.03), paint(0xc4921c, 0.15), [x, y, z]))
  },
  chocolate(g) {
    g.add(part(box(0.24, 0.34, 0.035), paint(0x4a2417, 0.25), [0, 0.2, 0], [-0.15, 0, 0.08]), part(box(0.26, 0.17, 0.05), paint(0x8e2740, 0.3), [0.01, 0.1, 0.004], [-0.15, 0, 0.08]), part(box(0.27, 0.03, 0.055), gold(), [0.005, 0.185, 0], [-0.15, 0, 0.08]))
    for (let i = 0; i < 6; i++) g.add(part(box(0.065, 0.045, 0.02), paint(0x5f3120, 0.3), [-0.085 + (i % 3) * 0.075, 0.24 + Math.floor(i / 3) * 0.06, 0.015], [-0.15, 0, 0.08]))
    g.add(part(ball(0.04), dark(), [0.12, 0.37, 0])) // alguém já provou
  },
  luva(g) {
    const wool = () => paint(0x3f7fb0, 0.25)
    soft(g, 0, 0.2, 0, 0.12, 0.15, 0.06, 0x3f7fb0)
    g.add(part(tube(0.045, 0.045, 0.13, 6), wool(), [0.13, 0.18, 0], [0, 0, -0.8]), part(ball(0.046), wool(), [0.18, 0.225, 0]), part(tube(0.1, 0.1, 0.09, 8), bone(), [0, 0.05, 0]))
    for (const s of [-1, 1]) g.add(part(box(0.09, 0.018, 0.02), bone(), [0, 0.22, 0.058], [0, 0, s * 0.8]))
  },
  cenoura(g) {
    g.add(part(cone(0.075, 0.36, 8), paint(0xe8792c, 0.25), [0, 0.2, 0], [Math.PI, 0, 0.15]))
    for (let i = 0; i < 5; i++) g.add(part(cone(0.022, 0.16, 4), paint(0x4f8f3a, 0.2), [Math.cos(i * 1.26) * 0.03 - 0.03, 0.44, Math.sin(i * 1.26) * 0.03], [Math.sin(i * 1.26) * 0.4, 0, -Math.cos(i * 1.26) * 0.4]))
    // Era o nariz do boneco de neve, que veio junto.
    soft(g, 0.02, 0.05, 0, 0.13, 0.07, 0.12, 0xf4f7ff)
  },
  peixe(g) {
    soft(g, 0, 0.16, 0, 0.2, 0.09, 0.05, 0x7fa6c4)
    g.add(part(cone(0.09, 0.12, 4), paint(0x5f86a6, 0.2), [-0.23, 0.16, 0], [0, 0, -Math.PI / 2]), part(box(0.1, 0.05, 0.012), paint(0x5f86a6, 0.2), [0, 0.25, 0], [0, 0, 0.2]))
    for (const s of [-1, 1]) g.add(part(ball(0.03), bone(), [0.12, 0.185, s * 0.04]), part(ball(0.014), dark(), [0.128, 0.185, s * 0.066]))
    g.add(part(box(0.3, 0.03, 0.16), paint(color.wood), [0, 0.015, 0]), part(tube(0.012, 0.012, 0.08, 5), paint(color.wood), [0, 0.06, 0]))
  },
  esqui(g) {
    for (const s of [-1, 1]) {
      g.add(part(box(0.06, 0.5, 0.02), paint(0xb23350, 0.25), [s * 0.05, 0.28, 0], [0, 0, s * 0.18]), part(box(0.06, 0.09, 0.02), paint(0xb23350, 0.25), [s * 0.1, 0.55, 0.025], [0.6, 0, s * 0.18]))
      g.add(part(box(0.065, 0.03, 0.03), gold(), [s * 0.045, 0.26, 0], [0, 0, s * 0.18]))
    }
  },
  pantufa(g) {
    soft(g, 0, 0.09, 0.03, 0.1, 0.08, 0.19, 0xe79ab0)
    g.add(part(tube(0.075, 0.085, 0.05, 8), bone(), [0, 0.15, -0.06]))
    for (const s of [-1, 1]) {
      soft(g, s * 0.045, 0.23, 0.12, 0.025, 0.09, 0.018, 0xe79ab0) // orelhas de coelho
      g.add(part(ball(0.018), dark(), [s * 0.045, 0.13, 0.19]))
    }
    g.add(part(ball(0.02), paint(0xb23350, 0.4), [0, 0.1, 0.22]))
  },
  'gelo-seco'(g) {
    for (const [x, y, z, r] of [[-0.07, 0.08, 0, 0.3], [0.09, 0.08, 0.03, -0.2], [0.01, 0.21, 0, 0.6]]) g.add(part(box(0.15, 0.15, 0.15), paint(0xbfe6f5, 0.35), [x, y, z], [0.1, r, 0.05]))
    for (let i = 0; i < 4; i++) soft(g, Math.cos(i * 1.6) * 0.16, 0.04, Math.sin(i * 1.6) * 0.14, 0.09, 0.04, 0.08, 0xf4f7ff)
  },
} satisfies typeof drawings)

/** A silver tray, polished until it works as a mirror. It shows its face to where the person looks. */
function silver(root: THREE.Group) {
  const g = new THREE.Group()
  g.scale.setScalar(0.74)
  root.add(g)
  const shine = () => paint(0xaebad6, 0.3)
  g.add(part(tube(0.24, 0.24, 0.02, 18), shine(), [0, 0.25, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.235, 0.024, 5, 20), paint(0xb9b3c9, 0.25), [0, 0.25, 0]))
  for (const s of [-1, 1]) {
    g.add(part(new THREE.TorusGeometry(0.05, 0.013, 4, 8), gold(), [s * 0.27, 0.25, 0]))
    g.add(part(box(0.03, 0.26, 0.004), bone(), [-0.05, 0.27, s * 0.013], [0, 0, 0.6]), part(box(0.016, 0.16, 0.004), bone(), [0.03, 0.27, s * 0.013], [0, 0, 0.6]))
  }
}
for (let i = 1; i <= 4; i++) drawings[`silver-${i}`] = silver

/** The clothespin goes on the nose, and not in the hand. */
export const PEG = 'clothespin'
/** The rubber heart, that beats in the hand, and the ticket of the queue, with the number to whoever holds it. */
export const beating = { size: 1 }
const HEART = 'rubber-heart'
drawings[HEART] = (g) => heartModel(g)
drawings.ticket = (g) => g.add(part(box(0.17, 0.25, 0.012), paint(color.bone, 0.45), [0, 0.12, 0]), part(box(0.1, 0.02, 0.016), paint(0xa8323f, 0.4), [0, 0.19, 0]))
drawings[PEG] = (g) => {
  const pine = () => paint(0xd8a566, 0.3)
  for (const s of [-1, 1]) g.add(part(box(0.045, 0.3, 0.06), pine(), [s * 0.036, 0.15, 0], [0, 0, s * 0.1]))
  g.add(part(new THREE.TorusGeometry(0.036, 0.013, 5, 10), paint(0xb9b3c9, 0.3), [0, 0.13, 0]), part(new THREE.TorusGeometry(0.036, 0.01, 5, 10), paint(0xb9b3c9, 0.3), [0, 0.13, 0.03]))
}

/** A piece of the map, always with its back to who looks: what is on the edges is only for who holds it. */
function tornMap(g: THREE.Group) {
  const paper = () => paint(0xd9bb7c, 0.35)
  g.add(part(box(0.3, 0.36, 0.012), paper(), [0, 0.2, 0], [-0.14, 0, 0.05]), part(box(0.12, 0.33, 0.012), paper(), [0.15, 0.2, -0.002], [-0.14, 0, -0.12]), part(box(0.12, 0.33, 0.012), paper(), [-0.15, 0.19, -0.002], [-0.14, 0, 0.16]))
  for (const s of [-1, 1]) for (const r of [0.78, -0.78]) g.add(part(box(0.13, 0.024, 0.004), paint(0xa3352f, 0.4), [0, 0.2, s * 0.01], [-0.14, 0, r]))
  g.add(part(new THREE.TorusGeometry(0.085, 0.008, 4, 12), paint(0x8a6a3a, 0.2), [0, 0.2, 0.008], [-0.14, 0, 0]))
}
for (let i = 1; i <= 7; i++) drawings[`torn-${i}`] = tornMap

// The parts of the engine
Object.assign(drawings, {
  'spark-plug'(g) {
    g.add(part(tube(0.05, 0.05, 0.16, 9), bone(), [0, 0.28, 0]), part(tube(0.022, 0.022, 0.08, 7), paint(0xb9b3c9, 0.3), [0, 0.4, 0]), part(tube(0.085, 0.085, 0.07, 6), gold(), [0, 0.17, 0]), part(tube(0.055, 0.05, 0.12, 9), paint(0x8b8fa3, 0.25), [0, 0.08, 0]), part(new THREE.TorusGeometry(0.03, 0.009, 4, 8, Math.PI), paint(0x8b8fa3, 0.25), [0.012, 0.015, 0], [0, 0, Math.PI]))
    g.add(part(ball(0.022), paint(0xbfe9ff, 1), [0.01, 0.005, 0]))
  },
  'fan-belt'(g) {
    const rubber = part(new THREE.TorusGeometry(0.17, 0.034, 5, 18), paint(0x2c2733, 0.2), [0, 0.22, 0])
    rubber.scale.set(0.75, 1.1, 1)
    g.add(rubber)
    for (let i = 0; i < 12; i++) g.add(part(box(0.02, 0.03, 0.075), paint(0x5d5568, 0.3), [Math.cos(i * 0.524) * 0.112, 0.22 + Math.sin(i * 0.524) * 0.165, 0], [0, 0, i * 0.524]))
    g.add(part(box(0.1, 0.05, 0.075), paint(0xe79ab0, 0.4), [0.125, 0.22, 0], [0, 0, 0.1])) // a plaster on the crack
  },
  'extra-screw'(g) {
    const steel = () => paint(0xb9b3c9, 0.3)
    g.add(part(tube(0.12, 0.12, 0.06, 6), steel(), [0, 0.36, 0]), part(tube(0.055, 0.05, 0.3, 8), steel(), [0, 0.18, 0]), part(cone(0.05, 0.07, 8), steel(), [0, 0, 0], [Math.PI, 0, 0]), part(box(0.18, 0.02, 0.03), dark(), [0, 0.392, 0]))
    for (let i = 0; i < 6; i++) g.add(part(new THREE.TorusGeometry(0.056, 0.011, 4, 10), gold(), [0, 0.06 + i * 0.042, 0], [Math.PI / 2 + 0.16, 0, 0]))
  },
} satisfies typeof drawings)

const sides = new Map<number, THREE.MeshLambertMaterial>()
/** Folha fina, pintada dos dois lados. */
function both(c: number) {
  let m = sides.get(c)
  if (!m) {
    m = paint(c, 0.25).clone()
    m.side = THREE.DoubleSide
    sides.set(c, m)
  }
  return m
}

/** Um ingrediente. O que não tiver desenho vira uma caixinha, para nunca sumir da casa. */
export function itemModel(id: string) {
  const g = new THREE.Group()
  if (drawings[id]) drawings[id](g)
  else g.add(part(box(0.25, 0.25, 0.25), gold(), [0, 0.125, 0]))
  bake(g)
  return g
}

/** O que vai em cima da bandeja, em pedaços que balançam cada um por si. */
export type Serving = 'tacas' | 'jantar' | 'bolo'

const servings: Record<Serving, () => { g: THREE.Group; at: [number, number, number] }[]> = {
  tacas: () => Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Group()
    g.add(part(tube(0.035, 0.04, 0.01, 8), bone(), [0, 0.005, 0]), part(tube(0.008, 0.008, 0.08, 5), bone(), [0, 0.05, 0]), part(tube(0.045, 0.02, 0.09, 8), paint(0x8e2740, 0.35), [0, 0.13, 0]), part(tube(0.047, 0.046, 0.02, 8), bone(), [0, 0.182, 0]))
    return { g, at: [i ? Math.cos(i * 1.257) * 0.15 : 0, 0.025, i ? Math.sin(i * 1.257) * 0.15 : 0] }
  }),
  jantar: () => {
    const [lid, cup, bud] = [new THREE.Group(), new THREE.Group(), new THREE.Group()]
    lid.add(part(tube(0.15, 0.15, 0.014, 14), bone(), [0, 0.007, 0]), part(new THREE.SphereGeometry(0.135, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), paint(0xc9c4d8, 0.25), [0, 0.015, 0]), part(ball(0.024), gold(), [0, 0.165, 0]))
    cup.add(part(tube(0.045, 0.035, 0.09, 8), paint(0x58b7a4, 0.3), [0, 0.045, 0]), part(tube(0.04, 0.04, 0.01, 8), paint(0x4a2417, 0.3), [0, 0.088, 0]))
    bud.add(part(tube(0.022, 0.03, 0.1, 7), paint(0x8fa3e8, 0.3), [0, 0.05, 0]), part(tube(0.006, 0.006, 0.12, 4), paint(0x4f8f3a, 0.3), [0, 0.15, 0], [0, 0, 0.2]), part(ball(0.035), paint(0xe0533d, 0.4), [-0.012, 0.22, 0]))
    return [{ g: lid, at: [-0.05, 0.025, 0] }, { g: cup, at: [0.17, 0.025, 0.08] }, { g: bud, at: [0.17, 0.025, -0.1] }]
  },
  bolo: () => {
    const tiers = [[0.21, 0.13, 0xf6e7ee], [0.15, 0.12, 0xf2b9c8], [0.095, 0.11, 0xf6e7ee]].map(([r, h, c], i) => {
      const g = new THREE.Group()
      g.add(part(tube(r, r, h, 12), paint(c, 0.25), [0, h / 2, 0]))
      for (let k = 0; k < 8 - i * 2; k++) g.add(part(ball(0.022), paint(0xffffff, 0.3), [Math.cos((k / (8 - i * 2)) * 6.283) * r, h * 0.96, Math.sin((k / (8 - i * 2)) * 6.283) * r]))
      return { g, at: [0, 0.025 + [0, 0.13, 0.25][i], 0] as [number, number, number] }
    })
    const top = new THREE.Group() // o noivo já está meio de lado
    top.add(part(tube(0.012, 0.035, 0.1, 7), bone(), [-0.025, 0.05, 0]), part(ball(0.02), paint(0xe0a88a, 0.3), [-0.025, 0.115, 0]), part(tube(0.018, 0.022, 0.09, 6), dark(), [0.03, 0.045, 0], [0, 0, -0.45]), part(ball(0.02), paint(0xe0a88a, 0.3), [0.062, 0.1, 0]))
    return [...tiers, { g: top, at: [0, 0.385, 0] }]
  },
}

/** O que a bandeja deste enredo leva. Quem troca é setPlot, em main.ts. */
export const menu: { serving: Serving } = { serving: 'tacas' }

/** A bandeja, com o que ela leva. `tilt` a entorta conforme ela balança, de 0 a 1. */
export class Tray {
  readonly serving = menu.serving
  root = new THREE.Group()
  private pieces: THREE.Group[] = []
  private shown = 0
  private clock = 0

  constructor() {
    const plate = new THREE.Group()
    const silver = () => paint(0xb9b3c9, 0.2)
    plate.add(part(tube(0.27, 0.24, 0.025, 14), silver(), [0, 0.0125, 0]), part(new THREE.TorusGeometry(0.262, 0.014, 4, 16), silver(), [0, 0.03, 0], [Math.PI / 2, 0, 0]))
    for (const s of [-1, 1]) plate.add(part(new THREE.TorusGeometry(0.05, 0.012, 4, 8), gold(), [s * 0.3, 0.02, 0], [Math.PI / 2, 0, 0]))
    this.root.add(plate)
    for (const { g, at } of servings[this.serving]()) {
      g.position.set(...at)
      g.userData.home = g.position.clone()
      g.userData.moves = true
      this.root.add(g)
      this.pieces.push(g)
    }
    bake(this.root)
  }

  tilt(dt: number, sway: number) {
    this.clock += dt * (4 + sway * 7)
    this.shown += (sway - this.shown) * Math.min(1, dt * 10)
    const s = this.shown
    this.root.rotation.z = Math.sin(this.clock) * 0.42 * s
    this.root.rotation.x = Math.sin(this.clock * 0.77 + 1) * 0.3 * s
    const high = this.serving === 'bolo'
    this.pieces.forEach((g, i) => {
      const home = g.userData.home as THREE.Vector3
      const reach = high ? 0.3 + home.y * 3 : 1 // no bolo, o andar de cima escorrega mais
      g.position.set(home.x - Math.sin(this.clock) * 0.07 * s * reach, home.y, home.z + Math.sin(this.clock * 0.77 + 1) * 0.05 * s * reach)
      g.rotation.z = Math.sin(this.clock * 1.3 + i * 1.7) * (high ? 0.1 : 0.3) * s
    })
  }
}

/** O que uma pessoa tem nas mãos agora. */
export interface Load {
  peel: boolean
  item?: string
  tray?: boolean
  sway?: number
  /** Segura uma ponta do que se leva em dupla. */
  load?: boolean
  /** The number of the suspect, for the photo of the police. */
  slate?: number
}

export const emptyHands: Load = { peel: false }

/** The slate that a suspect holds, with the number to the front. */
function slate(n: number) {
  const g = new THREE.Group()
  g.add(part(box(0.4, 0.29, 0.03), paint(color.woodLight, 0.1), [0, 0, 0]))
  const face = lettering(String(n), 0.34, 0.23, { back: '#241a2c', front: '#f1e6cf' })
  face.position.z = -0.017
  face.rotation.y = Math.PI
  g.add(face)
  return g
}

/** As mãos de alguém: guarda os modelos e mostra só o que a pessoa leva. */
export class Hands {
  root = new THREE.Group()
  private peel = peelModel()
  private tray?: Tray
  private item?: THREE.Group
  private itemId = ''
  private slate?: THREE.Group
  private number = 0

  constructor() {
    this.root.add(this.peel)
    this.show(0, emptyHands)
  }

  show(dt: number, load: Load) {
    this.peel.visible = load.peel
    if ((load.item ?? '') !== this.itemId) {
      this.itemId = load.item ?? ''
      this.item?.removeFromParent()
      this.item = this.itemId ? itemModel(this.itemId) : undefined
      if (this.item) this.root.add(this.item)
    }
    if (this.itemId === HEART) this.item?.scale.setScalar(beating.size)
    if ((load.slate ?? 0) !== this.number) {
      this.number = load.slate ?? 0
      this.slate?.removeFromParent()
      this.slate?.children.forEach((c) => (c as THREE.Mesh).geometry.dispose())
      this.slate = this.number ? slate(this.number) : undefined
      if (this.slate) this.root.add(this.slate)
    }
    if (load.tray && this.tray?.serving !== menu.serving) {
      this.tray?.root.removeFromParent()
      this.root.add((this.tray = new Tray()).root)
    }
    if (!this.tray) return
    this.tray.root.visible = !!load.tray
    if (load.tray) this.tray.tilt(dt, load.sway ?? 0)
  }
}

/** As mãos de quem está olhando, na frente da câmera. */
export class OwnHands {
  private hands = new Hands()

  constructor() {
    camera.add(this.hands.root)
  }

  draw(dt: number, load: Load) {
    const { root } = this.hands
    this.hands.show(dt, load)
    const breath = Math.sin(performance.now() / 420) * 0.004
    if (load.tray) {
      root.position.set(0, -0.36 + breath, -0.55)
      root.rotation.set(0.12, 0, 0)
      root.scale.setScalar(0.8)
    } else if (load.item === PEG) {
      // The person sees the tip of the own nose, with this on it.
      root.position.set(0, -0.35 + breath, -0.42)
      root.rotation.set(-0.7, 0, 0.12)
      root.scale.setScalar(0.5)
    } else if (load.item === HEART) {
      // It looks back at whoever holds it, and it does not like what it sees.
      root.position.set(0.25 + (beating.size - 1) * 0.06, -0.33 + breath, -0.55)
      root.rotation.set(0.1, -0.35 + Math.sin(performance.now() / 260) * 0.12, 0)
      root.scale.setScalar(0.46)
    } else if (load.item) {
      root.position.set(0.27, -0.33 + breath, -0.5)
      root.rotation.set(0.1, Math.PI + 0.5, 0)
      root.scale.setScalar(0.6)
    } else {
      root.position.set(0.24, -0.225 + breath, -0.42)
      root.rotation.set(0.5, 0.4, -0.2)
      root.scale.setScalar(0.5)
    }
  }
}
