import * as THREE from 'three'
import { ball, box, paint, part, tube } from './models'
import { bone, gold, ink, note } from './props'
import type { PlotLook } from './scenarios'

/** The clues of the crime of the patient zero. */
export const zeroClues: PlotLook['clues'] = {
  mask(g) {
    g.rotation.y = 0.35
    const cloth = part(box(0.3, 0.03, 0.18), paint(0x8fd0e0, 0.35), [0, 0.01, 0])
    g.add(cloth)
    for (let i = 0; i < 3; i++) g.add(part(box(0.3, 0.012, 0.012), paint(0x5fa8bc, 0.3), [0, 0.03, -0.05 + i * 0.05]))
    for (const s of [-1, 1]) g.add(part(new THREE.TorusGeometry(0.075, 0.007, 4, 12), bone(), [s * 0.2, 0.01, 0], [Math.PI / 2, 0, 0]))
    g.add(part(box(0.1, 0.012, 0.03), paint(0xa8323f, 0.4), [0.05, 0.035, 0.06])) // somebody embroidered it
  },
  thermometer(g) {
    g.rotation.y = -0.5
    g.add(part(tube(0.025, 0.025, 0.42, 8), paint(0xdfe6ea, 0.5), [0, 0.01, 0], [0, 0, Math.PI / 2]), part(ball(0.045), paint(0xff3b30, 0.8), [-0.22, 0.01, 0]), part(tube(0.012, 0.012, 0.4, 6), paint(0xff3b30, 0.8), [0.01, 0.03, 0], [0, 0, Math.PI / 2]))
    for (let i = 0; i < 6; i++) g.add(part(box(0.008, 0.01, 0.03), ink(), [-0.12 + i * 0.055, 0.035, 0.012]))
  },
  leaflet(g) {
    // It never folds back the way it was.
    g.rotation.y = 0.25
    for (let i = 0; i < 5; i++) {
      g.add(part(box(0.09, 0.008, 0.36), bone(), [-0.17 + i * 0.085, 0.005 + (i % 2) * 0.012, 0], [0, 0, (i % 2 ? 1 : -1) * 0.3]))
      for (let k = 0; k < 6; k++) g.add(part(box(0.05, 0.006, 0.006), ink(), [-0.17 + i * 0.085, 0.022, -0.13 + k * 0.05], [0, 0, (i % 2 ? 1 : -1) * 0.3]))
    }
  },
  'contact-list'(g) {
    const sheet = note(0.26, 0.38, 6)
    sheet.rotation.set(-Math.PI / 2, 0, -0.2)
    g.add(sheet)
    // Finger prints: everybody who held it signed it.
    for (const [x, z] of [[-0.07, 0.1], [0.06, 0.13], [0.09, -0.08]]) g.add(part(tube(0.022, 0.022, 0.008, 9), paint(0x5fc98f, 0.6), [x, 0.012, z]))
  },
  petri(g) {
    g.rotation.y = 0.6
    g.add(part(tube(0.16, 0.15, 0.03, 14), paint(0xbfe6f5, 0.5), [0, 0, 0]), part(tube(0.135, 0.135, 0.012, 14), paint(0xf4d3dc, 0.4), [0, 0.018, 0]), part(tube(0.165, 0.165, 0.012, 14), paint(0xdfe6ea, 0.4), [0.2, 0.02, 0.05], [0, 0, 0.12]))
    for (const r of [-0.6, 0.6]) g.add(part(box(0.18, 0.012, 0.02), ink(), [0.2, 0.034, 0.05], [0, r, 0.12]))
  },
  'cage-tag'(g) {
    g.rotation.y = -0.35
    g.add(part(box(0.32, 0.016, 0.17), gold(), [0, 0, 0]), part(tube(0.012, 0.012, 0.02, 7), ink(), [-0.13, 0.006, 0]), part(tube(0.012, 0.012, 0.02, 7), ink(), [0.13, 0.006, 0]))
    // The paw of the witness
    g.add(part(tube(0.028, 0.028, 0.012, 9), ink(), [0, 0.01, 0.02]))
    for (let i = 0; i < 4; i++) g.add(part(tube(0.012, 0.012, 0.012, 7), ink(), [-0.036 + i * 0.024, 0.01, -0.025 - (i === 1 || i === 2 ? 0.012 : 0)]))
  },
}
