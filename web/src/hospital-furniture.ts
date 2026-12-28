import * as THREE from 'three'
import type { Maker } from './furniture'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, gold, ink, iron, lettering } from './props'

// The furniture of the hospital, in blocks. Back to -z and front to +z; w is the width and d the depth.

const enamel = () => paint(0xc3cbbf)
const mint = () => paint(0x7fa597)
const steel = () => paint(0x8b949c)
const rust = () => paint(0x7d4a2c)
const sheet = () => paint(0xcfd2c6)
const red = () => paint(0xa8323f, 0.1)
const glow = (c: number, power = 0.9) => paint(c, power)

type G = THREE.Object3D
const put = (g: G, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, tilt: [number, number, number] = [0, 0, 0]) => void g.add(part(box(w, h, d), m, [x, y, z], tilt))
const rod = (g: G, r: number, h: number, m: THREE.Material, x: number, y: number, z: number, tilt: [number, number, number] = [0, 0, 0]) => void g.add(part(tube(r, r, h, 6), m, [x, y, z], tilt))
const wheel = (g: G, r: number, x: number, z: number) => void g.add(part(new THREE.TorusGeometry(r, r * 0.22, 4, 12), ink(), [x, r, z], [0, Math.PI / 2, 0]))

/** A flat top on four legs with little wheels. `long` runs along x or z, whichever is bigger. */
export function trolley(g: G, w: number, h: number, d: number) {
  put(g, w, 0.05, d, steel(), 0, h - 0.2, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    rod(g, 0.022, h - 0.28, steel(), x * (w / 2 - 0.08), h / 2 - 0.06, z * (d / 2 - 0.08))
    g.add(part(ball(0.05, 1), ink(), [x * (w / 2 - 0.08), 0.05, z * (d / 2 - 0.08)]))
  }
}

/** A mattress with a sheet that hangs, on the longer side. */
export function bedding(g: G, w: number, h: number, d: number) {
  const along = w > d
  put(g, w - 0.06, 0.14, d - 0.06, sheet(), 0, h - 0.08, 0)
  put(g, along ? 0.34 : w * 0.7, 0.1, along ? d * 0.7 : 0.34, bone(), along ? -w / 2 + 0.26 : 0, h + 0.03, along ? 0 : -d / 2 + 0.26, along ? [0, 0, 0.12] : [-0.12, 0, 0])
}

export function label(g: G, text: string, w: number, h: number, x: number, y: number, z: number, { back = '#1f3d37', front = '#eab13c', turn = 0, tilt = 0 } = {}) {
  const face = lettering(text, w, h, { back, front })
  face.position.set(x, y, z)
  face.rotation.set(tilt, turn, 0)
  g.add(face)
}

/** Somebody who has been waiting for too long. Sits facing +z, with the seat at the height of `y`. */
export function skeleton(pose: 'reading' | 'asleep' | 'fed-up' | 'raised') {
  const g = new THREE.Group()
  const bones = () => paint(0xd9d2b8, 0.06)
  const limb = (r: number, from: [number, number, number], to: [number, number, number]) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
    const m = part(tube(r, r, a.distanceTo(b), 5), bones())
    m.position.copy(a).add(b).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    g.add(m, part(ball(r * 1.5, 0), bones(), to))
  }
  limb(0.035, [0, 0.06, -0.06], [0, 0.56, -0.1])
  for (let i = 0; i < 4; i++) g.add(part(new THREE.TorusGeometry(0.13 - Math.abs(i - 1.6) * 0.012, 0.014, 4, 9), bones(), [0, 0.28 + i * 0.075, -0.05], [Math.PI / 2, 0, 0]))
  put(g, 0.24, 0.07, 0.13, bones(), 0, 0.06, -0.04)
  for (const s of [-1, 1]) {
    limb(0.026, [s * 0.09, 0.06, 0], [s * 0.1, 0.08, 0.42])
    limb(0.022, [s * 0.1, 0.08, 0.42], [s * (0.1 + (pose === 'fed-up' ? 0.12 : 0)), -0.36, 0.44])
    put(g, 0.07, 0.04, 0.18, bones(), s * (0.1 + (pose === 'fed-up' ? 0.12 : 0)), -0.4, 0.5)
    const up = pose === 'raised' && s > 0
    const elbow: [number, number, number] = up ? [0.26, 0.78, 0.02] : [s * 0.25, 0.32, 0.08]
    const hand: [number, number, number] = up ? [0.22, 1.08, 0.06] : pose === 'fed-up' ? [s * 0.08, 0.64, 0.2] : [s * 0.11, 0.24, 0.34]
    limb(0.02, [s * 0.16, 0.54, -0.08], elbow)
    limb(0.018, elbow, hand)
  }
  const head = new THREE.Group()
  head.position.set(0, 0.66, pose === 'fed-up' ? 0.08 : -0.06)
  head.rotation.set(pose === 'asleep' ? -0.5 : pose === 'raised' ? 0 : 0.4, 0, pose === 'asleep' ? 0.35 : 0)
  blob(head, 0xd9d2b8, 0, 0.1, 0, 0.12, 0.13, 0.13, 0.06)
  put(head, 0.13, 0.05, 0.1, bones(), 0, -0.01, 0.05)
  for (const s of [-1, 1]) head.add(part(ball(0.034, 1), ink(), [s * 0.045, 0.1, 0.105]))
  put(head, 0.022, 0.03, 0.02, ink(), 0, 0.045, 0.125)
  g.add(head)
  if (pose === 'reading') {
    for (const s of [-1, 1]) put(g, 0.17, 0.22, 0.01, paint(s > 0 ? 0xa8323f : 0xcfd2c6), s * 0.08, 0.32, 0.36, [-0.5, s * -0.25, 0])
  }
  if (pose === 'raised') put(g, 0.12, 0.09, 0.008, gold(), 0.22, 1.16, 0.06)
  return g
}

export const hospitalFurniture: Record<string, Maker> = {
  'reception-desk'(w, h, d, g) {
    put(g, w, h - 0.06, d - 0.1, mint(), 0, (h - 0.06) / 2, -0.05)
    put(g, w + 0.08, 0.06, d + 0.06, enamel(), 0, h - 0.03, 0)
    for (let i = 0; i < 6; i++) put(g, w / 6 - 0.08, h - 0.4, 0.03, enamel(), -w / 2 + (w / 6) * (i + 0.5), h / 2, d / 2 - 0.1)
    label(g, 'Pegue uma senha.\nPegue uma cadeira.\nPegue leve.', 1.05, 0.5, -0.9, h * 0.52, d / 2 - 0.07)
    // The ticket machine, with a tongue that reaches the floor
    put(g, 0.26, 0.34, 0.24, red(), w / 2 - 0.3, h + 0.17, 0.05)
    put(g, 0.1, 0.02, 0.5, bone(), w / 2 - 0.3, h + 0.02, 0.32)
    put(g, 0.1, h, 0.012, bone(), w / 2 - 0.3, h / 2, d / 2 + 0.05)
    // The computer of the time, still turning on
    put(g, 0.42, 0.34, 0.36, paint(0xb8b29a), -w / 2 + 0.5, h + 0.2, -0.05)
    put(g, 0.32, 0.24, 0.012, glow(0x5fc98f, 0.5), -w / 2 + 0.5, h + 0.21, -0.24)
  },

  'waiting-seats'(w, h, d, g) {
    const seats = Math.round(w / 0.7)
    for (const y of [0.4]) put(g, w, 0.05, 0.05, steel(), 0, y - 0.05, 0)
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) put(g, 0.05, 0.38, d * 0.8, steel(), x, 0.19, 0)
    for (let i = 0; i < seats; i++) {
      const x = -w / 2 + (w / seats) * (i + 0.5)
      put(g, w / seats - 0.08, 0.05, d * 0.78, i % 4 === 2 ? red() : mint(), x, 0.42, 0.02)
      put(g, w / seats - 0.08, h - 0.5, 0.05, i % 4 === 2 ? red() : mint(), x, 0.5 + (h - 0.5) / 2, -d / 2 + 0.05, [-0.12, 0, i === 1 ? 0.12 : 0])
    }
  },

  'water-cooler'(w, h, d, g) {
    put(g, w, h * 0.68, d, enamel(), 0, h * 0.34, 0)
    const water = new THREE.MeshLambertMaterial({ color: 0x5f9f6f, emissive: 0x2f6f3f, emissiveIntensity: 0.4, transparent: true, opacity: 0.75 }) // since 1994
    g.add(part(tube(0.15, 0.15, h * 0.34, 10), water, [0, h * 0.86, 0]))
    for (const s of [-1, 1]) put(g, 0.05, 0.05, 0.07, s > 0 ? red() : paint(0x4f8fae), s * 0.09, h * 0.52, d / 2)
    label(g, 'Não beba.\nEle morde.', 0.34, 0.16, 0, h * 0.3, d / 2 + 0.006, { back: '#f1e6cf', front: '#8e2740' })
  },

  'triage-bed'(w, h, d, g) {
    trolley(g, w, h, d - 0.2)
    bedding(g, w, h, d - 0.2)
    // The curtain around it: green, and shorter than it should be
    rod(g, 0.02, w + 0.1, steel(), 0, 2.15, d / 2 + 0.02, [0, 0, Math.PI / 2])
    for (let i = 0; i < 9; i++) if (i !== 5) put(g, 0.16, 1.75, 0.07, i % 2 ? mint() : paint(0x6d9385), -w / 2 + 0.14 + i * 0.215, 1.26, d / 2 + 0.02 + (i % 2) * 0.05, [0, (i % 2) * 0.4 - 0.2, 0])
  },

  /** Open at the back, for the knees of whoever sits there. */
  'triage-desk'(w, h, d, g) {
    put(g, w, 0.05, d, enamel(), 0, h - 0.025, 0)
    put(g, w - 0.08, h - 0.2, 0.04, mint(), 0, h / 2 + 0.05, d / 2 - 0.08)
    for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, 0.025, h, steel(), x * (w / 2 - 0.06), h / 2, z * (d / 2 - 0.08))
    put(g, 0.4, h - 0.3, d - 0.24, enamel(), w / 2 - 0.3, h / 2 + 0.06, 0)
  },

  scale(w, h, d, g) {
    put(g, w, 0.1, d, enamel(), 0, 0.05, 0)
    put(g, 0.07, h - 0.1, 0.07, enamel(), 0, h / 2, -d / 2 + 0.06)
    put(g, 0.52, 0.09, 0.05, steel(), 0, h, -d / 2 + 0.06, [0, 0, 0.14])
    put(g, 0.07, 0.13, 0.08, gold(), 0.12, h + 0.02, -d / 2 + 0.07)
    label(g, 'Mente 3 kg', 0.4, 0.14, 0, h - 0.26, -d / 2 + 0.1, { back: '#f1e6cf', front: '#20141f' })
  },

  'medicine-shelf'(w, h, d, g) {
    put(g, w, h, 0.05, steel(), 0, h / 2, -d / 2 + 0.03)
    const tints = [0xa8323f, 0x4f8fae, 0xd8b13c, 0x7fa597, 0xcfd2c6, 0x6d4f8f]
    for (let r = 0; r < 5; r++) {
      const y = 0.12 + (r * (h - 0.16)) / 4.4
      put(g, w, 0.035, d, steel(), 0, y, 0)
      if (r === 4) break
      for (let i = 0; i * 0.19 < w - 0.2; i++) {
        const k = (i * 7 + r * 5) % 11
        if (k > 8) continue // somebody was here first
        const x = -w / 2 + 0.14 + i * 0.19
        if (k % 3) g.add(part(tube(0.05, 0.05, 0.14 + (k % 4) * 0.03, 7), paint(tints[k % 6], 0.05), [x, y + 0.1 + (k % 4) * 0.015, 0.02], k === 8 ? [0, 0, Math.PI / 2] : [0, 0, 0]), part(tube(0.03, 0.03, 0.04, 6), bone(), [x, y + 0.2 + (k % 4) * 0.03, 0.02]))
        else put(g, 0.14, 0.12 + (k % 2) * 0.08, 0.14, paint(tints[k % 6], 0.05), x, y + 0.09 + (k % 2) * 0.04, 0.02, [0, (k - 3) * 0.08, 0])
      }
    }
    for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) put(g, 0.05, h, d, steel(), x, h / 2, 0)
  },

  'pharmacy-counter'(w, h, d, g) {
    put(g, w, h - 0.05, d - 0.08, mint(), 0, (h - 0.05) / 2, 0)
    put(g, w + 0.06, 0.05, d + 0.04, enamel(), 0, h - 0.025, 0)
    // The glass that nobody hears through, with its hole
    const glass = new THREE.MeshLambertMaterial({ color: 0x9fd0c4, transparent: true, opacity: 0.18, depthWrite: false })
    for (const x of [-1, 1]) g.add(part(box(w / 2 - 0.35, 0.8, 0.02), glass, [x * (w / 4 + 0.16), h + 0.4, 0]))
    for (const x of [-w / 2, -0.32, 0.32, w / 2]) rod(g, 0.022, 0.85, steel(), x, h + 0.42, 0)
    rod(g, 0.022, w, steel(), 0, h + 0.84, 0, [0, 0, Math.PI / 2])
  },

  'scanner-bed'(w, h, d, g) {
    const along = w > d
    put(g, along ? w * 0.7 : w * 0.6, h - 0.16, along ? d * 0.5 : d * 0.7, enamel(), 0, (h - 0.16) / 2, 0)
    put(g, w, 0.1, d, mint(), 0, h - 0.1, 0)
    put(g, along ? 0.36 : w * 0.6, 0.09, along ? d * 0.6 : 0.36, bone(), along ? -w / 2 + 0.24 : 0, h - 0.01, along ? 0 : -d / 2 + 0.24)
  },

  scanner(w, h, d, g) {
    // A big ring, seen from the bed, whichever way the piece is turned
    const across = w < d
    const ring = new THREE.Group()
    if (across) ring.rotation.y = Math.PI / 2
    const [wide, deep] = across ? [d, w] : [w, d]
    const shape = new THREE.Shape()
    shape.moveTo(-wide / 2, 0)
    shape.lineTo(wide / 2, 0)
    shape.lineTo(wide / 2, h - 0.5)
    shape.quadraticCurveTo(wide / 2, h, wide / 2 - 0.5, h)
    shape.lineTo(-wide / 2 + 0.5, h)
    shape.quadraticCurveTo(-wide / 2, h, -wide / 2, h - 0.5)
    const hole = new THREE.Path()
    hole.absarc(0, 1.08, 0.52, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    const shell = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 9 })
    shell.translate(0, 0, -deep / 2)
    ring.add(part(shell, enamel()))
    for (const s of [-1, 1]) ring.add(part(new THREE.TorusGeometry(0.57, 0.045, 5, 24), glow(0x6fe0c0, 0.6), [0, 1.08, s * deep * 0.5]))
    for (const s of [-1, 1]) for (const x of [-0.86, 0.86]) ring.add(part(ball(0.05), glow(x > 0 ? 0xff5a3c : 0x5fc98f, 0.9), [x, 1.7, s * deep * 0.5]))
    g.add(ring)
  },

  'lead-screen'(w, h, d, g) {
    put(g, w, h, d, steel(), 0, h / 2, 0)
    const [long, across] = [Math.max(w, d), w < d]
    for (const s of [-1, 1]) {
      put(g, across ? w + 0.03 : long * 0.4, 0.42, across ? long * 0.4 : d + 0.03, glow(0x9fd0c4, 0.15), 0, 1.5, 0)
      label(g, 'Chumbo.\nNão lamba.', 0.5, 0.22, across ? s * (w / 2 + 0.01) : 0, 0.8, across ? 0 : s * (d / 2 + 0.01), { turn: across ? (s * Math.PI) / 2 : s > 0 ? 0 : Math.PI })
    }
  },

  console(w, h, d, g) {
    put(g, w, h * 0.8, d, enamel(), 0, h * 0.4, 0)
    put(g, w, 0.06, d * 0.9, steel(), 0, h * 0.86, 0.03, [0.35, 0, 0])
    for (let i = 0; i < 10; i++) g.add(part(ball(0.03, 0), glow([0xff5a3c, 0x5fc98f, 0xeab13c][i % 3], 0.8), [-w / 2 + 0.15 + (i % 5) * ((w - 0.3) / 4), h * 0.94 - Math.floor(i / 5) * 0.06, 0.02 + Math.floor(i / 5) * 0.16]))
    put(g, w * 0.4, 0.34, 0.06, ink(), -w * 0.2, h + 0.16, -d / 2 + 0.08)
    put(g, w * 0.36, 0.28, 0.065, glow(0x5fc98f, 0.45), -w * 0.2, h + 0.16, -d / 2 + 0.085)
  },

  gurney(w, h, d, g) {
    trolley(g, w, h, d)
    bedding(g, w, h, d)
    // Somebody is under the sheet. Or something.
    const along = w > d
    const lump = part(ball(1, 2), sheet(), [0, h + 0.02, 0])
    lump.scale.set(along ? w * 0.36 : w * 0.3, 0.17, along ? d * 0.3 : d * 0.36)
    g.add(lump)
    for (const s of [-1, 1]) put(g, along ? w * 0.9 : 0.012, 0.34, along ? 0.012 : d * 0.9, sheet(), along ? 0 : s * (w / 2 - 0.02), h - 0.22, along ? s * (d / 2 - 0.02) : 0)
  },

  wheelchair(w, _h, d, g) {
    for (const s of [-1, 1]) {
      wheel(g, 0.29, s * (w / 2 - 0.06), -0.04)
      rod(g, 0.018, 0.5, steel(), s * (w / 2 - 0.12), 0.68, -d / 2 + 0.1, [-0.1, 0, 0])
      put(g, 0.05, 0.04, d * 0.5, ink(), s * (w / 2 - 0.12), 0.66, 0.04)
      g.add(part(ball(0.06, 1), ink(), [s * (w / 2 - 0.16), 0.06, d / 2 - 0.08]))
    }
    put(g, w - 0.24, 0.05, d * 0.62, red(), 0, 0.46, 0.02)
    put(g, w - 0.24, 0.44, 0.04, red(), 0, 0.72, -d / 2 + 0.12, [-0.12, 0, 0])
  },

  'canteen-table'(w, h, d, g) {
    put(g, w, 0.05, d, enamel(), 0, h - 0.025, 0)
    const along = d > w
    const long = Math.max(w, d)
    for (const s of [-1, 1]) put(g, along ? w * 0.5 : 0.07, h - 0.05, along ? 0.07 : d * 0.5, steel(), along ? 0 : s * long * 0.36, h / 2, along ? s * long * 0.36 : 0)
    for (let i = 0; i < 3; i++) {
      const at = (i - 1) * long * 0.3
      const [x, z] = along ? [0.18 * (i % 2 ? 1 : -1), at] : [at, 0.18 * (i % 2 ? 1 : -1)]
      put(g, 0.36, 0.025, 0.28, paint(0x9a7046), x, h + 0.012, z, [0, i * 0.3 - 0.2, 0])
      g.add(part(tube(0.07, 0.05, 0.07, 8), bone(), [x - 0.08, h + 0.055, z]), part(ball(0.055, 1), paint([0xd8323f, 0x5fc96f, 0xeab13c][i], 0.35), [x - 0.08, h + 0.1, z])) // the jelly
    }
  },

  'buffet-counter'(w, h, d, g) {
    put(g, w, h - 0.06, d - 0.06, enamel(), 0, (h - 0.06) / 2, 0)
    put(g, w + 0.04, 0.06, d, steel(), 0, h - 0.03, 0)
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + (w / 4) * (i + 0.5)
      put(g, w / 4 - 0.14, 0.03, d - 0.24, ink(), x, h + 0.005, 0)
      put(g, w / 4 - 0.2, 0.05, d - 0.3, paint([0xd8323f, 0x6f8f3f, 0xc79257, 0x8a7a8f][i], 0.12), x, h + 0.02, 0)
    }
    label(g, 'Hoje: gelatina\nAmanhã: a mesma', 1.1, 0.36, 0, h * 0.5, d / 2 - 0.02)
  },

  'coffee-machine'(w, h, d, g) {
    put(g, w, h, d, red(), 0, h / 2, 0)
    put(g, w - 0.14, 0.4, 0.03, glow(0xeab13c, 0.45), 0, h - 0.32, d / 2)
    label(g, 'Café', w - 0.2, 0.3, 0, h - 0.32, d / 2 + 0.018, { back: '#eab13c', front: '#3a2024' })
    put(g, w * 0.5, 0.34, 0.03, ink(), 0, h * 0.45, d / 2 + 0.005)
    g.add(part(tube(0.05, 0.035, 0.09, 8), bone(), [0, h * 0.4, d / 2 + 0.03]))
    label(g, 'Engole moeda\ne gente', 0.4, 0.17, 0, h * 0.2, d / 2 + 0.01, { back: '#f1e6cf', front: '#8e2740' })
  },

  ambulance(w, h, d, g) {
    // Along z on the plan: the nose to +z, against the garage door
    const [wide, long, turn] = d > w ? [w, d, 0] : [d, w, Math.PI / 2]
    const van = new THREE.Group()
    van.rotation.y = turn
    put(van, wide, h - 0.75, long * 0.68, enamel(), 0, 0.4 + (h - 0.75) / 2, -long * 0.16)
    put(van, wide - 0.06, h - 1.15, long * 0.3, enamel(), 0, 0.4 + (h - 1.15) / 2, long * 0.33)
    put(van, wide - 0.2, 0.5, 0.05, glow(0x9fd0c4, 0.12), 0, 1.35, long * 0.485, [-0.25, 0, 0])
    for (const s of [-1, 1]) {
      put(van, 0.02, 0.2, long * 0.95, red(), s * (wide / 2 + 0.005), 0.95, 0)
      put(van, 0.03, 0.5, 0.16, red(), s * (wide / 2 + 0.01), 1.45, -long * 0.18)
      put(van, 0.03, 0.16, 0.5, red(), s * (wide / 2 + 0.01), 1.45, -long * 0.18)
      for (const z of [-0.32, 0.32]) van.add(part(tube(0.36, 0.36, 0.2, 12), ink(), [s * (wide / 2 - 0.08), 0.36, z * long], [0, 0, Math.PI / 2]), part(tube(0.16, 0.16, 0.22, 8), steel(), [s * (wide / 2 - 0.08), 0.36, z * long], [0, 0, Math.PI / 2]))
      van.add(part(ball(0.1, 1), glow(0xffe9b0, 0.5), [s * (wide / 2 - 0.3), 0.8, long / 2 - 0.05]))
    }
    put(van, wide * 0.6, 0.14, 0.24, glow(0xff3b2c, 0.8), 0, h - 0.28, -long * 0.02)
    label(van, 'ÂICNÂLUBMA', wide * 0.8, 0.26, 0, 1.0, long / 2 - 0.018, { back: '#c3cbbf', front: '#a8323f' }) // painted by who only knew it from the mirror
    g.add(van)
  },

  'hospital-bed'(w, h, d, g) {
    // The head is on the short side that touches the wall: always -z, as facing() leaves it
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      rod(g, 0.025, h - 0.1, enamel(), x * (w / 2 - 0.05), h / 2 - 0.05, z * (d / 2 - 0.08))
      g.add(part(ball(0.05, 1), ink(), [x * (w / 2 - 0.05), 0.05, z * (d / 2 - 0.08)]))
    }
    put(g, w, 0.05, d, steel(), 0, h - 0.28, 0)
    put(g, w - 0.08, 0.18, d - 0.12, sheet(), 0, h - 0.14, 0)
    put(g, w * 0.7, 0.12, 0.36, bone(), 0, h + 0.02, -d / 2 + 0.28, [-0.16, 0, 0])
    for (const [z, tall] of [[-d / 2 + 0.03, 0.55], [d / 2 - 0.03, 0.22]]) {
      for (const x of [-1, 1]) rod(g, 0.025, tall, enamel(), x * (w / 2 - 0.05), h + tall / 2 - 0.1, z)
      rod(g, 0.025, w - 0.1, enamel(), 0, h + tall - 0.1, z, [0, 0, Math.PI / 2])
      for (let i = 1; i < 5; i++) rod(g, 0.012, tall, enamel(), -w / 2 + 0.05 + (i * (w - 0.1)) / 5, h + tall / 2 - 0.1, z)
    }
    put(g, 0.2, 0.26, 0.015, paint(0x9a7046), 0, h + 0.02, d / 2 + 0.005)
    put(g, 0.16, 0.2, 0.017, bone(), 0, h + 0.01, d / 2 + 0.007)
  },

  'ward-screen'(w, h, d, g) {
    const across = d > w
    const long = Math.max(w, d)
    for (let i = 0; i < 3; i++) {
      const at = (i - 1) * (long / 3)
      const leaf = new THREE.Group()
      leaf.position.set(across ? 0 : at, 0, across ? at : 0)
      leaf.rotation.y = (across ? Math.PI / 2 : 0) + (i % 2 ? 0.12 : -0.12)
      put(leaf, long / 3 - 0.06, h - 0.3, 0.02, i === 1 ? paint(0x6d9385) : mint(), 0, h / 2 + 0.1, 0)
      for (const s of [-1, 1]) rod(leaf, 0.016, h, steel(), (s * long) / 6, h / 2, 0)
      g.add(leaf)
    }
  },

  'nurse-desk'(w, h, d, g) {
    put(g, w, 0.05, d, enamel(), 0, h - 0.025, 0)
    for (const s of [-1, 1]) put(g, 0.36, h - 0.05, d - 0.1, mint(), s * (w / 2 - 0.2), (h - 0.05) / 2, 0)
    put(g, 0.34, 0.05, 0.24, paint(0xa8323f), -w / 2 + 0.3, h + 0.025, 0, [0, 0.3, 0])
    g.add(part(tube(0.02, 0.02, 0.34, 5), steel(), [w / 2 - 0.22, h + 0.17, -0.1]), part(new THREE.ConeGeometry(0.12, 0.14, 8), mint(), [w / 2 - 0.22, h + 0.38, -0.05], [0.4, 0, 0]))
  },

  'medicine-cart'(w, h, d, g) {
    for (const y of [0.24, 0.58, h - 0.02]) put(g, w, 0.035, d, steel(), 0, y, 0)
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      rod(g, 0.018, h, steel(), x * (w / 2 - 0.03), h / 2, z * (d / 2 - 0.03))
      g.add(part(ball(0.045, 1), ink(), [x * (w / 2 - 0.03), 0.045, z * (d / 2 - 0.03)]))
    }
    for (let i = 0; i < 5; i++) g.add(part(tube(0.045, 0.045, 0.16, 7), paint([0xa8323f, 0x4f8fae, 0xd8b13c, 0x7fa597, 0x6d4f8f][i], 0.08), [-w / 2 + 0.16 + i * 0.17, 0.68, 0]))
  },

  bedside(w, h, d, g) {
    put(g, w, h, d, enamel(), 0, h / 2, 0)
    for (const y of [0.18, 0.42]) {
      put(g, w - 0.08, 0.2, 0.02, mint(), 0, y, d / 2)
      put(g, 0.12, 0.025, 0.03, steel(), 0, y + 0.03, d / 2 + 0.02)
    }
    // Teeth in a glass. Nobody claims them.
    const glass = new THREE.MeshLambertMaterial({ color: 0x9fd0c4, transparent: true, opacity: 0.4 })
    g.add(part(tube(0.05, 0.045, 0.12, 9), glass, [w / 2 - 0.12, h + 0.06, -d / 2 + 0.12]), part(box(0.055, 0.02, 0.04), bone(), [w / 2 - 0.12, h + 0.045, -d / 2 + 0.12]), part(box(0.055, 0.012, 0.04), paint(0xd98a8a, 0.2), [w / 2 - 0.12, h + 0.062, -d / 2 + 0.12]))
  },

  'parallel-bars'(w, h, d, g) {
    for (const z of [-1, 1]) {
      rod(g, 0.03, w, gold(), 0, h, z * (d / 2 - 0.12), [0, 0, Math.PI / 2])
      for (const x of [-1, 0, 1]) rod(g, 0.025, h, steel(), x * (w / 2 - 0.15), h / 2, z * (d / 2 - 0.12))
    }
    put(g, w, 0.03, d, red(), 0, 0.015, 0)
  },

  'massage-table'(w, h, d, g) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, 0.03, h - 0.1, paint(color.woodLight), x * (w / 2 - 0.16), h / 2 - 0.05, z * (d / 2 - 0.1), [0, 0, x * 0.12])
    put(g, w, 0.12, d, paint(0x3f6f8a), 0, h - 0.06, 0)
    g.add(part(new THREE.TorusGeometry(0.12, 0.05, 5, 10), paint(0x3f6f8a), [-w / 2 - 0.02, h - 0.03, 0], [Math.PI / 2, 0, 0]))
  },

  treadmill(w, h, d, g) {
    const along = d > w
    const m = new THREE.Group()
    if (!along) m.rotation.y = Math.PI / 2
    const [wide, long] = along ? [w, d] : [d, w]
    put(m, wide, 0.16, long, steel(), 0, 0.08, 0)
    put(m, wide - 0.2, 0.17, long - 0.2, ink(), 0, 0.09, 0)
    for (const s of [-1, 1]) rod(m, 0.025, h, steel(), s * (wide / 2 - 0.06), h / 2 + 0.1, -long / 2 + 0.1)
    put(m, wide, 0.28, 0.1, enamel(), 0, h, -long / 2 + 0.12, [-0.4, 0, 0])
    label(m, 'Só anda\npara trás', 0.5, 0.2, 0, h + 0.02, -long / 2 + 0.18, { tilt: -0.4 })
    g.add(m)
  },

  'ball-basket'(w, h, d, g) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, 0.02, h, steel(), x * (w / 2 - 0.04), h / 2, z * (d / 2 - 0.04))
    for (const y of [0.08, h * 0.5, h - 0.02]) {
      for (const s of [-1, 1]) {
        rod(g, 0.014, w - 0.08, steel(), 0, y, s * (d / 2 - 0.04), [0, 0, Math.PI / 2])
        rod(g, 0.014, d - 0.08, steel(), s * (w / 2 - 0.04), y, 0, [Math.PI / 2, 0, 0])
      }
    }
    const tints = [0xd8323f, 0x4f8fae, 0xeab13c, 0x5fc96f, 0x8c6bb0]
    for (let i = 0; i < 11; i++) g.add(part(ball(0.17 + (i % 3) * 0.02, 1), paint(tints[i % 5], 0.08), [Math.cos(i * 2.4) * w * 0.27, 0.22 + Math.floor(i / 4) * 0.28, Math.sin(i * 2.4) * d * 0.27]))
  },

  'dead-lift'(w, h, d, g) {
    put(g, w, h, d * 0.4, iron(), 0, h / 2, -d * 0.3)
    put(g, w, 0.16, d, steel(), 0, h - 0.08, 0)
    for (const s of [-1, 1]) {
      put(g, 0.14, h, d, steel(), s * (w / 2 - 0.07), h / 2, 0)
      put(g, w / 2 - 0.16, h - 0.2, 0.06, enamel(), s * (w / 4 - 0.02), (h - 0.2) / 2, d * 0.12, [0, 0, s * 0.012]) // the doors do not agree
    }
    label(g, 'Quebrado.\nVolto já.\n(1994)', 0.7, 0.42, 0, 1.45, d * 0.12 + 0.05, { back: '#f1e6cf', front: '#8e2740' })
    g.add(part(ball(0.05, 1), glow(0xff5a3c, 0.9), [w / 2 - 0.07, 1.15, d / 2 + 0.01]))
  },

  'laundry-chute'(w, h, d, g) {
    put(g, w, h, d * 0.6, steel(), 0, h / 2, -d * 0.2)
    put(g, w - 0.24, 0.7, 0.05, ink(), 0, 1.05, d * 0.12)
    put(g, w - 0.22, 0.68, 0.04, rust(), 0, 0.82, d * 0.34, [1, 0, 0]) // the lid stays open
    put(g, 0.3, 0.05, 0.4, sheet(), 0.12, 0.76, d * 0.36, [0.7, 0.2, 0])
    label(g, 'Só roupa.\nSÓ ROUPA.', 0.6, 0.24, 0, 1.54, d * 0.11, { back: '#a8323f', front: '#ffffff' })
  },

  'director-desk'(w, h, d, g) {
    put(g, w, 0.07, d, paint(color.wood), 0, h - 0.035, 0)
    for (const s of [-1, 1]) put(g, 0.5, h - 0.07, d - 0.14, paint(color.woodDark), s * (w / 2 - 0.3), (h - 0.07) / 2, 0)
    put(g, w - 1.1, h - 0.2, 0.05, paint(color.woodDark), 0, h / 2, d / 2 - 0.1)
    label(g, 'Diretor\n(em reunião)', 0.5, 0.17, 0, h + 0.09, d / 2 - 0.1)
    for (let i = 0; i < 9; i++) put(g, 0.24, 0.028, 0.32, i % 3 ? bone() : paint(0xc7b98f, 0.1), -w / 2 + 0.4, h + 0.014 + i * 0.028, -0.05, [0, Math.sin(i * 5) * 0.2, 0])
    g.add(part(tube(0.1, 0.12, 0.06, 9), ink(), [w / 2 - 0.4, h + 0.03, 0]), part(tube(0.03, 0.03, 0.26, 6), ink(), [w / 2 - 0.4, h + 0.1, 0], [0, 0, Math.PI / 2]))
  },

  'operating-table'(w, h, d, g) {
    put(g, 0.42, h - 0.14, 0.42, steel(), 0, (h - 0.14) / 2, 0)
    put(g, 0.9, 0.08, 0.7, steel(), 0, 0.04, 0)
    put(g, w, 0.12, d * 0.72, mint(), 0, h - 0.06, 0)
    put(g, 0.3, 0.08, d * 0.5, bone(), -w / 2 + 0.2, h + 0.03, 0)
    for (const s of [-1, 1]) put(g, 0.5, 0.06, 0.2, mint(), -w * 0.12, h - 0.05, s * d * 0.46, [0, s * 0.3, 0])
    // The lamp over it: five suns, one of them alive
    rod(g, 0.03, 0.7, steel(), 0, 2.85, 0)
    g.add(part(tube(0.5, 0.42, 0.12, 14), enamel(), [0, 2.45, 0], [0.12, 0, 0]))
    for (let i = 0; i < 5; i++) g.add(part(tube(0.11, 0.11, 0.03, 9), i ? paint(0x6f7a70) : glow(0xe9fff2, 1.2), [Math.cos(i * 1.257) * 0.26, 2.38, Math.sin(i * 1.257) * 0.26], [0.12, 0, 0]))
  },

  'instrument-cart'(w, h, d, g) {
    trolley(g, w, h + 0.16, d)
    // What the surgeon uses: a saw, a rubber duck and a fork
    put(g, 0.34, 0.012, 0.09, steel(), -0.1, h, 0.1, [0, 0.3, 0])
    put(g, 0.12, 0.03, 0.05, paint(color.woodLight), 0.1, h + 0.006, 0.05, [0, 0.3, 0])
    blob(g, 0xeab13c, 0.22, h + 0.05, -0.1, 0.08, 0.06, 0.06, 0.2)
    blob(g, 0xeab13c, 0.26, h + 0.12, -0.1, 0.045, 0.045, 0.045, 0.2)
    put(g, 0.2, 0.012, 0.025, steel(), -0.16, h, -0.14)
  },

  anesthesia(w, h, d, g) {
    put(g, w, h * 0.6, d, enamel(), 0, h * 0.36, 0)
    for (const s of [-1, 1]) g.add(part(tube(0.1, 0.1, 0.75, 9), s > 0 ? paint(0x4f8f5a) : paint(0x3f6f8a), [s * 0.2, 0.5, d / 2 + 0.02]))
    put(g, w * 0.7, 0.36, 0.08, ink(), 0, h - 0.1, 0)
    put(g, w * 0.6, 0.26, 0.09, glow(0x5fc98f, 0.35), 0, h - 0.1, 0.004)
    put(g, w * 0.44, 0.012, 0.1, glow(0xd9ffe6, 0.9), 0, h - 0.1, 0.006) // a flat line
    label(g, 'Boa noite', 0.4, 0.13, 0, h * 0.62, d / 2 + 0.006)
  },

  'scrub-sink'(w, h, d, g) {
    put(g, w, 0.3, d, steel(), 0, h - 0.15, 0)
    put(g, w - 0.14, 0.05, d - 0.16, ink(), 0, h - 0.01, 0.02)
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) rod(g, 0.05, h - 0.3, steel(), x, (h - 0.3) / 2, 0)
    for (let i = 0; i < 3; i++) {
      const x = -w / 2 + (w / 3) * (i + 0.5)
      rod(g, 0.022, 0.36, steel(), x, h + 0.2, -d / 2 + 0.08)
      rod(g, 0.022, 0.24, steel(), x, h + 0.36, -d / 2 + 0.2, [Math.PI / 2, 0, 0])
    }
    put(g, w, 0.9, 0.02, glow(0x9fd0c4, 0.08), 0, h + 0.85, -d / 2 + 0.02)
  },

  autoclave(w, h, d, g) {
    put(g, w, h, d, steel(), 0, h / 2, -0.02)
    g.add(part(tube(0.52, 0.52, 0.12, 16), enamel(), [0, 1.05, d / 2], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.2, 0.025, 5, 12), red(), [0, 1.05, d / 2 + 0.1]))
    for (const r of [0, Math.PI / 2]) put(g, 0.4, 0.03, 0.03, red(), 0, 1.05, d / 2 + 0.1, [0, 0, r])
    for (const [x, c] of [[-0.45, 0xff5a3c], [-0.3, 0xeab13c]]) g.add(part(ball(0.04), glow(c, 0.9), [x, h - 0.15, d / 2]))
  },

  'laundry-basket'(w, h, d, g) {
    put(g, w, h - 0.14, d, paint(0x6d7f8a), 0, (h - 0.14) / 2 + 0.1, 0)
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(ball(0.06, 1), ink(), [x * (w / 2 - 0.1), 0.06, z * (d / 2 - 0.1)]))
    for (let i = 0; i < 6; i++) blob(g, i % 3 ? 0xcfd2c6 : 0x7fa597, Math.cos(i * 2.2) * w * 0.24, h + 0.02 + (i % 2) * 0.07, Math.sin(i * 2.2) * d * 0.24, 0.26, 0.13, 0.22, 0)
    blob(g, 0xa8323f, w * 0.42, h - 0.16, d / 2 + 0.01, 0.07, 0.2, 0.03, 0.05) // a sock
  },

  'gallery-bench'(w, h, d, g) {
    put(g, w, 0.06, d * 0.7, paint(color.wood), 0, 0.44, 0.04)
    put(g, w, 0.34, 0.05, paint(color.wood), 0, h - 0.17, -d / 2 + 0.05, [-0.1, 0, 0])
    for (let x = -w / 2 + 0.3; x <= w / 2 - 0.2; x += (w - 0.6) / 3) put(g, 0.07, 0.44, d * 0.7, iron(), x, 0.22, 0.02)
  },

  'archive-shelf'(w, h, d, g) {
    const across = d > w
    const m = new THREE.Group()
    if (across) m.rotation.y = Math.PI / 2
    const [long, deep] = across ? [d, w] : [w, d]
    for (let r = 0; r < 5; r++) {
      const y = 0.1 + r * 0.53
      put(m, long, 0.035, deep, iron(), 0, y, 0)
      if (r === 4) break
      for (let i = 0; i < Math.floor(long / 0.42); i++) {
        const k = (i * 5 + r * 3) % 9
        if (k === 7) continue
        const x = -long / 2 + 0.26 + i * 0.42
        put(m, 0.36, 0.26 + (k % 3) * 0.05, deep * 0.86, paint([0x9a7046, 0x8a6238, 0xa88457][k % 3]), x, y + 0.15 + (k % 3) * 0.025, 0, [0, (k - 4) * 0.025, 0])
        for (const s of [-1, 1]) put(m, 0.16, 0.08, 0.01, bone(), x, y + 0.17, s * (deep * 0.43 + 0.006))
      }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) put(m, 0.05, h, 0.05, iron(), x * (long / 2 - 0.03), h / 2, z * (deep / 2 - 0.03))
    g.add(m)
  },

  'archive-crate'(w, h, d, g) {
    put(g, w, h - 0.05, d, paint(0x9a7046), 0, (h - 0.05) / 2, 0)
    put(g, w + 0.04, 0.05, d * 0.7, paint(0x8a6238), 0.02, h, -d * 0.18, [0, 0.12, 0.05])
    label(g, '1987\nNão abrir\naté 1986', 0.6, 0.44, 0, h * 0.5, d / 2 + 0.006, { back: '#f1e6cf', front: '#20141f' })
  },

  generator(w, h, d, g) {
    put(g, w, 0.24, d, iron(), 0, 0.12, 0)
    put(g, w * 0.55, h - 0.5, d * 0.8, paint(0x4f6f5a), -w * 0.18, 0.24 + (h - 0.5) / 2, 0)
    g.add(part(tube(d * 0.34, d * 0.34, w * 0.34, 14), rust(), [w * 0.29, d * 0.34 + 0.24, 0], [0, 0, Math.PI / 2]))
    for (let i = 0; i < 6; i++) put(g, 0.05, h - 0.8, d * 0.82, iron(), -w * 0.4 + i * 0.32, 0.24 + (h - 0.6) / 2, 0)
    g.add(part(tube(0.14, 0.14, 1.3, 9), iron(), [-w * 0.32, h + 0.35, 0]), part(new THREE.TorusGeometry(0.34, 0.05, 6, 16), red(), [w / 2 - 0.12, 1.06, 0], [0, Math.PI / 2, 0]))
    label(g, 'Alta tensão.\nBaixa também.', 1, 0.38, -w * 0.18, 1.1, d * 0.4 + 0.02, { back: '#eab13c', front: '#20141f' })
  },

  'wheelchair-pile'(w, h, d, g) {
    for (let i = 0; i < 5; i++) {
      const chair = new THREE.Group()
      hospitalFurniture.wheelchair(0.68, 0.95, 0.72, chair)
      chair.position.set((i % 2 ? 0.2 : -0.24) * w, i > 2 ? 0.5 : 0, -d / 2 + 0.4 + (i % 3) * d * 0.3)
      chair.rotation.set(i > 2 ? 1.2 : 0.08 * i, i * 1.9, i === 1 ? 1.4 : 0.1)
      chair.scale.setScalar(Math.min(1, h))
      g.add(chair)
    }
  },

  washers(w, h, d, g) {
    const count = Math.round(w / 0.9)
    for (let i = 0; i < count; i++) {
      const x = -w / 2 + (w / count) * (i + 0.5)
      put(g, w / count - 0.05, h, d, enamel(), x, h / 2, 0)
      g.add(part(new THREE.TorusGeometry(0.24, 0.045, 5, 14), steel(), [x, h * 0.46, d / 2]), part(tube(0.22, 0.22, 0.02, 12), i === 2 ? glow(0xff9a5a, 0.35) : ink(), [x, h * 0.46, d / 2 - 0.002], [Math.PI / 2, 0, 0]))
      for (let k = 0; k < 3; k++) g.add(part(ball(0.028), k === i % 3 ? glow(0xff5a3c, 0.9) : steel(), [x - 0.2 + k * 0.1, h - 0.1, d / 2 + 0.005]))
    }
  },

  'ironing-table'(w, h, d, g) {
    put(g, w, 0.06, d, sheet(), 0, h - 0.03, 0)
    for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, 0.03, h - 0.06, steel(), x * (w / 2 - 0.1), h / 2, z * (d / 2 - 0.1))
    put(g, 0.28, 0.07, 0.14, steel(), w * 0.28, h + 0.035, 0.05, [0, 0.5, 0])
    for (let i = 0; i < 4; i++) put(g, 0.4, 0.05, 0.32, i % 2 ? mint() : sheet(), -w * 0.32, h + 0.03 + i * 0.05, -0.05, [0, i * 0.05, 0])
  },

  'cold-drawers'(w, h, d, g) {
    put(g, w, h, d - 0.04, steel(), 0, h / 2, -0.02)
    const [cols, rows] = [Math.round(w / 0.86), 3]
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const [x, y] = [-w / 2 + (w / cols) * (c + 0.5), (h / rows) * (r + 0.5)]
      const open = c === 1 && r === 1
      put(g, w / cols - 0.06, h / rows - 0.06, 0.05, open ? ink() : enamel(), x, y, d / 2)
      if (open) continue
      put(g, 0.24, 0.035, 0.05, iron(), x, y - 0.08, d / 2 + 0.04)
      const names = ['Vago', 'Lanche', 'Gelo', 'Não', 'Turno\nda noite', 'Vago?']
      label(g, names[(c * 3 + r) % 6], 0.3, 0.13, x, y + 0.1, d / 2 + 0.03, { back: '#f1e6cf', front: '#20141f' })
    }
  },
}
