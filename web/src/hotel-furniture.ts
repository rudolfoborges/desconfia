import * as THREE from 'three'
import type { Maker } from './furniture'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, dark, gold, ink, iron, lettering, pale, wood } from './props'
import { surface, tiledBox } from './surfaces'

// Os móveis do hotel na neve. Costas para -z e frente para +z; w é a largura e d, a fundura.

const snow = 0xf4f7ff
const hole = () => paint(0x160d1c)
const white = () => paint(0xdcd8e4, 0.1)

/** Um par de esquis em pé, um deles sempre torto. */
function skis(g: THREE.Object3D, x: number, z: number, tint: number, h = 1.75, broken = false) {
  for (const s of [-1, 1]) {
    const tall = broken && s > 0 ? h * 0.55 : h
    g.add(part(box(0.09, tall, 0.025), paint(tint, 0.15), [x + s * 0.07, tall / 2 + 0.06, z], [-0.08, 0, s * 0.02]))
    g.add(part(box(0.06, 0.07, 0.07), ink(), [x + s * 0.07, 0.62, z + 0.05]))
    if (!broken || s < 0) g.add(part(box(0.09, 0.17, 0.02), paint(tint, 0.15), [x + s * 0.07, tall + 0.1, z - 0.02], [0.55, 0, 0]))
  }
}

/** Mala com cantos de latão e um adesivo de algum lugar mais quente. */
function suitcase(g: THREE.Object3D, w: number, h: number, d: number, tint: number, at: [number, number, number], turn = 0) {
  const s = new THREE.Group()
  s.position.set(...at)
  s.rotation.y = turn
  s.add(part(box(w, h, d), paint(tint), [0, h / 2, 0]), part(box(w + 0.02, 0.03, d + 0.02), dark(), [0, h * 0.62, 0]), part(new THREE.TorusGeometry(0.07, 0.016, 4, 7, Math.PI), dark(), [0, h * 0.45, d / 2 + 0.01], [0.5, 0, 0]))
  for (const x of [-1, 1]) for (const y of [0.05, h - 0.05]) s.add(part(ball(0.045, 0), gold(), [x * (w / 2 - 0.02), y, d / 2 - 0.02]))
  s.add(part(tube(0.07, 0.07, 0.01, 8), paint(0xeab13c, 0.3), [w * 0.28, h * 0.3, d / 2 + 0.006], [Math.PI / 2, 0, 0]))
  g.add(s)
}

export const hotelFurniture: Record<string, Maker> = {
  balcao(w, h, d, g) {
    g.add(part(box(w - 0.1, h - 0.08, d - 0.14), wood(), [0, (h - 0.08) / 2, 0]), part(box(w, 0.08, d), pale(), [0, h - 0.04, 0]), part(box(w - 0.06, 0.1, d - 0.08), dark(), [0, 0.05, 0]))
    for (const z of [-1, 1]) for (let x = -w / 2 + 0.48; x < w / 2 - 0.3; x += 0.72) g.add(part(box(0.58, 0.68, 0.02), z > 0 ? dark() : pale(), [x, 0.55, z * (d / 2 - 0.065)]))
    g.add(part(tube(0.022, 0.022, w - 0.2, 6), gold(), [0, 0.2, d / 2 + 0.04], [0, 0, Math.PI / 2]))
    // A recepção volta já desde 1987.
    const sign = lettering('Volto já\n(desde 1987)', 0.42, 0.2)
    sign.position.set(-0.62, h + 0.11, 0.2)
    sign.rotation.x = -0.25
    g.add(sign, part(box(0.44, 0.22, 0.02), dark(), [-0.62, h + 0.11, 0.185], [-0.25, 0, 0]))
    // Uma pilha de cartas de reclamação, e o peso de papel que é uma dentadura.
    for (let i = 0; i < 6; i++) g.add(part(box(0.22, 0.012, 0.16), bone(), [-1.05 + (i % 2) * 0.02, h + 0.008 + i * 0.012, 0], [0, i * 0.3, 0]))
    g.add(part(new THREE.TorusGeometry(0.05, 0.018, 4, 8, Math.PI), paint(0xd9576b, 0.25), [-1.05, h + 0.1, -0.02], [Math.PI / 2, 0, 0]))
  },

  'lareira-hotel'(w, _h, d, g) {
    const stone = [0x6d6470, 0x7b7180, 0x5c5462].map((c) => paint(c))
    g.add(part(box(w, 0.1, d + 0.5), stone[2], [0, 0.05, 0.25]))
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(part(box(0.46, 0.4, d * (0.94 - (i % 2) * 0.08)), stone[(i + (s > 0 ? 1 : 0)) % 3], [s * (w / 2 - 0.24 + (i % 2) * 0.02), 0.3 + i * 0.36, 0], [0, 0, (i % 3) * 0.02 - 0.02]))
    g.add(part(box(w * 0.62, 1.1, 0.06), hole(), [0, 0.6, -d / 2 + 0.08]), part(box(w, 0.44, d), stone[1], [0, 1.38, 0]), part(box(w + 0.16, 0.12, d + 0.14), wood(), [0, 1.66, 0.04]))
    g.add(part(box(w * 0.72, 3.2 - 1.72, d * 0.76), stone[0], [0, 1.72 + (3.2 - 1.72) / 2, -0.06]))
    for (const [x, y, r] of [[-0.2, 0.17, 0.3], [0.16, 0.17, -0.25], [0, 0.3, 0.05]]) g.add(part(tube(0.07, 0.08, 0.72, 7), dark(), [x * 0.6, y, 0.02], [0.2, 0, Math.PI / 2 + r]))
    for (const [x, y, s] of [[-0.24, 0.42, 0.17], [0.02, 0.5, 0.24], [0.24, 0.4, 0.15]]) g.add(part(new THREE.ConeGeometry(s * 0.6, s * 2, 5), paint(0xff8a3c, 1), [x, y, 0.02]), part(new THREE.ConeGeometry(s * 0.32, s * 1.2, 5), paint(0xffd873, 1.2), [x, y - 0.06, 0.08]))
    // O alce não morreu: ficou preso do outro lado da parede. Ganhou um gorro.
    const fur = 0x6b4429
    blob(g, fur, 0, 2.28, 0.28, 0.19, 0.24, 0.2, 0.05)
    blob(g, 0x855a38, 0, 2.14, 0.46, 0.13, 0.12, 0.15, 0.05)
    for (const s of [-1, 1]) {
      g.add(part(ball(0.045), bone(), [s * 0.1, 2.36, 0.42]), part(ball(0.02), ink(), [s * 0.085, 2.355, 0.462]), part(ball(0.022), ink(), [s * 0.05, 2.15, 0.6]))
      g.add(part(tube(0.028, 0.04, 0.4, 5), pale(), [s * 0.3, 2.52, 0.2], [0, 0, -s * 1.1]))
      for (let i = 0; i < 3; i++) g.add(part(tube(0.014, 0.026, 0.24, 5), pale(), [s * (0.3 + i * 0.1), 2.66 + i * 0.03, 0.2], [0, 0, -s * (0.1 + i * 0.18)]))
    }
    g.add(part(new THREE.ConeGeometry(0.17, 0.26, 8), paint(color.wine, 0.2), [0.02, 2.6, 0.26], [0, 0, -0.2]), part(ball(0.05), bone(), [0.06, 2.75, 0.26]))
    for (const [x, c] of [[-0.75, color.wine], [0.72, 0x3f7fb0]] as const) g.add(part(box(0.13, 0.26, 0.05), paint(c, 0.15), [x, 1.46, d / 2 + 0.1], [0, 0, 0.08]), part(box(0.2, 0.1, 0.05), paint(c, 0.15), [x + 0.05, 1.32, d / 2 + 0.1], [0, 0, 0.08]))
  },

  carrinho(w, _h, d, g) {
    g.add(part(box(w, 0.08, d), paint(0x8e2740), [0, 0.24, 0]), part(box(w + 0.04, 0.05, d + 0.04), gold(), [0, 0.19, 0]))
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(tube(0.09, 0.09, 0.05, 9), ink(), [x * (w / 2 - 0.12), 0.09, z * (d / 2 - 0.08)], [Math.PI / 2, 0, 0]))
    for (const x of [-1, 1]) g.add(part(tube(0.025, 0.025, 1.1, 6), gold(), [x * (w / 2 - 0.05), 0.8, 0]))
    g.add(part(new THREE.TorusGeometry(w / 2 - 0.05, 0.025, 5, 12, Math.PI), gold(), [0, 1.33, 0], [0, 0, 0]).clone())
    g.children.at(-1)!.scale.y = 0.45
    suitcase(g, 0.75, 0.4, 0.5, 0x5a6a48, [-0.32, 0.28, 0.02], 0.05)
    suitcase(g, 0.6, 0.34, 0.44, 0x8a6a2c, [-0.28, 0.68, 0.03], -0.15)
    suitcase(g, 0.5, 0.52, 0.36, 0x6b2436, [0.42, 0.28, 0.08], 0.2)
    // Alguém veio passar o fim de semana com uma palmeira.
    g.add(part(tube(0.13, 0.09, 0.2, 8), paint(0xb9552c), [0.42, 0.9, 0.02]), part(tube(0.025, 0.035, 0.36, 5), pale(), [0.42, 1.15, 0.02]))
    for (let i = 0; i < 6; i++) g.add(part(new THREE.ConeGeometry(0.045, 0.36, 4), paint(0x4f8f3a, 0.15), [0.42 + Math.cos(i * 1.05) * 0.14, 1.36, 0.02 + Math.sin(i * 1.05) * 0.14], [Math.sin(i * 1.05) * 1.2, 0, -Math.cos(i * 1.05) * 1.2]))
  },

  casacos(w, h, d, g) {
    g.add(part(box(w, 0.16, 0.06), wood(), [0, h - 0.16, -d / 2 + 0.05]), part(box(w, 0.06, d * 0.7), pale(), [0, h, -0.05]))
    const cloths = [0xb23350, 0x3f7fb0, 0xeab13c, 0x4f8f5a, 0x8c6bb0, 0xe0702c]
    cloths.forEach((c, i) => {
      const x = -w / 2 + 0.28 + i * ((w - 0.56) / 5)
      const long = 0.95 + (i % 3) * 0.12
      const coat = part(tube(0.14, 0.25, long, 7), paint(c, 0.08), [x, h - 0.32 - long / 2, 0])
      coat.scale.z = 0.62
      g.add(coat, part(new THREE.TorusGeometry(0.11, 0.05, 5, 8), bone(), [x, h - 0.32, 0], [Math.PI / 2, 0, 0]), part(tube(0.012, 0.012, 0.16, 4), gold(), [x, h - 0.22, -0.02]))
      for (const s of [-1, 1]) g.add(part(tube(0.055, 0.065, 0.62, 6), paint(c, 0.08), [x + s * 0.2, h - 0.68, 0.02], [0, 0, s * 0.14]), part(ball(0.06), i % 2 ? ink() : bone(), [x + s * 0.245, h - 1.01, 0.02]))
      // Um dos casacos está de olho em quem entra.
      if (i === 3) for (const s of [-1, 1]) g.add(part(ball(0.06), bone(), [x + s * 0.075, h - 0.52, 0.12]), part(ball(0.026), ink(), [x + s * 0.06, h - 0.525, 0.17]))
    })
    for (let i = 0; i < 4; i++) g.add(part(tube(0.07, 0.08, 0.26, 7), paint([0x3a3552, 0x6b2436][i % 2]), [-w / 2 + 0.4 + i * 0.62, 0.17, 0.02]), part(box(0.13, 0.1, 0.28), paint([0x3a3552, 0x6b2436][i % 2]), [-w / 2 + 0.4 + i * 0.62, 0.06, 0.09]))
  },

  esquis(w, _h, d, g) {
    for (const y of [0.55, 1.25]) g.add(part(box(w, 0.1, 0.06), wood(), [0, y, -d / 2 + 0.05]), part(box(w, 0.06, 0.05), gold(), [0, y, d / 2 - 0.12]))
    const tints = [0xb23350, 0x3f7fb0, 0xeab13c, 0x4f8f5a, 0xe79ab0]
    tints.forEach((c, i) => skis(g, -w / 2 + 0.3 + i * ((w - 0.6) / 4), 0, c, 1.62 + (i % 2) * 0.12, i === 2))
    g.add(part(tube(0.012, 0.012, 1.2, 5), iron(), [w / 2 - 0.08, 0.65, 0.02], [0, 0, -0.06]), part(tube(0.06, 0.06, 0.012, 8), ink(), [w / 2 - 0.05, 0.16, 0.02]))
  },

  banco(w, h, d, g) {
    for (const z of [-0.5, 0.5]) g.add(part(box(w, 0.06, d * 0.44), pale(), [0, h - 0.03, z * d * 0.5]))
    for (const x of [-1, 1]) g.add(part(box(0.08, h - 0.06, d * 0.8), wood(), [x * (w / 2 - 0.2), (h - 0.06) / 2, 0]))
    g.add(part(box(0.24, 0.06, 0.16), paint(0x3f7fb0, 0.2), [-w / 2 + 0.4, h + 0.03, 0], [0, 0.4, 0])) // uma luva perdida
  },

  freezer(w, h, d, g) {
    g.add(part(box(w, h - 0.14, d), white(), [0, (h - 0.14) / 2, 0]), part(box(w + 0.03, 0.12, d + 0.03), paint(0xf4f1fa, 0.15), [0, h - 0.06, 0]), part(box(0.5, 0.05, 0.05), iron(), [0, h - 0.12, d / 2 + 0.03]))
    const label = lettering('Só gelo.\nPode confiar.', 0.52, 0.2, { back: '#3f7fb0', front: '#ffffff' })
    label.position.set(-0.45, 0.5, d / 2 + 0.006)
    g.add(label)
    for (let i = 0; i < 9; i++) blob(g, snow, -w / 2 + 0.1 + (i / 8) * (w - 0.2), h - 0.15, d / 2 - 0.02, 0.09 + (i % 3) * 0.02, 0.05 + (i % 2) * 0.03, 0.05, 0.3)
    for (let i = 0; i < 5; i++) g.add(part(new THREE.ConeGeometry(0.025, 0.12 + (i % 3) * 0.07, 5), paint(0xcfeafb, 0.35), [w / 2 - 0.7 + i * 0.13, h - 0.22, d / 2 + 0.01], [Math.PI, 0, 0]))
    // Uma manga ficou para fora, e ninguém quis perguntar.
    g.add(part(tube(0.05, 0.065, 0.24, 6), paint(0x8c6bb0, 0.1), [0.55, h - 0.18, d / 2 + 0.1], [0.9, 0, 0]))
  },

  'cama-hotel'(w, h, d, g) {
    g.add(part(box(w, 0.3, d - 0.1), wood(), [0, 0.25, 0]), part(box(w - 0.06, 0.26, d - 0.16), paint(0xe9e2d8, 0.12), [0, 0.5, 0]))
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(tube(0.05, 0.04, 0.14, 6), dark(), [x * (w / 2 - 0.12), 0.07, z * (d / 2 - 0.16)]))
    g.add(part(box(w, 0.86, 0.09), wood(), [0, 0.68, -d / 2 + 0.05]), part(box(w - 0.24, 0.5, 0.03), paint(0x7a3040), [0, 0.78, -d / 2 + 0.11]))
    for (const x of [-1, 1]) blob(g, 0xf4efe6, x * w * 0.23, h - 0.02, -d / 2 + 0.36, 0.32, 0.11, 0.2)
  },

  'criado-hotel'(w, h, d, g) {
    g.add(part(box(w, h - 0.04, d), wood(), [0, (h - 0.04) / 2, 0]), part(box(w + 0.04, 0.04, d + 0.03), pale(), [0, h - 0.02, 0]))
    for (const y of [0.18, 0.4]) g.add(part(box(w - 0.1, 0.17, 0.02), pale(), [0, y, d / 2 + 0.008]), part(ball(0.025, 0), gold(), [0, y, d / 2 + 0.03]))
  },

  comoda(w, h, d, g) {
    g.add(part(box(w, h - 0.05, d - 0.02), wood(), [0, (h - 0.05) / 2, 0]), part(box(w + 0.03, 0.05, d), pale(), [0, h - 0.025, 0]))
    for (let i = 0; i < 6; i++) {
      const [x, y] = [(i % 2 ? 1 : -1) * w * 0.24, 0.16 + Math.floor(i / 2) * 0.235]
      const open = i === 3 ? 0.07 : 0 // uma gaveta que não fecha
      g.add(part(box(w * 0.45, 0.2, 0.03 + open), pale(), [x, y, d / 2 + open / 2]), part(ball(0.024, 0), gold(), [x, y, d / 2 + 0.03 + open]))
    }
    // O espelho pende da parede, em cima.
    g.add(part(box(0.62, 0.8, 0.04), gold(), [0, 1.6, -d / 2 + 0.03], [0, 0, 0.03]), part(box(0.52, 0.7, 0.045), paint(0x9fb8c9, 0.22), [0, 1.6, -d / 2 + 0.032], [0, 0, 0.03]))
  },

  malas(w, h, d, g) {
    const tints = [0x6b2436, 0x5a6a48, 0x8a6a2c, 0x3f5a78, 0x74402e, 0x59466e]
    const low = h * 0.34
    suitcase(g, w * 0.52, low, d * 0.62, tints[0], [-w * 0.22, 0, d * 0.12], 0.04)
    suitcase(g, w * 0.42, low * 1.25, d * 0.5, tints[1], [w * 0.27, 0, d * 0.16], -0.1)
    suitcase(g, w * 0.7, low * 0.9, d * 0.34, tints[2], [0.05, 0, -d * 0.3])
    suitcase(g, w * 0.44, low * 0.85, d * 0.5, tints[3], [-w * 0.2, low, d * 0.06], -0.12)
    suitcase(g, w * 0.34, low, d * 0.42, tints[4], [w * 0.2, low * 1.25, -0.02], 0.2)
    suitcase(g, w * 0.36, low * 0.7, d * 0.36, tints[5], [-w * 0.16, low * 1.85, 0], 0.3)
    // Uma delas tem dono, e ele não saiu.
    g.add(part(box(0.09, 0.05, 0.14), paint(0xe9b98f, 0.15), [w * 0.2, low * 2.24, d * 0.2]))
  },

  prateleira(w, h, d, g) {
    const rows = 4
    for (let i = 0; i <= rows; i++) g.add(part(box(w, 0.05, d), wood(), [0, 0.06 + (i * (h - 0.1)) / rows, 0]))
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 3) g.add(part(box(0.06, h, d), dark(), [x, h / 2, 0]))
    const y = (row: number) => 0.085 + (row * (h - 0.1)) / rows
    const step = (w - 0.5) / 7
    // Achados e perdidos: guarda-chuva, bota, capacete, abacaxi, patinho.
    for (let i = 0; i < 8; i++) {
      const x = -w / 2 + 0.25 + i * step
      g.add(part(box(0.34, 0.24, d * 0.7), i % 3 ? pale() : paint(0x6a5640), [x, y(0) + 0.12, 0], [0, (i % 3) * 0.08, 0]))
      const c = [0xb23350, 0x3f7fb0, 0xeab13c, 0x4f8f5a, 0x8c6bb0][i % 5]
      if (i % 2) blob(g, c, x, y(1) + 0.11, 0, 0.15, 0.13, 0.17, 0.08)
      else g.add(part(tube(0.06, 0.07, 0.24, 7), paint(c, 0.08), [x, y(1) + 0.12, -0.03]), part(box(0.12, 0.09, 0.26), paint(c, 0.08), [x, y(1) + 0.045, 0.05]))
      g.add(part(tube(0.05, 0.05, 0.3, 6), paint([0x3f7fb0, 0xeab13c, 0xb23350][i % 3], 0.08), [x, y(2) + 0.05, 0], [Math.PI / 2, 0, i * 0.3]), part(box(0.2, 0.16, 0.2), i % 2 ? pale() : wood(), [x + 0.02, y(3) + 0.08, 0], [0, i * 0.4, 0]))
    }
    const sign = lettering('Achados e perdidos', 1.3, 0.2)
    sign.position.set(0, h - 0.1, d / 2 + 0.012)
    g.add(sign)
  },

  lavadoras(w, h, d, g) {
    const n = Math.round(w / 0.8)
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5)
      g.add(part(box(w / n - 0.03, h - 0.03, d - 0.03), white(), [x, (h - 0.03) / 2, 0]), part(box(w / n - 0.12, 0.13, 0.02), paint(0x5b6a8a, 0.1), [x, h - 0.13, d / 2 - 0.01]))
      g.add(part(tube(0.27, 0.27, 0.03, 16), iron(), [x, 0.43, d / 2 - 0.01], [Math.PI / 2, 0, 0]), part(tube(0.21, 0.21, 0.032, 16), paint(0x24364a, 0.2), [x, 0.43, d / 2 - 0.006], [Math.PI / 2, 0, 0]))
      g.add(part(tube(0.035, 0.035, 0.03, 8), gold(), [x - 0.22, h - 0.13, d / 2 + 0.005], [Math.PI / 2, 0, 0]), part(ball(0.02), paint(i % 3 ? 0x4fc4ac : 0xe0533d, 0.7), [x + 0.22, h - 0.13, d / 2]))
    }
  },

  cesto(w, h, d, g) {
    const weave = paint(0xb48a4a)
    g.add(part(tube(1, 0.86, h * 0.78, 10), weave, [0, h * 0.39, 0]))
    g.children.at(-1)!.scale.set(w / 2, 1, d / 2)
    for (const y of [0.2, 0.42, 0.64]) {
      const band = part(tube(1.01 - (0.7 - y) * 0.18, 1.01 - (0.7 - y) * 0.18, 0.04, 10), paint(0x8f6a34), [0, y * h * 1.1, 0])
      band.scale.set(w / 2, 1, d / 2)
      g.add(band)
    }
    ;[0xb23350, 0xf4efe6, 0x3f7fb0, 0xeab13c, 0xe79ab0, 0x4f8f5a].forEach((c, i) => blob(g, c, Math.cos(i * 1.05) * w * 0.27, h * 0.82 + (i % 2) * 0.05, Math.sin(i * 1.05) * d * 0.27, 0.26, 0.13, 0.22, 0.08))
    // Uma cueca samba-canção de coração, bem à vista.
    g.add(part(box(0.34, 0.24, 0.04), paint(0xf4efe6, 0.2), [0.1, h * 0.72, d / 2 + 0.01], [-0.1, 0, 0.12]))
    for (const [x, y] of [[0.02, 0.68], [0.14, 0.78], [0.2, 0.66]]) g.add(part(ball(0.026), paint(0xd1304b, 0.4), [x, h * y, d / 2 + 0.035]))
  },

  varal(w, h, _d, g) {
    for (const x of [-1, 1]) g.add(part(tube(0.035, 0.045, h, 6), wood(), [x * (w / 2 - 0.05), h / 2, 0]), part(box(0.5, 0.06, 0.36), dark(), [x * (w / 2 - 0.05), 0.03, 0]))
    g.add(part(tube(0.01, 0.01, w - 0.1, 4), bone(), [0, h - 0.06, 0], [0, 0, Math.PI / 2]))
    const sheet = (x: number, wide: number, tall: number, tint: number) => {
      const s = part(box(wide, tall, 0.03), paint(tint, 0.15), [x, h - 0.08 - tall / 2, 0], [0.02, 0, 0.01])
      g.add(s)
      for (const e of [-1, 1]) g.add(part(box(0.03, 0.09, 0.05), pale(), [x + e * (wide / 2 - 0.08), h - 0.06, 0]))
    }
    sheet(-w * 0.28, 1.0, 1.55, 0xf4f1fa)
    sheet(w * 0.3, 0.9, 1.45, 0xcfe0ee)
    // Uma ceroula, com o bumbum abotoado.
    const long = paint(0xb23350, 0.15)
    g.add(part(box(0.34, 0.42, 0.05), long, [0.06, h - 0.3, 0]))
    for (const s of [-1, 1]) g.add(part(box(0.15, 0.78, 0.05), long, [0.06 + s * 0.095, h - 0.86, 0], [0, 0, s * 0.03]), part(ball(0.018), bone(), [0.06 + s * 0.08, h - 0.38, 0.03]))
  },
}

/** Uma parede de toras vista de perto: tábuas com a textura em escala. */
export function planks(w: number, h: number) {
  return part(tiledBox(w, h, 0.05, 2.2), surface('parede-toras'))
}
