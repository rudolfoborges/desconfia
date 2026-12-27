import * as THREE from 'three'
import type { Maker } from './furniture'
import { moving, type Gadget } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, dark, gold, ink, iron, lettering, wood } from './props'
import { surface, tiledBox } from './surfaces'

// The furniture of the cruise ship, still in blocks. Back to -z and front to +z; w is the width and d the depth.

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
  bunk(w, h, d, g) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(box(0.07, h, 0.07), white(), [x * (w / 2 - 0.035), h / 2, z * (d / 2 - 0.035)]))
    for (const [y, tint] of [[0.36, 0x3f6ea0], [1.28, 0xb23350]]) {
      g.add(part(box(w, 0.1, d), white(), [0, y, 0]), part(box(w - 0.12, 0.13, d - 0.1), bone(), [0, y + 0.11, 0]), part(box(w * 0.62, 0.05, d - 0.06), paint(tint, 0.08), [w * 0.14, y + 0.19, 0]))
      g.add(part(box(0.34, 0.1, d * 0.62), bone(), [-w / 2 + 0.28, y + 0.21, 0], [0, 0, 0.12]))
    }
    for (let i = 0; i < 5; i++) g.add(part(box(0.34, 0.04, 0.04), wood(), [w / 2 - 0.26, 0.3 + i * 0.28, d / 2 + 0.02]))
    for (const x of [0.09, 0.43]) g.add(part(box(0.04, h, 0.04), wood(), [w / 2 - x, h / 2, d / 2 + 0.02]))
  },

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

  buffet(w, h, d, g) {
    g.add(part(box(w, h - 0.06, d - 0.16), white(), [0, (h - 0.06) / 2, 0]), part(box(w + 0.06, 0.06, d), paint(color.woodLight), [0, h - 0.03, 0]))
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.add(part(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 10, 1, false, 0, Math.PI), paint(0xb23350, 0.1), [-w / 2 + 0.28 + i * ((w - 0.56) / 8), h - 0.08, s * (d / 2 - 0.07)], [Math.PI / 2, s > 0 ? 0 : Math.PI, Math.PI / 2]))
    // The ice sculpture was a swan. It is melting, and by now it looks like somebody else.
    const ice = new THREE.MeshLambertMaterial({ color: 0xcfeafb, emissive: 0x4f9fc4, emissiveIntensity: 0.35, transparent: true, opacity: 0.75 })
    const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, r = 0) => g.add(part(geo, ice, [x, h + y, z], [0, 0, r]))
    add(tube(0.3, 0.36, 0.12, 10), 0, 0.06, 0)
    add(ball(0.26), 0, 0.3, 0)
    add(tube(0.07, 0.1, 0.5, 7), 0.16, 0.62, 0, -0.25)
    add(ball(0.13), 0.24, 0.9, 0)
    add(new THREE.ConeGeometry(0.07, 0.4, 6), 0.48, 0.84, 0, -Math.PI / 2 - 0.25)
    add(tube(0.26, 0.26, 0.03, 10), 0.22, 1.01, 0, 0.1) // the brim of a hat
    add(tube(0.13, 0.15, 0.14, 8), 0.21, 1.08, 0, 0.1)
    for (const [x, tint] of [[-1.8, 0xe0702c], [-1.15, 0x4f8f5a], [1.15, 0xeab13c], [1.8, 0xe79ab0]]) {
      g.add(part(tube(0.34, 0.26, 0.05, 12), steel(), [x, h + 0.03, 0]))
      for (let i = 0; i < 5; i++) blob(g, tint, x + Math.cos(i * 1.3) * 0.17, h + 0.1, Math.sin(i * 1.3) * 0.17, 0.09, 0.07, 0.09, 0.2)
    }
    const sign = lettering('Um camarão\npor pessoa', 0.5, 0.24)
    sign.position.set(-0.62, h + 0.16, 0.42)
    sign.rotation.x = -0.25
    g.add(sign)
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

  'deck-bar'(w, h, d, g) {
    g.add(part(box(w, h - 0.08, d - 0.3), paint(0x8a5a34), [0, (h - 0.08) / 2, -0.05]), part(box(w + 0.2, 0.08, d), paint(color.woodLight), [0, h - 0.04, 0]))
    for (let i = 0; i < 9; i++) g.add(part(tube(0.06, 0.06, h - 0.1, 6), paint(i % 2 ? 0xc79257 : 0xb07f45), [-w / 2 + 0.14 + i * ((w - 0.28) / 8), (h - 0.1) / 2, d / 2 - 0.2]))
    for (const x of [-1, 1]) g.add(part(tube(0.05, 0.05, 2.5, 6), wood(), [x * (w / 2 - 0.08), 1.25, -d / 2 + 0.2]))
    // The straw roof, a bit too short for the rain
    for (let i = 0; i < 12; i++) g.add(part(new THREE.ConeGeometry(0.2, 0.6, 5), paint(i % 2 ? 0xd9a441 : 0xc08a34, 0.12), [-w / 2 + 0.05 + i * ((w - 0.1) / 11), 2.45, 0.1], [0.5, 0, 0]))
    g.add(part(box(w + 0.3, 0.12, d), paint(0xb07f45), [0, 2.72, -0.1], [0.14, 0, 0]))
    const sign = lettering('Bar do Náufrago', 1.7, 0.3, { back: '#23365c', front: '#eab13c' })
    sign.position.set(0, 0.62, d / 2 - 0.12)
    g.add(sign)
    for (const [x, tint] of [[-0.8, 0x4f8f5a], [-0.6, 0xb23350], [0.75, 0x3f6ea0]]) g.add(part(tube(0.05, 0.06, 0.26, 7), paint(tint, 0.2), [x, h + 0.13, -0.2]), part(tube(0.02, 0.03, 0.1, 6), paint(tint, 0.2), [x, h + 0.3, -0.2]))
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
    const hull = part(new THREE.CylinderGeometry(d / 2, d * 0.28, h * 0.62, 10), orange(), [0, h * 0.42, 0])
    hull.scale.x = w / d
    const lid = part(new THREE.SphereGeometry(d / 2 + 0.03, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), paint(0xd9cfb4), [0, h * 0.72, 0])
    lid.scale.set(w / d, 0.55, 1)
    g.add(hull, lid)
    for (const s of [-1, 1]) {
      g.add(part(box(0.3, 0.2, d * 0.8), wood(), [s * w * 0.26, 0.1, 0]), part(tube(0.05, 0.05, h + 0.9, 6), white(), [s * (w / 2 - 0.35), (h + 0.9) / 2, -d / 2 - 0.02]))
      g.add(part(box(0.07, 0.07, d * 0.7), white(), [s * (w / 2 - 0.35), h + 0.88, -d * 0.18]), part(box(0.02, 0.6, 0.02), ink(), [s * (w / 2 - 0.35), h + 0.55, 0.1]))
    }
    const sign = lettering('Cabem 8.\nNão contem.', 0.8, 0.3, { back: '#e9e4ee', front: '#23365c' })
    sign.position.set(0, h * 0.45, d / 2 - 0.02)
    sign.rotation.x = -0.24
    g.add(sign)
  },

  'vest-chest'(w, h, d, g) {
    g.add(part(box(w, h - 0.14, d), white(), [0, (h - 0.14) / 2, 0]), part(box(w + 0.06, 0.1, d + 0.06), navy(), [0, h - 0.06, 0.02], [-0.1, 0, 0]))
    for (const x of [-0.4, 0.05, 0.42]) g.add(part(box(0.3, 0.1, 0.1), orange(), [x, h - 0.12, d / 2 + 0.03], [0.4, x, 0]))
    const sign = lettering('Coletes: 3\nHóspedes: 600', 0.8, 0.3, { back: '#23365c', front: '#ffffff' })
    sign.position.set(0, h * 0.4, d / 2 + 0.006)
    g.add(sign)
  },

  'deck-chair'(w, h, d, g) {
    const [long, wide] = [Math.max(w, d), Math.min(w, d)]
    const chair = new THREE.Group()
    chair.rotation.y = d >= w ? 0 : Math.PI / 2
    for (const x of [-1, 1]) chair.add(part(box(0.05, 0.05, long * 0.66), wood(), [x * (wide / 2 - 0.03), h * 0.7, long * 0.16]), part(box(0.05, 0.05, 0.85), wood(), [x * (wide / 2 - 0.03), h + 0.2, -long * 0.32], [0.75, 0, 0]))
    for (const x of [-1, 1]) for (const z of [-0.1, 0.45]) chair.add(part(box(0.05, h * 0.7, 0.05), wood(), [x * (wide / 2 - 0.05), h * 0.35, long * z]))
    for (let i = 0; i < 5; i++) chair.add(part(box(wide * 0.19, 0.03, long * 0.64), paint(i % 2 ? 0xf1e6cf : 0x3f6ea0, 0.1), [(i - 2) * wide * 0.185, h * 0.74, long * 0.16]), part(box(wide * 0.19, 0.03, 0.8), paint(i % 2 ? 0xf1e6cf : 0x3f6ea0, 0.1), [(i - 2) * wide * 0.185, h + 0.23, -long * 0.32], [0.75, 0, 0]))
    g.add(chair)
  },

  crate(w, h, d, g) {
    g.add(part(box(w - 0.08, h - 0.08, d - 0.08), paint(0x9a7046), [0, h / 2, 0]))
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(box(0.12, h, 0.12), wood(), [x * (w / 2 - 0.06), h / 2, z * (d / 2 - 0.06)]))
    for (const y of [0.06, h - 0.06]) for (const s of [-1, 1]) g.add(part(box(w, 0.12, 0.1), wood(), [0, y, s * (d / 2 - 0.05)]), part(box(0.1, 0.12, d), wood(), [s * (w / 2 - 0.05), y, 0]))
    for (const [turn, text] of [[0, 'FRÁGIL'], [1, 'ESTE LADO\nPARA ALGUM LADO'], [2, 'NÃO É\nQUEIJO'], [3, 'FRÁGIL']] as const) {
      const face = new THREE.Group()
      face.rotation.y = (turn * Math.PI) / 2
      const label = lettering(text, w * 0.6, h * 0.26, { back: '#c79257', front: '#3a2024' })
      label.position.set(0, h * 0.55, (turn % 2 ? w : d) / 2 - 0.03)
      label.rotation.z = 0.06
      face.add(label)
      g.add(face)
    }
  },
}

/** What moves by itself. */
export const cruiseGadgets: Record<string, (w: number, h: number, d: number, g: THREE.Group) => Gadget> = {
  engine(w, h, d, g) {
    g.add(part(box(w, 0.3, d), iron(), [0, 0.15, 0]), part(box(w - 0.5, h * 0.52, d - 0.8), paint(0x3f6f5a), [0, 0.3 + h * 0.26, 0]))
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.9 + i * ((w - 1.8) / 3)
      g.add(part(tube(0.42, 0.46, h * 0.36, 9), paint(0x5a8f74), [x, h * 0.8, 0]), part(tube(0.3, 0.3, 0.14, 9), gold(), [x, h - 0.02, 0]))
      for (const s of [-1, 1]) g.add(part(tube(0.12, 0.12, d * 0.42, 7), paint(0xb0603a), [x, h * 0.62, s * d * 0.3], [Math.PI / 2, 0, 0]))
    }
    for (const s of [-1, 1]) {
      g.add(part(tube(0.15, 0.15, w - 0.3, 8), paint(0xb0603a), [0, h * 0.62, s * (d / 2 - 0.2)], [0, 0, Math.PI / 2]))
      const dial = lettering('Quase\nbom', 0.5, 0.5, { back: '#f1e6cf', front: '#b23350' })
      dial.geometry = new THREE.CircleGeometry(0.26, 14)
      dial.position.set(-w * 0.2, h * 0.36, s * (d / 2 - 0.38))
      if (s < 0) dial.rotation.y = Math.PI
      g.add(dial)
    }
    // The flywheel turns, whatever anyone does.
    const wheel = moving(g, w / 2 - 0.05, 1.05, 0)
    wheel.add(part(new THREE.TorusGeometry(0.72, 0.1, 6, 14), iron(), [0, 0, 0], [0, Math.PI / 2, 0]))
    for (let i = 0; i < 3; i++) wheel.add(part(box(0.08, 1.4, 0.12), gold(), [0, 0, 0], [(i * Math.PI) / 3, 0, 0]))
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

/** A melon that ran away from the buffet. */
export function melon(r: number) {
  const g = new THREE.Group()
  blob(g, 0x4f8f5a, 0, 0, 0, r, r, r, 0.15)
  for (let i = 0; i < 4; i++) g.add(part(new THREE.TorusGeometry(r, 0.018, 4, 12), paint(0x9fcf5a, 0.2), [0, 0, 0], [0, (i * Math.PI) / 4, 0]))
  for (const s of [-1, 1]) g.add(part(ball(0.05), bone(), [s * 0.07, 0.05, -r + 0.01]), part(ball(0.022), dark(), [s * 0.07, 0.05, -r - 0.035]))
  return g
}

