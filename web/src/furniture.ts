import * as THREE from 'three'
import { piece, whole } from './assets'
import { cruiseFurniture } from './cruise-furniture'
import { hospitalFurniture } from './hospital-furniture'
import { hotelFurniture } from './hotel-furniture'
import { ball, box, color, paint, part, tube } from './models'

// Furniture that stays still. Each piece has its back to -z and the front to +z; w is the width and d the depth.

/** The flame of the candles and chandeliers: a single one, so that the whole house goes on and off together. */
export const flame = new THREE.MeshLambertMaterial({ color: color.mustard, emissive: 0xffc765, emissiveIntensity: 1.2 })

const wood = () => paint(color.wood)
const dark = () => paint(color.woodDark)
const light = () => paint(color.woodLight)
const gold = () => paint(color.mustard, 0.15)
const bone = () => paint(color.bone)
const hole = () => paint(0x160d1c)

export type Maker = (w: number, h: number, d: number, g: THREE.Group) => void

function candle(g: THREE.Group, x: number, y: number, z: number) {
  const stick = piece('candle')
  stick.position.set(x, y, z)
  g.add(stick, part(new THREE.ConeGeometry(0.03, 0.1, 5), flame, [x + 0.01, y + 0.375, z]))
}

/** The model stretched to the size of the plan. Only for what has nothing round. */
function stretched(name: string, x: number, z: number) {
  const o = piece(name)
  o.scale.set(x, 1, z)
  return o
}

let seed = 7
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function books(w: number, h: number, d: number, shelves: number, both: boolean) {
  const spines = [0x6b2436, 0x2c5a49, 0x8a6a2c, 0x3f3566, 0x74402e, 0x28434f].map((c) => new THREE.Color(c))
  const mesh = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), 1200)
  const m = new THREE.Matrix4()
  let n = 0
  const gap = (h - 0.1) / shelves
  for (const side of both ? [-1, 1] : [1]) {
    for (let s = 0; s < shelves; s++) {
      for (let x = -w / 2 + 0.1; x < w / 2 - 0.12 && n < 1200; ) {
        const thick = 0.045 + rand() * 0.06
        if (rand() < 0.93) {
          const tall = gap * (0.55 + rand() * 0.3)
          m.makeScale(thick * 0.92, tall, d * 0.3)
          m.setPosition(x + thick / 2, 0.09 + s * gap + tall / 2, side * d * 0.31)
          mesh.setMatrixAt(n, m)
          mesh.setColorAt(n++, spines[Math.floor(rand() * spines.length)])
        } else x += 0.1
        x += thick
      }
    }
  }
  mesh.count = n
  return mesh
}

const shelfRows = (h: number) => Math.floor(h / 0.5)

/** The height where something can stand, on the shelf right below y. */
export function shelfBelow(h: number, y: number) {
  const step = (h - 0.1) / shelfRows(h)
  return 0.085 + Math.floor((y - 0.085) / step) * step
}

/** A bookcase with empty shelves; `free` is the one in the middle of the room, open on both sides. */
function shelves(w: number, h: number, d: number, g: THREE.Group, free: boolean) {
  const rows = shelfRows(h)
  g.add(part(box(w, h, d * 0.3), dark(), [0, h / 2, free ? 0 : -d * 0.3]))
  for (let i = 0; i <= rows; i++) g.add(part(box(w, 0.05, d), wood(), [0, 0.06 + (i * (h - 0.1)) / rows, 0]))
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.ceil(w / 1.8)) g.add(part(box(0.07, h, d), wood(), [x, h / 2, 0]))
  return rows
}

export const makers: Record<string, Maker> = {
  ...hotelFurniture,
  ...cruiseFurniture,
  ...hospitalFurniture,

  table(w, h, d, g) {
    // The length comes in w or in d, depending on the closest wall.
    const along = w >= d
    const table = along ? stretched('table', w / 1.8, d / 1.2) : stretched('table', d / 1.8, w / 1.2)
    if (!along) table.rotation.y = Math.PI / 2
    g.add(table)
    candle(g, w * 0.4, h, 0) // at the end, to leave room for a book
  },

  sideboard(w, h, _d, g) {
    g.add(piece('sideboard'))
    candle(g, w * 0.4, h, 0)
  },

  sofa: whole('sofa'),

  armchair: whole('armchair'),

  bookcase(w, h, d, g) {
    const free = h > 2.1 && h < 2.5 && d > 0.45
    g.add(books(w, h, d, shelves(w, h, d, g, free), free))
  },

  fireplace(w, h, d, g) {
    const stone = paint(0x5a5266)
    g.add(piece('fireplace'), part(box(w, 0.08, d + 0.35), stone, [0, 0.04, 0.17]), part(box(w * 0.7, 3.2 - h, d * 0.7), stone, [0, h + (3.2 - h) / 2, -d * 0.1]))
    // Soot at the back of the mouth, in front of the skirting board.
    g.add(part(box(1.08, 1.6, 0.02), hole(), [-0.015, 0.8, -0.2]))
    for (const [x, r] of [[-0.22, 0.3], [0.05, -0.4], [0.25, 0.15]]) g.add(part(tube(0.06, 0.06, 0.5, 6), dark(), [x, 0.14, 0], [Math.PI / 2, 0, r]))
    for (const x of [-0.18, 0, 0.2]) g.add(part(new THREE.IcosahedronGeometry(0.07, 0), paint(0xff7a3c, 0.9), [x, 0.2, 0.04]))
    candle(g, -0.67, h, 0)
    g.add(part(box(0.13, 0.26, 0.05), paint(color.wine), [0.62, 1.61, 0.2], [0, 0, 0.1]), part(box(0.2, 0.1, 0.05), paint(color.wine), [0.67, 1.47, 0.2], [0, 0, 0.1]))
  },

  'dining-table'(w, h, d, g) {
    g.add(piece('dining-table'), part(box(w * 0.94, 0.02, 0.5), paint(color.wine), [0, h + 0.01, 0]))
    for (const x of [-1.2, 0, 1.2]) candle(g, x, h, 0)
    for (const x of [-1.6, -0.6, 0.6, 1.6]) {
      for (const z of [-1, 1]) {
        g.add(part(tube(0.17, 0.12, 0.03, 10), bone(), [x, h + 0.02, z * (d / 2 - 0.28)]))
        // Chairs close to the table: their backs go a little over its limit.
        const chair = piece('chair')
        chair.position.set(x, 0, z * (d / 2 - 0.18))
        chair.rotation.y = (z > 0 ? Math.PI : 0) + Math.sin(x * 9 + z) * 0.12
        g.add(chair)
      }
    }
  },

  'china-cabinet': whole('china-cabinet'),

  piano(w, h, d, g) {
    g.add(piece('piano'))
    candle(g, w / 2 - 0.3, h, -d * 0.2)
    g.add(part(ball(0.14), bone(), [-0.5, h + 0.13, -d * 0.2]), part(box(0.5, 0.36, 0.02), bone(), [0, 0.76, 0.27], [-0.1, 0, 0]))
  },

  worktop(w, h, d, g) {
    g.add(stretched('worktop', w / 2.6, d))
    g.add(part(tube(0.16, 0.1, 0.14, 8), paint(color.bottle), [-w / 4, h + 0.07, 0]), part(ball(0.09), paint(0xb9552c), [-w / 4, h + 0.16, 0]), part(box(0.36, 0.03, 0.22), light(), [w / 4, h + 0.02, 0.05], [0, 0.4, 0]))
  },

  larder(w, h, d, g) {
    g.add(stretched('larder', w / 1.45, d / 1.25))
    for (const x of [-0.3, 0.1, 0.35]) g.add(part(tube(0.1, 0.1, 0.24, 7), paint(color.bottle), [x, h + 0.12, 0]))
  },

  bed: whole('bed'),

  nightstand(w, h, d, g) {
    g.add(stretched('hotel-nightstand', w / 0.55, d / 0.55))
    candle(g, -w / 2 + 0.14, h, -d / 2 + 0.14)
  },

  vanity(_w, _h, _d, g) {
    g.add(piece('vanity'))
    // Cracked right in the middle.
    for (const [x, y, r] of [[-0.05, 0.1, 0.5], [0.1, -0.08, -0.7], [0.02, 0.24, -0.2]]) g.add(part(box(0.015, 0.34, 0.01), hole(), [x, 1.33 + y, -0.24], [0, 0, r]))
    for (const [x, c] of [[-0.6, color.wine], [-0.45, 0x58b7a4], [0.55, color.mustard]] as const) g.add(part(tube(0.03, 0.05, 0.14, 6), paint(c, 0.2), [x, 0.86, 0]))
  },

  bathtub(_w, h, _d, g) {
    // The outline of the bathtub at the height of the water, in x and z.
    const edge = [[0.95, 0], [0.74, 0.31], [0.39, 0.39], [0, 0.39], [-0.38, 0.38], [-0.81, 0.33], [-0.97, 0], [-0.85, -0.35], [-0.4, -0.4], [0, -0.41], [0.4, -0.4], [0.85, -0.35]]
    const water = new THREE.ShapeGeometry(new THREE.Shape(edge.map(([x, z]) => new THREE.Vector2(x, -z))))
    g.add(piece('bathtub'), part(water, paint(0x3e6f74, 0.25), [0, h - 0.22, 0], [-Math.PI / 2, 0, 0]))
    g.add(part(ball(0.11), paint(0xf2c230, 0.2), [-0.4, h - 0.14, 0.1]), part(ball(0.075), paint(0xf2c230, 0.2), [-0.32, h, 0.1]), part(new THREE.ConeGeometry(0.03, 0.08, 4), paint(0xe0702c), [-0.23, h, 0.1], [0, 0, -Math.PI / 2]))
  },

  sink(w, h, d, g) {
    g.add(part(box(w, 0.16, d), paint(0xcfc5c4), [0, h - 0.08, 0]), part(box(w - 0.16, h - 0.16, d - 0.14), wood(), [0, (h - 0.16) / 2, -0.03]), part(tube(0.2, 0.2, 0.02, 10), hole(), [-0.2, h + 0.005, 0.02]))
    g.add(part(tube(0.025, 0.025, 0.24, 6), gold(), [-0.2, h + 0.12, -d / 2 + 0.1]), part(box(0.7, 0.9, 0.04), gold(), [0, h + 0.85, -d / 2 + 0.02]), part(box(0.6, 0.8, 0.05), paint(0x8f93b8, 0.25), [0, h + 0.85, -d / 2 + 0.03]))
  },

  toilet(w, h, d, g) {
    const white = paint(0xcfc5c4)
    g.add(part(tube(0.24, 0.16, h - 0.04, 8), white, [0, h / 2, 0.08]), part(tube(0.26, 0.26, 0.05, 10), wood(), [0, h, 0.08]), part(box(w - 0.1, 0.5, 0.2), white, [0, h + 0.2, -d / 2 + 0.11]))
    g.add(part(box(0.02, 1.4, 0.02), gold(), [0.24, h + 1.1, -d / 2 + 0.1]), part(ball(0.04, 0), gold(), [0.24, h + 0.4, -d / 2 + 0.1]))
  },

  'folding-screen'(w, h, _d, g) {
    const n = 3
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5)
      g.add(part(box(w / n, h, 0.04), wood(), [x, h / 2, 0], [0, i % 2 ? 0.12 : -0.12, 0]), part(box(w / n - 0.14, h - 0.24, 0.05), paint(0x6d8a6e), [x, h / 2, 0], [0, i % 2 ? 0.12 : -0.12, 0]))
    }
  },

  armor: whole('armor'),

  mannequins(w, h, d, g) {
    const cloths = [color.wine, color.bottle, 0x3f3566, 0x8a6a2c]
    cloths.forEach((c, i) => {
      const x = -w / 2 + 0.28 + i * ((w - 0.56) / 3)
      const z = i % 2 ? -d / 4 : d / 6
      g.add(part(tube(0.03, 0.03, 0.8, 5), dark(), [x, 0.4, z]), part(tube(0.18, 0.18, 0.04, 8), dark(), [x, 0.02, z]), part(tube(0.15, 0.32, 0.8, 7), paint(c), [x, 0.78, z]), part(tube(0.19, 0.13, 0.4, 7), paint(c), [x, 1.36, z]))
      if (i === 1) g.add(part(tube(0.12, 0.22, 0.24, 8), paint(color.bone, 0.3), [x, h - 0.02, z]))
      else g.add(part(ball(0.06, 0), light(), [x, 1.62, z]))
      if (i === 3) g.add(part(tube(0.24, 0.24, 0.03, 9), hole(), [x, h - 0.1, z]), part(tube(0.14, 0.15, 0.2, 8), hole(), [x, h, z]))
    })
  },

  boxes(w, h, d, g) {
    const card = [light(), wood(), paint(0x6a5640)]
    const base = h * 0.55
    g.add(part(box(w * 0.56, base, d * 0.9), card[0], [-w * 0.2, base / 2, 0]), part(box(w * 0.4, base * 0.8, d * 0.7), card[1], [w * 0.28, base * 0.4, d * 0.1], [0, 0.12, 0]))
    g.add(part(box(w * 0.42, h - base, d * 0.6), card[2], [-w * 0.18, base + (h - base) / 2, 0.05], [0, -0.2, 0]), part(box(w * 0.3, 0.3, d * 0.4), card[0], [w * 0.28, base * 0.8 + 0.15, 0], [0, 0.4, 0]))
    g.add(part(box(0.06, base + 0.02, d * 0.92), paint(color.mustard), [-w * 0.2, base / 2, 0]), part(ball(0.2), paint(0x58b7a4), [w * 0.3, base * 0.8 + 0.48, 0.1]))
  },

  'wine-cellar'(w, h, d, g) {
    g.add(part(box(w, 0.06, d), wood(), [0, h - 0.03, 0]), part(box(w, h, 0.04), dark(), [0, h / 2, 0]))
    const rows = 4
    for (let i = 0; i <= rows; i++) g.add(part(box(w, 0.05, d), wood(), [0, 0.05 + i * ((h - 0.1) / rows), 0]))
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.ceil(w / 1.3)) g.add(part(box(0.06, h, d), wood(), [x, h / 2, 0]))
    const colors = [paint(color.bottle), paint(0x4a1f33), paint(0x3a3552)]
    for (let r = 0; r < rows; r++) {
      for (let x = -w / 2 + 0.22; x < w / 2 - 0.15; x += 0.27) {
        if (rand() < 0.25) continue
        for (const z of [-1, 1]) g.add(part(tube(0.055, 0.075, 0.22, 6), colors[Math.floor(rand() * 3)], [x, 0.2 + r * ((h - 0.1) / rows), z * (d / 2 - 0.1)], [z * Math.PI / 2, 0, 0]))
      }
    }
  },

  boiler(_w, _h, _d, g) {
    g.add(piece('boiler'))
    for (const x of [-0.88, 0.88]) g.add(part(tube(0.1, 0.1, 3.2 - 1.56, 7), paint(0x6e4436), [x, 1.56 + (3.2 - 1.56) / 2, -0.1]))
  },

  barrels: whole('barrels'),

  column(w, h, d, g) {
    const stone = paint(0x4c4760)
    g.add(part(box(w * 0.8, h, d * 0.8), stone, [0, h / 2, 0]), part(box(w, 0.3, d), stone, [0, 0.15, 0]), part(box(w, 0.3, d), stone, [0, h - 0.15, 0]))
  },

  handrail(w, h, d, g) {
    // The handrail runs along the longer side.
    const along = w > d
    const size = Math.max(w, d)
    g.add(part(along ? box(w, 0.08, 0.1) : box(0.1, 0.08, d), light(), [0, h - 0.04, 0]), part(along ? box(w, 0.06, 0.08) : box(0.08, 0.06, d), wood(), [0, 0.03, 0]))
    for (let p = -size / 2 + 0.05; p < size / 2; p += 0.24) g.add(part(tube(0.025, 0.035, h - 0.1, 5), wood(), along ? [p, h / 2, 0] : [0, h / 2, p]))
  },
}
