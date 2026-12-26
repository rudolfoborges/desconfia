import * as THREE from 'three'
import { piece } from './assets'
import { hotelFurniture } from './hotel-furniture'
import { ball, box, color, paint, part, tube } from './models'

// Móveis que ficam parados. Cada um nasce com as costas para -z e a frente para +z; w é a largura e d, a fundura.

/** Chama das velas e lustres: uma só para a casa toda acender e apagar junto. */
export const flame = new THREE.MeshLambertMaterial({ color: color.mustard, emissive: 0xffc765, emissiveIntensity: 1.2 })

const wood = () => paint(color.wood)
const dark = () => paint(color.woodDark)
const light = () => paint(color.woodLight)
const gold = () => paint(color.mustard, 0.15)
const bone = () => paint(color.bone)
const iron = () => paint(color.iron)
const hole = () => paint(0x160d1c)

export type Maker = (w: number, h: number, d: number, g: THREE.Group) => void

/** Móvel que é só o modelo. */
const whole = (name: string): Maker => (_w, _h, _d, g) => void g.add(piece(name))

function candle(g: THREE.Group, x: number, y: number, z: number) {
  const stick = piece('vela')
  stick.position.set(x, y, z)
  g.add(stick, part(new THREE.ConeGeometry(0.03, 0.1, 5), flame, [x + 0.01, y + 0.375, z]))
}

function legs(g: THREE.Group, w: number, h: number, d: number, inset = 0.1, thick = 0.06) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(tube(thick, thick * 0.65, h, 5), light(), [x * (w / 2 - inset), h / 2, z * (d / 2 - inset)]))
}

const table: Maker = (w, h, d, g) => {
  g.add(part(box(w, 0.08, d), wood(), [0, h - 0.04, 0]), part(box(w - 0.16, 0.14, d - 0.16), dark(), [0, h - 0.15, 0]))
  legs(g, w, h - 0.1, d)
  candle(g, w / 2 - w * 0.1, h, 0) // na ponta, para sobrar lugar para um livro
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

/** A altura em que se apoia algo, na prateleira logo abaixo de y. */
export function shelfBelow(h: number, y: number) {
  const step = (h - 0.1) / shelfRows(h)
  return 0.085 + Math.floor((y - 0.085) / step) * step
}

/** Estante com prateleiras vazias; `free` é a do meio da sala, com os dois lados à mostra. */
function shelves(w: number, h: number, d: number, g: THREE.Group, free: boolean) {
  const rows = shelfRows(h)
  g.add(part(box(w, h, d * 0.3), dark(), [0, h / 2, free ? 0 : -d * 0.3]))
  for (let i = 0; i <= rows; i++) g.add(part(box(w, 0.05, d), wood(), [0, 0.06 + (i * (h - 0.1)) / rows, 0]))
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.ceil(w / 1.8)) g.add(part(box(0.07, h, d), wood(), [x, h / 2, 0]))
  return rows
}

function barrel(g: THREE.Group, x: number, y: number, z: number, r: number, h: number, open = false) {
  g.add(
    part(tube(r * 0.86, r, h / 2, 9), wood(), [x, y + h * 0.75, z]),
    part(tube(r, r * 0.86, h / 2, 9), wood(), [x, y + h * 0.25, z]),
    part(tube(r * 0.95, r * 0.95, 0.06, 9), iron(), [x, y + h * 0.78, z]),
    part(tube(r * 0.95, r * 0.95, 0.06, 9), iron(), [x, y + h * 0.22, z]),
    part(tube(r * 0.78, r * 0.78, 0.03, 9), open ? hole() : light(), [x, y + h + 0.005, z]),
  )
}

export const makers: Record<string, Maker> = {
  ...hotelFurniture,
  mesa: table,
  aparador: table,

  sofa: whole('sofa'),

  poltrona: whole('poltrona'),

  estante(w, h, d, g) {
    const free = h > 2.1 && h < 2.5 && d > 0.45
    g.add(books(w, h, d, shelves(w, h, d, g, free), free))
  },

  lareira(w, h, d, g) {
    const stone = paint(0x5a5266)
    g.add(piece('lareira'), part(box(w, 0.08, d + 0.35), stone, [0, 0.04, 0.17]), part(box(w * 0.7, 3.2 - h, d * 0.7), stone, [0, h + (3.2 - h) / 2, -d * 0.1]))
    // Fuligem no fundo da boca, na frente do rodapé da parede.
    g.add(part(box(1.08, 1.6, 0.02), hole(), [-0.015, 0.8, -0.2]))
    // Brasas que nunca apagam, porque ninguém achou o mordomo para perguntar.
    for (const [x, r] of [[-0.22, 0.3], [0.05, -0.4], [0.25, 0.15]]) g.add(part(tube(0.06, 0.06, 0.5, 6), dark(), [x, 0.14, 0], [Math.PI / 2, 0, r]))
    for (const x of [-0.18, 0, 0.2]) g.add(part(new THREE.IcosahedronGeometry(0.07, 0), paint(0xff7a3c, 0.9), [x, 0.2, 0.04]))
    candle(g, -0.67, h, 0)
    // A meia pendurada não é da época.
    g.add(part(box(0.13, 0.26, 0.05), paint(color.wine), [0.62, 1.61, 0.2], [0, 0, 0.1]), part(box(0.2, 0.1, 0.05), paint(color.wine), [0.67, 1.47, 0.2], [0, 0, 0.1]))
  },

  'mesa-jantar'(w, h, d, g) {
    g.add(part(box(w, 0.08, d), wood(), [0, h - 0.04, 0]), part(box(w * 0.94, 0.02, 0.5), paint(color.wine), [0, h + 0.01, 0]))
    legs(g, w, h - 0.08, d, 0.16, 0.09)
    for (const x of [-1.2, 0, 1.2]) candle(g, x, h, 0)
    for (const x of [-1.6, -0.6, 0.6, 1.6]) {
      for (const z of [-1, 1]) {
        g.add(part(tube(0.17, 0.12, 0.03, 10), bone(), [x, h + 0.02, z * (d / 2 - 0.28)]))
        // Cadeiras rentes à mesa: o encosto passa pouco do limite dela. Nenhuma ficou reta.
        const chair = piece('cadeira')
        chair.position.set(x, 0, z * (d / 2 - 0.18))
        chair.rotation.y = (z > 0 ? Math.PI : 0) + Math.sin(x * 9 + z) * 0.12
        g.add(chair)
      }
    }
  },

  cristaleira(w, h, d, g) {
    shelves(w, h, d, g, false)
    for (let i = 0; i < 26; i++) {
      const [x, row] = [-w / 2 + 0.25 + (i % 13) * ((w - 0.5) / 12), 1 + Math.floor(i / 13)]
      g.add(part(tube(0.08, 0.05, 0.14, 7), i % 5 ? bone() : gold(), [x, 0.16 + row * ((h - 0.1) / Math.floor(h / 0.5)), 0.05]))
    }
  },

  piano(w, h, d, g) {
    g.add(piece('piano'))
    candle(g, w / 2 - 0.3, h, -d * 0.2)
    g.add(part(ball(0.14), bone(), [-0.5, h + 0.13, -d * 0.2]), part(box(0.5, 0.36, 0.02), bone(), [0, 0.76, 0.27], [-0.1, 0, 0]))
  },


  bancada(w, h, d, g) {
    g.add(part(box(w - 0.08, h - 0.08, d - 0.08), wood(), [0, (h - 0.08) / 2, 0]), part(box(w, 0.08, d), paint(0x8d8496), [0, h - 0.04, 0]))
    for (let x = -w / 2 + 0.4; x < w / 2 - 0.2; x += 0.8) for (const z of [-1, 1]) g.add(part(ball(0.035, 0), gold(), [x, h * 0.62, z * (d / 2 - 0.02)]))
    g.add(part(tube(0.16, 0.1, 0.14, 8), paint(color.bottle), [-w / 4, h + 0.07, 0]), part(ball(0.09), paint(0xb9552c), [-w / 4, h + 0.16, 0]), part(box(0.36, 0.03, 0.22), light(), [w / 4, h + 0.02, 0.05], [0, 0.4, 0]))
  },

  despensa(w, h, d, g) {
    g.add(part(box(w, h, d - 0.06), wood(), [0, h / 2, -0.03]), part(box(w + 0.06, 0.1, d + 0.06), light(), [0, h - 0.05, 0]))
    for (const x of [-1, 1]) {
      g.add(part(box(w / 2 - 0.05, h - 0.3, 0.05), light(), [x * (w / 4), h / 2 - 0.03, d / 2 - 0.02]))
      g.add(part(box(w / 2 - 0.24, 0.7, 0.02), hole(), [x * (w / 4), h * 0.68, d / 2 + 0.01]), part(ball(0.04, 0), gold(), [x * 0.07, 1.05, d / 2 + 0.04]))
      for (const y of [-0.18, 0, 0.18]) g.add(part(box(w / 2 - 0.24, 0.03, 0.02), light(), [x * (w / 4), h * 0.68 + y, d / 2 + 0.02]))
    }
    for (const x of [-0.3, 0.1, 0.35]) g.add(part(tube(0.1, 0.1, 0.24, 7), paint(color.bottle), [x, h + 0.12, 0]))
  },

  cama: whole('cama'),

  criado(w, h, d, g) {
    g.add(part(box(w, h, d), wood(), [0, h / 2, 0]), part(box(w + 0.05, 0.04, d + 0.05), light(), [0, h, 0]), part(box(w - 0.12, 0.2, 0.02), light(), [0, h * 0.62, d / 2 + 0.01]), part(ball(0.03, 0), gold(), [0, h * 0.62, d / 2 + 0.035]))
    candle(g, -w / 2 + 0.14, h + 0.02, -d / 2 + 0.14)
  },

  penteadeira(_w, _h, _d, g) {
    g.add(piece('penteadeira'))
    // Rachado bem no meio.
    for (const [x, y, r] of [[-0.05, 0.1, 0.5], [0.1, -0.08, -0.7], [0.02, 0.24, -0.2]]) g.add(part(box(0.015, 0.34, 0.01), hole(), [x, 1.33 + y, -0.24], [0, 0, r]))
    for (const [x, c] of [[-0.6, color.wine], [-0.45, 0x58b7a4], [0.55, color.mustard]] as const) g.add(part(tube(0.03, 0.05, 0.14, 6), paint(c, 0.2), [x, 0.86, 0]))
  },

  banheira(_w, h, _d, g) {
    // O contorno da louça na altura da água, em x e z.
    const edge = [[0.95, 0], [0.74, 0.31], [0.39, 0.39], [0, 0.39], [-0.38, 0.38], [-0.81, 0.33], [-0.97, 0], [-0.85, -0.35], [-0.4, -0.4], [0, -0.41], [0.4, -0.4], [0.85, -0.35]]
    const water = new THREE.ShapeGeometry(new THREE.Shape(edge.map(([x, z]) => new THREE.Vector2(x, -z))))
    g.add(piece('banheira'), part(water, paint(0x3e6f74, 0.25), [0, h - 0.22, 0], [-Math.PI / 2, 0, 0]))
    // O pato vigia a água.
    g.add(part(ball(0.11), paint(0xf2c230, 0.2), [-0.4, h - 0.14, 0.1]), part(ball(0.075), paint(0xf2c230, 0.2), [-0.32, h, 0.1]), part(new THREE.ConeGeometry(0.03, 0.08, 4), paint(0xe0702c), [-0.23, h, 0.1], [0, 0, -Math.PI / 2]))
  },

  pia(w, h, d, g) {
    g.add(part(box(w, 0.16, d), paint(0xcfc5c4), [0, h - 0.08, 0]), part(box(w - 0.16, h - 0.16, d - 0.14), wood(), [0, (h - 0.16) / 2, -0.03]), part(tube(0.2, 0.2, 0.02, 10), hole(), [-0.2, h + 0.005, 0.02]))
    g.add(part(tube(0.025, 0.025, 0.24, 6), gold(), [-0.2, h + 0.12, -d / 2 + 0.1]), part(box(0.7, 0.9, 0.04), gold(), [0, h + 0.85, -d / 2 + 0.02]), part(box(0.6, 0.8, 0.05), paint(0x8f93b8, 0.25), [0, h + 0.85, -d / 2 + 0.03]))
  },

  vaso(w, h, d, g) {
    const white = paint(0xcfc5c4)
    g.add(part(tube(0.24, 0.16, h - 0.04, 8), white, [0, h / 2, 0.08]), part(tube(0.26, 0.26, 0.05, 10), wood(), [0, h, 0.08]), part(box(w - 0.1, 0.5, 0.2), white, [0, h + 0.2, -d / 2 + 0.11]))
    g.add(part(box(0.02, 1.4, 0.02), gold(), [0.24, h + 1.1, -d / 2 + 0.1]), part(ball(0.04, 0), gold(), [0.24, h + 0.4, -d / 2 + 0.1]))
  },

  biombo(w, h, _d, g) {
    const n = 3
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5)
      g.add(part(box(w / n, h, 0.04), wood(), [x, h / 2, 0], [0, i % 2 ? 0.12 : -0.12, 0]), part(box(w / n - 0.14, h - 0.24, 0.05), paint(0x6d8a6e), [x, h / 2, 0], [0, i % 2 ? 0.12 : -0.12, 0]))
    }
  },

  armadura: whole('armadura'),

  manequins(w, h, d, g) {
    // Fantasias velhas em corpos sem cabeça. Um deles ganhou um abajur.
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

  caixas(w, h, d, g) {
    const card = [light(), wood(), paint(0x6a5640)]
    const base = h * 0.55
    g.add(part(box(w * 0.56, base, d * 0.9), card[0], [-w * 0.2, base / 2, 0]), part(box(w * 0.4, base * 0.8, d * 0.7), card[1], [w * 0.28, base * 0.4, d * 0.1], [0, 0.12, 0]))
    g.add(part(box(w * 0.42, h - base, d * 0.6), card[2], [-w * 0.18, base + (h - base) / 2, 0.05], [0, -0.2, 0]), part(box(w * 0.3, 0.3, d * 0.4), card[0], [w * 0.28, base * 0.8 + 0.15, 0], [0, 0.4, 0]))
    g.add(part(box(0.06, base + 0.02, d * 0.92), paint(color.mustard), [-w * 0.2, base / 2, 0]), part(ball(0.2), paint(0x58b7a4), [w * 0.3, base * 0.8 + 0.48, 0.1]))
  },

  adega(w, h, d, g) {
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

  caldeira(w, h, d, g) {
    const rust = paint(0x6e4436)
    g.add(part(tube(d * 0.48, d * 0.52, h - 0.4, 10), iron(), [0, h / 2 - 0.1, 0]), part(new THREE.SphereGeometry(d * 0.48, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), rust, [0, h - 0.4, 0]))
    for (const y of [0.5, 1.4]) g.add(part(tube(d * 0.55, d * 0.55, 0.1, 10), rust, [0, y, 0]))
    g.add(part(box(0.56, 0.4, 0.1), rust, [0, 0.75, d * 0.5]), part(box(0.4, 0.08, 0.04), paint(0xff7a3c, 0.9), [0, 0.8, d * 0.56]), part(box(0.4, 0.08, 0.04), paint(0xff7a3c, 0.9), [0, 0.67, d * 0.56]))
    // Mostradores que parecem uma cara de sono.
    for (const x of [-0.22, 0.22]) g.add(part(tube(0.13, 0.13, 0.05, 10), bone(), [x, 1.62, d * 0.45], [Math.PI / 2, 0, 0]), part(box(0.02, 0.1, 0.02), hole(), [x, 1.6, d * 0.48], [0, 0, x * 2]))
    for (const x of [-1, 1]) g.add(part(tube(0.1, 0.1, 3.2 - 1.1, 7), rust, [x * (w / 2 - 0.12), 1.1 + (3.2 - 1.1) / 2, -0.1]), part(tube(0.1, 0.1, 0.4, 7), rust, [x * (w / 2 - 0.3), 1.1, -0.1], [0, 0, Math.PI / 2]))
  },

  barris(w, h, d, g) {
    barrel(g, w * 0.02, 0, 0.12, 0.48, h * 0.9, true)
    barrel(g, -w * 0.33, 0, -d * 0.28, 0.24, h * 0.6)
    barrel(g, w * 0.36, 0, -d * 0.24, 0.24, h * 0.7)
  },

  pilar(w, h, d, g) {
    const stone = paint(0x4c4760)
    g.add(part(box(w * 0.8, h, d * 0.8), stone, [0, h / 2, 0]), part(box(w, 0.3, d), stone, [0, 0.15, 0]), part(box(w, 0.3, d), stone, [0, h - 0.15, 0]))
  },

  corrimao(w, h, d, g) {
    // O corrimão corre pelo lado comprido, seja qual for.
    const along = w > d
    const size = Math.max(w, d)
    g.add(part(along ? box(w, 0.08, 0.1) : box(0.1, 0.08, d), light(), [0, h - 0.04, 0]), part(along ? box(w, 0.06, 0.08) : box(0.08, 0.06, d), wood(), [0, 0.03, 0]))
    for (let p = -size / 2 + 0.05; p < size / 2; p += 0.24) g.add(part(tube(0.025, 0.035, h - 0.1, 5), wood(), along ? [p, h / 2, 0] : [0, h / 2, p]))
  },
}
