import * as THREE from 'three'
import { piece, whole } from './assets'
import type { Maker } from './furniture'
import { ball, box, color, paint, part, tube } from './models'
import { bone, dark, gold, lettering } from './props'
import { surface, tiledBox } from './surfaces'

// Os móveis do hotel na neve. Costas para -z e frente para +z; w é a largura e d, a fundura.

export const hotelFurniture: Record<string, Maker> = {
  balcao(_w, h, _d, g) {
    g.add(piece('balcao'))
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
    // O alce não morreu: ficou preso do outro lado da parede. Ganhou um gorro.
    g.add(piece('lareira-hotel'), part(box(w, 0.1, d + 0.5), paint(0x5c5462), [0, 0.05, 0.25]))
    for (const [x, y, r] of [[-0.2, 0.17, 0.3], [0.16, 0.17, -0.25], [0, 0.3, 0.05]]) g.add(part(tube(0.07, 0.08, 0.72, 7), dark(), [x * 0.6, y, 0.02], [0.2, 0, Math.PI / 2 + r]))
    for (const [x, y, s] of [[-0.24, 0.42, 0.17], [0.02, 0.5, 0.24], [0.24, 0.4, 0.15]]) g.add(part(new THREE.ConeGeometry(s * 0.6, s * 2, 5), paint(0xff8a3c, 1), [x, y, 0.02]), part(new THREE.ConeGeometry(s * 0.32, s * 1.2, 5), paint(0xffd873, 1.2), [x, y - 0.06, 0.08]))
    for (const [x, c] of [[-0.75, color.wine], [0.72, 0x3f7fb0]] as const) g.add(part(box(0.13, 0.26, 0.05), paint(c, 0.15), [x, 1.46, 0.36], [0, 0, 0.08]), part(box(0.2, 0.1, 0.05), paint(c, 0.15), [x + 0.05, 1.32, 0.36], [0, 0, 0.08]))
  },

  carrinho: whole('carrinho'),

  casacos(w, _h, _d, g) {
    const rack = piece('casacos')
    rack.scale.x = w / 2.8
    g.add(rack)
  },

  esquis: whole('esquis'),

  banco: whole('banco'),

  freezer(_w, _h, _d, g) {
    const label = lettering('Só gelo.\nPode confiar.', 0.52, 0.2, { back: '#3f7fb0', front: '#ffffff' })
    label.position.set(-0.45, 0.5, 0.373)
    g.add(piece('freezer'), label)
  },

  'cama-hotel': whole('cama-hotel'),

  'criado-hotel': whole('criado-hotel'),

  comoda(_w, _h, d, g) {
    g.add(piece('comoda'))
    // O espelho pende da parede, em cima.
    g.add(part(box(0.62, 0.8, 0.04), gold(), [0, 1.6, -d / 2 + 0.03], [0, 0, 0.03]), part(box(0.52, 0.7, 0.045), paint(0x9fb8c9, 0.22), [0, 1.6, -d / 2 + 0.032], [0, 0, 0.03]))
  },

  malas(w, _h, _d, g) {
    const pile = piece('malas') // uma delas tem dono, e ele não saiu
    pile.scale.x = w / 2
    g.add(pile)
  },

  prateleira(w, _h, _d, g) {
    const shelf = piece('prateleira')
    shelf.scale.x = w / 4
    const sign = lettering('Achados e perdidos', 1.3, 0.2)
    sign.position.set(0, 2.06, 0.306)
    g.add(shelf, sign)
  },

  lavadoras(w, _h, _d, g) {
    const n = Math.round(w / 0.8)
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5)
      const washer = piece('lavadora')
      washer.position.x = x
      g.add(washer, part(ball(0.02), paint(i % 3 ? 0x4fc4ac : 0xe0533d, 0.7), [x + 0.28, 0.79, 0.323]))
    }
  },

  cesto: whole('cesto'),

  varal: whole('varal'),
}

/** Uma parede de toras vista de perto: tábuas com a textura em escala. */
export function planks(w: number, h: number) {
  return part(tiledBox(w, h, 0.05, 2.2), surface('parede-toras'))
}
