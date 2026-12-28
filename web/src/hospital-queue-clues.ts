import * as THREE from 'three'
import { ball, box, paint, part, tube } from './models'
import { bone, gold, ink, iron, lettering, note } from './props'
import type { PlotLook } from './scenarios'

/** The clues of the crime of the line that never moves. */
export const queueClues: PlotLook['clues'] = {
  'roll-call'(g) {
    g.rotation.y = 0.2
    g.add(part(box(0.26, 0.018, 0.38), paint(0x7d4a35)), part(box(0.22, 0.012, 0.32), bone(), [0, 0.013, 0.01]), part(box(0.1, 0.03, 0.035), iron(), [0, 0.022, -0.165]))
    // Names, and a red line over the first one
    for (let i = 0; i < 6; i++) g.add(part(box(0.15 - (i % 3) * 0.02, 0.006, 0.012), ink(), [-0.015, 0.021, -0.1 + i * 0.042]))
    g.add(part(box(0.19, 0.008, 0.01), paint(0xc23a48, 0.6), [0, 0.024, -0.1], [0, 0.1, 0]))
  },
  crossword(g) {
    g.rotation.y = -0.4
    g.add(part(box(0.34, 0.012, 0.34), bone()))
    const black = new Set([1, 6, 8, 12, 16, 18, 23])
    for (let i = 0; i < 25; i++) if (black.has(i)) g.add(part(box(0.05, 0.006, 0.05), ink(), [-0.11 + (i % 5) * 0.055, 0.009, -0.11 + Math.floor(i / 5) * 0.055]))
    for (let i = 0; i <= 5; i++) g.add(part(box(0.275, 0.004, 0.006), ink(), [0, 0.008, -0.1375 + i * 0.055]), part(box(0.006, 0.004, 0.275), ink(), [-0.1375 + i * 0.055, 0.008, 0]))
    g.add(part(tube(0.01, 0.01, 0.24, 6), paint(0xeab13c, 0.4), [0.2, 0.015, 0.05], [Math.PI / 2, 0, 0.4]), part(ball(0.014, 1), paint(0xff8fa0, 0.4), [0.155, 0.015, -0.06]))
  },
  'dessert-spoon'(g) {
    g.rotation.y = 0.8
    const bowl = part(ball(0.065, 2), gold(), [0, 0.02, -0.15])
    bowl.scale.set(0.8, 0.3, 1.15)
    g.add(bowl, part(box(0.02, 0.012, 0.26), gold(), [0, 0.02, 0.04]), part(box(0.045, 0.014, 0.07), gold(), [0, 0.02, 0.18]))
    // It has been holding this piece for thirty-two years.
    g.add(part(box(0.08, 0.07, 0.08), new THREE.MeshLambertMaterial({ color: 0x62d66a, emissive: 0x62d66a, emissiveIntensity: 0.4, transparent: true, opacity: 0.8 }), [0, 0.065, -0.15], [0, 0.4, 0]))
  },
  menu(g) {
    g.rotation.y = -0.3
    const title = lettering('Hoje:\ngelatina', 0.22, 0.15, { back: '#8e2740', front: '#f1e6cf' })
    title.position.set(0, 0.012, -0.08)
    title.rotation.x = -Math.PI / 2
    g.add(part(box(0.26, 0.016, 0.38), paint(0x8e2740, 0.15)), part(box(0.22, 0.006, 0.16), bone(), [0, 0.01, 0.08]), title)
    for (let i = 0; i < 3; i++) g.add(part(box(0.15, 0.005, 0.01), ink(), [0, 0.015, 0.04 + i * 0.04]))
  },
  'heart-strip'(g) {
    g.rotation.y = 0.15
    // A long strip of paper, that falls from the edge of where it is
    g.add(part(box(0.6, 0.008, 0.13), bone()))
    for (let i = -7; i <= 7; i++) g.add(part(box(0.003, 0.003, 0.13), paint(0xff8fa0, 0.3), [i * 0.04, 0.005, 0]))
    const beat = [[-0.28, 0], [-0.18, 0], [-0.15, -0.04], [-0.12, 0.045], [-0.09, 0], [0, 0], [0.03, -0.045], [0.06, 0.04], [0.09, 0], [0.28, 0]]
    for (let i = 1; i < beat.length; i++) {
      const [[x1, z1], [x2, z2]] = [beat[i - 1], beat[i]]
      g.add(part(box(Math.hypot(x2 - x1, z2 - z1) + 0.006, 0.006, 0.01), paint(0xa8323f, 0.5), [(x1 + x2) / 2, 0.008, (z1 + z2) / 2], [0, -Math.atan2(z2 - z1, x2 - x1), 0]))
    }
  },
  'visitor-badge'(g) {
    g.rotation.set(0, 0.5, 0)
    const card = note(0.2, 0.28, 0)
    card.rotation.x = -Math.PI / 2
    const title = lettering('VISITA', 0.17, 0.06, { back: '#4f8fae', front: '#ffffff' })
    title.position.set(0, 0.012, -0.09)
    title.rotation.x = -Math.PI / 2
    g.add(card, title, part(tube(0.04, 0.04, 0.006, 12), paint(0xe8b48f, 0.3), [0, 0.01, 0]), part(box(0.1, 0.006, 0.05), paint(0x6d4a7d, 0.3), [0, 0.01, 0.065]))
    // The ribbon that goes around the neck
    g.add(part(new THREE.TorusGeometry(0.15, 0.01, 4, 20), paint(0xa8323f, 0.3), [0, 0.008, -0.27], [Math.PI / 2, 0, 0]))
  },
}
