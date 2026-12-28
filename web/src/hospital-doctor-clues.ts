import * as THREE from 'three'
import { ball, box, paint, part, tube } from './models'
import { bone, gold, ink, note, wood } from './props'
import type { PlotLook } from './scenarios'

/** The clues of the crime of the doctor on duty. */
export const doctorClues: PlotLook['clues'] = {
  'appointment-card'(g) {
    g.rotation.y = 0.4
    g.add(part(box(0.32, 0.014, 0.2), paint(0x8fe0c0, 0.35)), part(box(0.32, 0.016, 0.05), paint(0x1f3d37, 0.2), [0, 0.001, -0.075]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.2, 0.006, 0.01), ink(), [-0.03, 0.01, -0.02 + i * 0.035]))
    // The stamp of who did not come
    g.add(part(new THREE.TorusGeometry(0.035, 0.008, 4, 12), paint(0xa8323f, 0.5), [0.1, 0.012, 0.045], [Math.PI / 2, 0, 0]))
  },
  prescription(g) {
    const sheet = note(0.24, 0.34, 0)
    sheet.rotation.set(-Math.PI / 2, 0, 0.3)
    g.add(sheet)
    // The handwriting of a doctor: hills, and nothing else
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) g.add(part(box(0.034, 0.008, 0.008), ink(), [-0.07 + i * 0.027 + k * 0.012, 0.014, -0.09 + k * 0.05], [0, i % 2 ? 0.9 : -0.9, 0]))
  },
  'rubber-stamp'(g) {
    g.rotation.set(0, 0.3, 0)
    g.add(part(box(0.2, 0.05, 0.12), wood(), [0, 0.025, 0]), part(box(0.19, 0.02, 0.11), paint(0xa8323f, 0.35), [0, -0.005, 0]), part(tube(0.025, 0.035, 0.1, 8), wood(), [0, 0.1, 0]), part(ball(0.05, 1), wood(), [0, 0.18, 0]))
    g.add(part(box(0.22, 0.006, 0.13), bone(), [0.24, -0.015, 0.03], [0, -0.2, 0]), part(box(0.15, 0.008, 0.07), paint(0xa8323f, 0.5), [0.24, -0.013, 0.03], [0, -0.2, 0]))
  },
  magazine(g) {
    g.rotation.y = -0.3
    g.add(part(box(0.26, 0.022, 0.35), bone()), part(box(0.262, 0.008, 0.352), paint(0xff6fa8, 0.35), [0, 0.013, 0]), part(box(0.2, 0.004, 0.05), gold(), [0, 0.019, -0.13]))
    // On the cover, a cake that somebody has already eaten a slice of
    g.add(part(tube(0.07, 0.07, 0.01, 14, ), paint(0xe58a3c, 0.4), [0, 0.02, 0.04]), part(box(0.07, 0.012, 0.03), paint(0xff6fa8, 0.35), [0.04, 0.021, 0.05], [0, 0.5, 0]))
  },
  slipper(g) {
    g.rotation.y = 0.9
    const fluff = () => paint(0xd98fa8, 0.3)
    g.add(part(box(0.15, 0.04, 0.36), paint(0x7d4a35), [0, -0.02, 0]), part(tube(0.09, 0.1, 0.2, 9), fluff(), [0, 0.03, -0.08], [Math.PI / 2, 0, 0]), part(ball(0.055, 1), paint(0xffffff, 0.4), [0, 0.12, -0.12]))
    for (const s of [-1, 1]) g.add(part(ball(0.018, 1), ink(), [s * 0.04, 0.09, -0.18]))
  },
  'sleep-diary'(g) {
    g.rotation.y = -0.5
    for (const s of [-1, 1]) g.add(part(box(0.2, 0.02, 0.28), paint(0x2f3f73, 0.2), [s * 0.1, -0.02, 0], [0, 0, s * 0.1]), part(box(0.18, 0.02, 0.26), bone(), [s * 0.095, 0, 0], [0, 0, s * 0.1]))
    for (let i = 0; i < 5; i++) g.add(part(box(0.12, 0.006, 0.008), ink(), [-0.095, 0.022, -0.08 + i * 0.04], [0, 0, -0.1]))
    // On the other page, only a line that goes down until the pen falls
    g.add(part(box(0.15, 0.006, 0.008), ink(), [0.095, 0.022, 0.02], [0, -0.7, 0.1]), part(tube(0.008, 0.008, 0.2, 5), gold(), [0.16, 0.035, 0.1], [Math.PI / 2, 0, 0.6]))
  },
}
