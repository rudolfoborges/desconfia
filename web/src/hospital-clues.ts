import * as THREE from 'three'
import { ball, box, paint, part, tube } from './models'
import { bone, gold, ink, note } from './props'
import type { PlotLook } from './scenarios'

/** The clues of the crime at the hospital. */
export const clues: PlotLook['clues'] = {
  wristband(g) {
    g.rotation.y = 0.4
    g.add(part(new THREE.TorusGeometry(0.12, 0.02, 4, 16), paint(0x9fd0c4, 0.3), [0, 0.02, 0], [Math.PI / 2, 0, 0]), part(box(0.16, 0.012, 0.09), bone(), [0.12, 0.03, 0], [0, 0, 0.15]), part(box(0.1, 0.014, 0.014), ink(), [0.12, 0.034, 0], [0, 0, 0.15]))
  },
  'ticket-7'(g) {
    g.rotation.y = -0.3
    g.add(part(box(0.2, 0.012, 0.26), paint(0xf4d3dc, 0.35), [0, -0.02, 0]), part(box(0.1, 0.014, 0.025), paint(0xa8323f, 0.4), [0, -0.012, -0.06]), part(box(0.025, 0.014, 0.12), paint(0xa8323f, 0.4), [0.02, -0.012, 0], [0, -0.35, 0]))
    // The tail of the roll, that came along.
    for (let i = 0; i < 4; i++) g.add(part(box(0.2, 0.012, 0.08), paint(0xf4d3dc, 0.3), [0.02 * i, -0.018 + (i % 2) * 0.02, 0.18 + i * 0.07], [(i % 2 ? 1 : -1) * 0.5, 0, 0]))
  },
  prescription(g) {
    const sheet = note(0.24, 0.34, 3)
    sheet.rotation.set(-Math.PI / 2, 0, 0.25)
    g.add(sheet)
    for (let i = 0; i < 9; i++) g.add(part(box(0.05, 0.008, 0.01), paint(0x3f6ea0, 0.4), [-0.07 + (i % 3) * 0.06, 0.012, 0.02 + Math.floor(i / 3) * 0.04], [0, Math.sin(i * 7) * 1.4, 0])) // the handwriting
  },
  chart(g) {
    g.rotation.y = 0.5
    g.add(part(box(0.28, 0.02, 0.38), paint(0x9a7046, 0.15), [0, -0.02, 0]), part(box(0.24, 0.014, 0.32), bone(), [0, -0.008, 0.015]), part(box(0.12, 0.03, 0.04), gold(), [0, 0, -0.17]))
    // The fever went up, up, and gave up.
    for (const [x, z, r] of [[-0.07, 0.05, 0.9], [-0.02, 0, 0.6], [0.03, -0.05, 0.9], [0.075, 0.03, -1.35]]) g.add(part(box(0.08, 0.012, 0.012), paint(0xa8323f, 0.5), [x, 0.002, z], [0, r, 0]))
  },
  tag(g) {
    g.rotation.y = -0.5
    g.add(part(box(0.34, 0.012, 0.18), paint(0xc79257, 0.25), [0, -0.02, 0]), part(tube(0.02, 0.02, 0.016, 8), ink(), [-0.13, -0.016, 0]), part(new THREE.TorusGeometry(0.06, 0.008, 4, 10), bone(), [-0.2, -0.015, 0], [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.18 - i * 0.03, 0.012, 0.014), ink(), [0.04, -0.012, -0.045 + i * 0.045]))
  },
  xray(g) {
    g.rotation.y = 0.3
    g.add(part(box(0.36, 0.012, 0.44), paint(0x12303a, 0.6), [0, -0.02, 0]))
    const bones = () => paint(0xbfe6f5, 0.8)
    g.add(part(box(0.025, 0.012, 0.3), bones(), [0, -0.012, 0.02]), part(ball(0.05), bones(), [0, -0.03, -0.15]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.2 - Math.abs(i - 1) * 0.03, 0.012, 0.016), bones(), [0, -0.012, -0.06 + i * 0.045]))
    g.add(part(box(0.05, 0.014, 0.05), paint(0xeab13c, 0.8), [0.03, -0.01, 0.13], [0, 0.6, 0])) // what is a rubber duck doing in there?
  },
}
