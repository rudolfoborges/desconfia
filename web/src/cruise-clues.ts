import * as THREE from 'three'
import { box, color, paint, part, tube } from './models'
import { bone, gold, ink, note } from './props'
import type { PlotLook } from './scenarios'

/** The clues of the crime on the ship. */
export const clues: PlotLook['clues'] = {
  whistle(g) {
    g.rotation.y = 0.5
    g.add(part(tube(0.06, 0.06, 0.07, 10), gold(), [0, 0, 0], [Math.PI / 2, 0, 0]), part(box(0.15, 0.045, 0.06), gold(), [0.09, 0.035, 0]), part(new THREE.TorusGeometry(0.1, 0.012, 4, 12), paint(0xb23350, 0.2), [-0.14, -0.03, 0.02], [Math.PI / 2, 0, 0]))
  },
  napkin(g) {
    g.add(part(box(0.32, 0.012, 0.32), paint(0xf4d3dc, 0.3), [0, -0.02, 0], [0, 0.4, 0]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.2 - (i % 2) * 0.05, 0.012, 0.018), gold(), [0, -0.008, -0.08 + i * 0.05], [0, 0.4, 0]))
  },
  ticket(g) {
    g.rotation.y = -0.4
    g.add(part(box(0.36, 0.012, 0.18), bone(), [0, -0.03, 0]), part(box(0.1, 0.014, 0.18), paint(0x3f6ea0, 0.2), [-0.12, -0.028, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.16, 0.012, 0.014), ink(), [0.06, -0.022, -0.045 + i * 0.045]))
  },
  buoy(g) {
    for (let i = 0; i < 8; i++) g.add(part(new THREE.TorusGeometry(0.26, 0.08, 6, 4, Math.PI / 4), paint(i % 2 ? 0xe9e4ee : 0xe0533d, 0.15), [0, 0.04, 0], [Math.PI / 2, 0, (i * Math.PI) / 4]))
    const sheet = note(0.2, 0.24, 4)
    sheet.position.set(0.1, 0.13, 0)
    sheet.rotation.set(-Math.PI / 2, 0, 0.4)
    g.add(sheet)
  },
  label(g) {
    g.rotation.y = 0.4
    g.add(part(box(0.34, 0.012, 0.22), paint(0xc79257, 0.2), [0, 0, 0]), part(tube(0.02, 0.02, 0.016, 8), ink(), [-0.13, 0.002, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.18 - i * 0.03, 0.012, 0.016), ink(), [0.04, 0.006, -0.05 + i * 0.05]))
  },
  wrench(g) {
    g.rotation.y = -0.7
    const steel = () => paint(0x8b8fa3, 0.2)
    g.add(part(box(0.44, 0.03, 0.05), steel(), [0, 0, 0]), part(new THREE.TorusGeometry(0.06, 0.022, 4, 8, 4.6), steel(), [0.26, 0, 0], [Math.PI / 2, 0, -2.3]), part(tube(0.045, 0.045, 0.13, 8), bone(), [-0.04, 0, 0], [0, 0, Math.PI / 2]), part(box(0.02, 0.035, 0.1), paint(color.wine), [-0.04, 0, 0]))
  },
}
