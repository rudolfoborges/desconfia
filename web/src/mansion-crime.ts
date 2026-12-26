import * as THREE from 'three'
import { box, color, paint, part, tube } from './models'
import { paper, stroke } from './paper'
import type { PlotLook } from './scenarios'

// O primeiro enredo da mansão, Crime à meia-noite: as seis pistas.

const clues: PlotLook['clues'] = {
  retrato(g) {
    g.rotation.z = 0.09
    g.add(part(box(0.86, 0.66, 0.05), paint(color.mustard, 0.2)), part(box(0.74, 0.54, 0.02), paint(0x4a3a5c, 0.3), [0, 0, 0.02]))
    ;[-0.24, 0, 0.24].forEach((x, i) => {
      g.add(part(new THREE.IcosahedronGeometry(0.085, 1), paint(color.bone, 0.3), [x, 0.06, 0.03]), part(box(0.2, 0.18, 0.05), paint([0x8e2740, 0x2c5a49, 0x58b7a4][i], 0.2), [x, -0.14, 0.03]))
      if (i !== 1) for (const s of [-1, 1]) g.add(part(box(0.24, 0.03, 0.01), paint(color.wine, 0.8), [x, 0.06, 0.13], [0, 0, s * 0.8]))
    })
  },
  bilhete(g) {
    g.rotation.z = -0.07
    g.add(paper(0.42, 0.52), part(new THREE.IcosahedronGeometry(0.03, 0), paint(color.mustard, 0.4), [0, 0.22, 0.03]))
    for (let i = 0; i < 5; i++) g.add(stroke(0.28 - (i % 2) * 0.06, -(i % 2) * 0.03, 0.12 - i * 0.075, 0, color.night))
  },
  diario(g) {
    g.rotation.y = 0.5
    g.add(part(box(0.36, 0.09, 0.48), paint(color.wine, 0.25)), part(box(0.33, 0.07, 0.45), paint(color.bone, 0.2), [0.02, 0, 0]),
      part(box(0.38, 0.03, 0.08), paint(color.mustard, 0.4), [0, 0.04, 0]), part(new THREE.IcosahedronGeometry(0.04, 0), paint(color.iron), [0.19, 0.04, 0]))
  },
  arvore(g) {
    g.add(paper(0.8, 0.9), part(tube(0.03, 0.05, 0.4, 5), paint(color.wood), [0, -0.2, 0.02]), part(tube(0.12, 0.12, 0.01, 9), paint(0x9a6a45, 0.2), [0.2, -0.28, 0.02], [Math.PI / 2, 0, 0]))
    for (const [x, y] of [[-0.26, 0.05], [0.26, 0.05], [-0.13, 0.3], [0.13, 0.3]]) g.add(part(box(Math.abs(x) + 0.04, 0.03, 0.02), paint(color.wood), [x / 2, y - 0.08, 0.02], [0, 0, x > 0 ? 0.35 : -0.35]), part(tube(0.07, 0.07, 0.02, 8), paint(0x4f7a5c, 0.3), [x, y, 0.03], [Math.PI / 2, 0, 0]))
  },
  planta(g) {
    g.rotation.z = 0.12
    g.add(paper(0.7, 0.5, 0x5a78c8), part(box(0.24, 0.24, 0.022), paint(0x5a78c8, 0.35), [0.34, 0.1, 0], [0, 0, 0.7]))
    for (const [w, x, y, r] of [[0.5, 0, 0.14, 0], [0.5, 0, -0.14, 0], [0.28, -0.25, 0, 1.57], [0.28, 0.08, 0, 1.57]]) g.add(stroke(w, x, y, r, color.bone))
    for (const s of [-1, 1]) g.add(stroke(0.16, -0.08, 0, s * 0.8))
  },
  caixa(g) {
    g.rotation.y = Math.PI / 2 + 0.3
    const red = paint(0xb5402f, 0.15)
    g.add(part(box(0.62, 0.24, 0.32), red, [0, -0.12, 0]), part(box(0.56, 0.02, 0.26), paint(0x160d1c), [0, 0.002, 0]),
      part(box(0.62, 0.24, 0.04), red, [0, 0.11, -0.17], [-0.25, 0, 0]), part(box(0.05, 0.05, 0.36), paint(color.iron), [0.16, 0.03, 0.03], [0, 0.4, 0.1]),
      part(box(0.2, 0.14, 0.01), paint(color.bone, 0.4), [0, 0.12, -0.14], [-0.25, 0, 0.06]))
  },
}

export const crime: PlotLook = {
  start: 'comeco',
  letter: { from: 'da arca', after: 'a arca do sótão abrir' },
  props: {},
  clues,
}
