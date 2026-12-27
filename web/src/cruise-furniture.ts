import * as THREE from 'three'
import { piece, whole } from './assets'
import type { Maker } from './furniture'
import { hinged, type Gadget } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, gold, ink, iron, lettering } from './props'
import { surface, tiledBox } from './surfaces'

// The furniture of the cruise ship. Back to -z and front to +z; w is the width and d the depth.

const white = () => paint(0xe9e4ee, 0.08)
const navy = () => paint(0x23365c)
const orange = () => paint(0xe0702c, 0.15)
const steel = () => paint(0x8b8fa3)

/** The killer's best friend. */
export function bucket() {
  const g = new THREE.Group()
  g.add(part(tube(0.19, 0.14, 0.32, 10), steel(), [0, 0.16, 0]), part(tube(0.165, 0.165, 0.01, 10), ink(), [0, 0.318, 0]), part(new THREE.TorusGeometry(0.19, 0.014, 4, 12), iron(), [0, 0.32, 0], [Math.PI / 2, 0, 0]))
  g.add(part(new THREE.TorusGeometry(0.19, 0.01, 4, 10, Math.PI), iron(), [0, 0.3, 0], [0.9, 0, 0]))
  return g
}

export const cruiseFurniture: Record<string, Maker> = {
  bunk: whole('bunk'),

  bulwark(w, h, d, g) {
    const long = Math.max(w, d)
    const across = w < d
    const add = (o: THREE.Object3D) => {
      if (across) o.rotation.y = Math.PI / 2
      g.add(o)
    }
    add(part(box(long, h - 0.06, 0.13), white(), [0, (h - 0.06) / 2, 0]))
    add(part(box(long, 0.14, 0.15), navy(), [0, 0.28, 0]))
    add(part(box(long, 0.08, 0.24), paint(color.woodLight), [0, h - 0.03, 0]))
  },

  dumbwaiter(w, h, d, g) {
    g.add(part(box(w, h, d), steel(), [0, h / 2, 0]), part(box(w - 0.24, 0.8, 0.04), ink(), [0, 1.1, d / 2]))
    for (const s of [-1, 1]) g.add(part(box(0.05, 0.9, 0.06), gold(), [s * (w / 2 - 0.1), 1.1, d / 2 + 0.01]))
    g.add(part(box(w - 0.24, 0.3, 0.05), white(), [0, 1.38, d / 2 + 0.01], [0, 0, 0.05])) // the hatch never closes all the way
    const sign = lettering('Só pratos.\nPRATOS.', 0.7, 0.26, { back: '#b23350', front: '#ffffff' })
    sign.position.set(0, 0.42, d / 2 + 0.006)
    g.add(sign)
  },

  buffet(_w, h, _d, g) {
    g.add(piece('buffet'))
    // The ice sculpture was a swan. It is melting, and by now it looks like somebody else.
    const swan = piece('buffet', 'ice') as THREE.Mesh
    swan.material = new THREE.MeshLambertMaterial({ color: 0x8cc4e0, emissive: 0x2f7fa8, emissiveIntensity: 0.3, transparent: true, opacity: 0.85, flatShading: true })
    const sign = lettering('Um camarão\npor pessoa', 0.5, 0.24)
    sign.position.set(-0.62, h + 0.16, 0.42)
    sign.rotation.x = -0.25
    g.add(swan, sign)
  },

  stretcher(w, h, d, g) {
    g.add(part(box(w, 0.06, d - 0.1), steel(), [0, h - 0.2, 0]), part(box(w - 0.06, 0.14, d - 0.14), paint(0x7fc4b0, 0.1), [0, h - 0.1, 0]), part(box(0.36, 0.1, d * 0.6), bone(), [-w / 2 + 0.26, h + 0.02, 0], [0, 0, 0.15]))
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(box(0.04, h - 0.26, 0.04), steel(), [x * (w / 2 - 0.12), (h - 0.2) / 2 + 0.06, z * (d / 2 - 0.12)]), part(tube(0.06, 0.06, 0.04, 9), ink(), [x * (w / 2 - 0.12), 0.06, z * (d / 2 - 0.12)], [Math.PI / 2, 0, 0]))
    for (const x of [-0.3, 0.4]) g.add(part(box(0.09, 0.02, d - 0.08), paint(0x8a5a34), [x, h - 0.02, 0]), part(box(0.1, 0.03, 0.12), gold(), [x, h - 0.01, 0])) // straps, for the waves
  },

  console(w, h, d, g) {
    g.add(part(box(w, h - 0.12, d), navy(), [0, (h - 0.12) / 2, 0]), part(box(w + 0.04, 0.08, d + 0.04), paint(color.woodLight), [0, h - 0.08, 0]), part(box(w - 0.12, 0.04, d - 0.14), steel(), [0, h - 0.02, 0], [0.12, 0, 0]))
    const tints = [0xe0533d, 0xeab13c, 0x4fc4ac, 0x8c9dff]
    for (let i = 0; i < 10; i++) g.add(part(ball(0.032), paint(tints[i % 4], 0.8), [-w / 2 + 0.18 + (i % 5) * ((w - 0.36) / 4), h + 0.015 - Math.floor(i / 5) * 0.02, -0.12 + Math.floor(i / 5) * 0.2]))
    const sign = lettering('Se apitar,\nfinja que sabe', 0.56, 0.2, { back: '#f1e6cf', front: '#23365c' })
    sign.position.set(0, h * 0.5, d / 2 + 0.006)
    g.add(sign)
  },

  pool(w, h, d, g) {
    const rim = surface('piso-azulejo', { tint: 0xbfd8e0 })
    for (const s of [-1, 1]) g.add(part(tiledBox(w, h, 0.34, 1.6), rim, [0, h / 2, s * (d / 2 - 0.17)]), part(tiledBox(0.34, h, d - 0.68, 1.6), rim, [s * (w / 2 - 0.17), h / 2, 0]))
    g.add(part(box(w - 0.6, 0.02, d - 0.6), new THREE.MeshLambertMaterial({ color: 0x37b3c4, emissive: 0x1f8fa3, emissiveIntensity: 0.7 }), [0, h - 0.1, 0]))
    for (const [x, z, s] of [[-1.4, 0.6, 0.8], [0.6, -0.7, 1.1], [1.7, 0.5, 0.7]]) g.add(part(box(s, 0.012, 0.05), paint(0x9fe6ee, 0.6), [x, h - 0.085, z], [0, 0.3 * s, 0]))
    for (const s of [-1, 1]) g.add(part(new THREE.TorusGeometry(0.26, 0.025, 5, 10, Math.PI), steel(), [w / 2 - 0.3, h + 0.05, s * 0.24], [0, 0, 0]))
    const sign = lettering('Proibido correr.\nInclusive dele.', 0.9, 0.3, { back: '#ffffff', front: '#b23350' })
    sign.position.set(0.4, h * 0.5, d / 2 + 0.008)
    g.add(sign)
  },

  'deck-bar'(_w, _h, _d, g) {
    const sign = lettering('Bar do Náufrago', 1.7, 0.3, { back: '#23365c', front: '#eab13c' })
    sign.position.set(0, 0.62, 0.5)
    g.add(piece('deck-bar'), sign)
  },

  funnel(w, h, _d, g) {
    const r = w / 2
    g.add(part(tube(r * 0.92, r, h + 1, 14), paint(0xb23350), [0, (h + 1) / 2, 0]), part(tube(r * 0.95, r * 0.97, 0.7, 14), white(), [0, h * 0.62, 0]), part(tube(r * 0.96, r * 0.93, 0.4, 14), ink(), [0, h + 1, 0]))
    const sign = lettering('NÃO É UMA PORTA', 1.5, 0.3, { back: '#e9e4ee', front: '#b23350' })
    sign.position.set(0, 1.5, r + 0.02)
    g.add(sign)
    for (let i = 0; i < 7; i++) g.add(part(box(0.42, 0.045, 0.07), steel(), [r + 0.05, 0.4 + i * 0.42, 0], [0, Math.PI / 2, 0]))
  },

  lifeboat(w, h, d, g) {
    g.add(piece('lifeboat'))
    // The davits. Nobody has tested them.
    for (const s of [-1, 1]) {
      g.add(part(tube(0.05, 0.05, h + 0.9, 6), white(), [s * (w / 2 - 0.35), (h + 0.9) / 2, -d / 2 - 0.02]))
      g.add(part(box(0.07, 0.07, d * 0.7), white(), [s * (w / 2 - 0.35), h + 0.88, -d * 0.18]), part(box(0.02, 0.6, 0.02), ink(), [s * (w / 2 - 0.35), h + 0.55, 0.1]))
    }
    const sign = lettering('Cabem 8.\nNão contem.', 0.8, 0.3, { back: '#e9e4ee', front: '#23365c' })
    sign.position.set(0, 0.55, 0.51)
    sign.rotation.x = 0.26 // the hull opens upwards
    g.add(sign)
  },

  'vest-chest'(_w, _h, _d, g) {
    const sign = lettering('Coletes: 3\nHóspedes: 600', 0.8, 0.28, { back: '#23365c', front: '#ffffff' })
    sign.position.set(0, 0.33, 0.283)
    g.add(piece('vest-chest'), sign)
  },

  'deck-chair'(w, _h, d, g) {
    const chair = piece('deck-chair')
    chair.rotation.y = d >= w ? 0 : Math.PI / 2
    g.add(chair)
  },

  crate(w, h, d, g) {
    const body = piece('crate')
    body.scale.set(w / 1.6, h / 1.6, d / 1.6)
    g.add(body)
    for (const [turn, text] of [[0, 'FRÁGIL'], [1, 'ESTE LADO\nPARA ALGUM LADO'], [2, 'NÃO É\nQUEIJO'], [3, 'FRÁGIL']] as const) {
      const face = new THREE.Group()
      face.rotation.y = (turn * Math.PI) / 2
      const label = lettering(text, w * 0.6, h * 0.26, { back: '#c79257', front: '#3a2024' })
      label.position.set(0, h * 0.55, (turn % 2 ? w : d) * 0.469)
      label.rotation.z = 0.06
      face.add(label)
      g.add(face)
    }
  },
}

/** What moves by itself. */
export const cruiseGadgets: Record<string, (w: number, h: number, d: number, g: THREE.Group) => Gadget> = {
  engine(_w, _h, _d, g) {
    g.add(piece('engine'))
    for (const s of [-1, 1]) {
      const dial = lettering('Quase\nbom', 0.5, 0.5, { back: '#f1e6cf', front: '#b23350' })
      dial.geometry = new THREE.CircleGeometry(0.26, 14)
      dial.position.set(-1.47, 0.76, s * 1.225)
      if (s < 0) dial.rotation.y = Math.PI
      g.add(dial)
    }
    // The flywheel turns, whatever anyone does.
    const wheel = hinged(g, 'engine', 'flywheel')
    return { update: ({ time }) => void (wheel.rotation.x = time * 1.4) }
  },
}

/** A rubber duck, and it knows something. */
export function duck() {
  const g = new THREE.Group()
  const yellow = 0xf2c230
  blob(g, yellow, 0, 0.1, 0.02, 0.2, 0.13, 0.25, 0.3)
  blob(g, yellow, 0, 0.3, -0.12, 0.13, 0.13, 0.13, 0.3)
  g.add(part(new THREE.ConeGeometry(0.06, 0.13, 5), orange(), [0, 0.28, -0.28], [-Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) g.add(part(ball(0.04), bone(), [s * 0.06, 0.35, -0.21]), part(ball(0.018), ink(), [s * 0.055, 0.355, -0.245]))
  g.add(part(tube(0.12, 0.12, 0.02, 9), paint(color.bottle), [0, 0.42, -0.1]), part(tube(0.07, 0.08, 0.1, 8), paint(color.bottle), [0, 0.47, -0.1])) // the hat is not a coincidence
  return g
}

/** Beach ball: three colors that show how it spins. */
export function beachBall(r: number) {
  const g = new THREE.Group()
  for (let i = 0; i < 6; i++) g.add(part(new THREE.SphereGeometry(r, 4, 8, (i * Math.PI) / 3, Math.PI / 3), paint([0xb23350, 0xf1e6cf, 0x3f6ea0][i % 3], 0.2)))
  return g
}
