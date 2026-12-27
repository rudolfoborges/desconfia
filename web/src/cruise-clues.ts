import * as THREE from 'three'
import { ball, box, color, paint, part, tube } from './models'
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
  fan(g) {
    g.rotation.y = 0.6
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3
      g.add(part(box(0.075, 0.012, 0.34), paint(i % 2 ? 0xb23350 : 0xf1c9a0, 0.3), [Math.sin(a) * 0.19, i * 0.002, -Math.cos(a) * 0.19], [0, -a, 0]))
    }
    g.add(part(tube(0.03, 0.03, 0.04, 7), gold(), [0, 0.01, 0]))
  },
  setlist(g) {
    const sheet = note(0.26, 0.36, 6)
    sheet.rotation.set(-Math.PI / 2, 0, 0.3)
    g.add(sheet, part(tube(0.1, 0.1, 0.004, 12), paint(0xc79257, 0.1), [0.05, 0.012, 0.09])) // a coffee was here
  },
  coaster(g) {
    g.add(part(tube(0.13, 0.13, 0.016, 14), paint(0xc79257, 0.3), [0, -0.02, 0]), part(tube(0.1, 0.1, 0.018, 14), bone(), [0, -0.018, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.12 - i * 0.025, 0.012, 0.014), ink(), [0, -0.006, -0.035 + i * 0.035], [0, 0.3, 0]))
  },
  tab(g) {
    g.rotation.y = -0.3
    g.add(part(box(0.2, 0.014, 0.36), paint(0x23365c, 0.2), [0, -0.03, 0]), part(box(0.17, 0.014, 0.31), bone(), [0, -0.024, 0.01]), part(box(0.1, 0.03, 0.04), gold(), [0, -0.016, -0.16]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.12 - (i % 2) * 0.04, 0.012, 0.014), ink(), [-0.01, -0.012, -0.08 + i * 0.05]))
  },
  cable(g) {
    const black = () => paint(0x20141f)
    g.add(part(new THREE.TorusGeometry(0.18, 0.026, 5, 16), black(), [0, 0, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.15, 0.026, 5, 14), black(), [0.02, 0.045, 0.01], [Math.PI / 2, 0, 0]), part(tube(0.026, 0.02, 0.2, 5), paint(0xe0702c, 0.6), [0.24, 0.03, 0.04], [0, 0.4, 1.3]))
    g.add(part(box(0.18, 0.012, 0.1), bone(), [-0.1, 0.085, 0.03], [0, 0.4, 0.1]), part(box(0.1, 0.012, 0.016), ink(), [-0.1, 0.093, 0.03], [0, 0.4, 0.1]))
  },
  confetti(g) {
    g.add(part(tube(0.13, 0.17, 0.3, 8), paint(0xc79257, 0.2), [0, 0.12, 0]), part(tube(0.15, 0.1, 0.06, 8), paint(0xb58446, 0.2), [0, 0.29, 0]), part(box(0.17, 0.11, 0.01), bone(), [0, 0.13, 0.155]), part(box(0.11, 0.016, 0.012), ink(), [0, 0.14, 0.158]))
    for (let i = 0; i < 16; i++) g.add(part(box(0.035, 0.006, 0.035), paint([0xeab13c, 0x4fc4ac, 0xe79ab0, 0x8c9dff][i % 4], 0.7), [Math.cos(i * 2.4) * (0.1 + i * 0.016), i < 5 ? 0.33 : -0.035, Math.sin(i * 2.4) * (0.1 + i * 0.016)], [0, i, 0]))
  },
  'cheese-label'(g) {
    g.rotation.y = 0.3
    g.add(part(new THREE.CylinderGeometry(0.18, 0.18, 0.014, 18, 1, false, 0, 5.4), paint(0xf2c14a, 0.4), [0, -0.02, 0]), part(tube(0.12, 0.12, 0.016, 16), bone(), [0, -0.016, 0]), part(box(0.13, 0.012, 0.03), paint(0xb23350, 0.4), [0, -0.005, -0.02]))
    for (let i = 0; i < 2; i++) g.add(part(box(0.09 - i * 0.03, 0.012, 0.012), ink(), [0, -0.005, 0.03 + i * 0.03]))
  },
  menu(g) {
    g.rotation.y = -0.35
    for (const s of [-1, 1]) g.add(part(box(0.2, 0.012, 0.32), paint(0x8e2740, 0.25), [s * 0.1, -0.02, 0], [0, 0, s * 0.12]), part(box(0.17, 0.012, 0.28), bone(), [s * 0.1, -0.01, 0], [0, 0, s * 0.12]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.1, 0.012, 0.012), ink(), [-0.1, 0, -0.09 + i * 0.055], [0, 0, -0.12]), part(box(0.12, 0.012, 0.016), paint(0xb23350, 0.5), [0.1, 0, -0.09 + i * 0.055], [0, (i % 2) * 0.3 - 0.15, 0.12]))
  },
  'luggage-tag'(g) {
    g.rotation.y = 0.6
    g.add(part(box(0.3, 0.014, 0.17), paint(0x4fc4ac, 0.25), [0, -0.02, 0]), part(tube(0.085, 0.085, 0.014, 3), paint(0x4fc4ac, 0.25), [-0.17, -0.02, 0], [0, -Math.PI / 2, 0]), part(box(0.22, 0.014, 0.12), bone(), [0.02, -0.014, 0]), part(new THREE.TorusGeometry(0.07, 0.009, 4, 10), ink(), [-0.26, -0.015, 0], [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 2; i++) g.add(part(box(0.16 - i * 0.05, 0.012, 0.014), ink(), [0.02, -0.004, -0.02 + i * 0.04]))
  },
  'cargo-list'(g) {
    g.rotation.y = -0.5
    g.add(part(box(0.28, 0.02, 0.38), paint(0x7d4a35, 0.15), [0, -0.02, 0]), part(box(0.24, 0.014, 0.32), bone(), [0, -0.008, 0.015]), part(box(0.12, 0.03, 0.04), gold(), [0, 0, -0.17]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.15, 0.012, 0.012), i === 2 ? paint(0xe0533d, 0.6) : ink(), [0.02, 0.002, -0.08 + i * 0.055]), part(box(0.024, 0.012, 0.024), ink(), [-0.085, 0.002, -0.08 + i * 0.055]))
  },
  'rat-map'(g) {
    g.rotation.y = 0.4
    g.add(part(box(0.22, 0.012, 0.18), paint(0xe8d3a0, 0.35), [0, -0.02, 0]), part(box(0.09, 0.012, 0.012), paint(0xb23350, 0.5), [-0.03, -0.01, 0.02], [0, 0.6, 0]), part(box(0.07, 0.012, 0.012), paint(0xb23350, 0.5), [0.03, -0.01, -0.02], [0, -0.5, 0]))
    for (const r of [0.78, -0.78]) g.add(part(box(0.05, 0.013, 0.012), ink(), [0.07, -0.008, -0.05], [0, r, 0]))
    // Its author is still around.
    g.add(part(ball(0.05), paint(0x8b8fa3, 0.2), [-0.17, 0.005, 0.02]), part(ball(0.034), paint(0x8b8fa3, 0.2), [-0.17, 0.02, 0.08]), part(box(0.012, 0.03, 0.02), paint(0xb23350, 0.5), [-0.17, -0.01, 0.105]), part(tube(0.006, 0.004, 0.16, 4), paint(0xe79ab0, 0.3), [-0.17, -0.02, -0.1], [Math.PI / 2, 0, 0]))
    for (const s of [-1, 1]) g.add(part(ball(0.018), paint(0xe79ab0, 0.3), [-0.17 + s * 0.028, 0.05, 0.075]))
  },
  postcard(g) {
    g.rotation.y = 0.35
    g.add(part(box(0.36, 0.012, 0.24), bone(), [0, -0.02, 0]), part(box(0.32, 0.013, 0.11), paint(0x5fb8c9, 0.4), [0, -0.018, -0.045]), part(box(0.32, 0.013, 0.09), paint(0xe3c683, 0.4), [0, -0.018, 0.055]), part(tube(0.035, 0.035, 0.014, 10), paint(0xeab13c, 0.8), [0.1, -0.016, -0.06]))
    g.add(part(box(0.014, 0.014, 0.09), paint(0x7d4a35), [-0.08, -0.012, 0.01], [0, 0.2, 0]))
    for (const r of [-0.9, -0.2, 0.5, 1.2]) g.add(part(box(0.08, 0.013, 0.016), paint(0x3f7f45, 0.4), [-0.09 + Math.sin(r) * 0.03, -0.01, -0.045], [0, r, 0]))
  },
  coconut(g) {
    g.rotation.y = -0.4
    g.add(part(ball(0.17, 2), paint(0x7a4a28, 0.15), [0, 0.12, 0]), part(tube(0.05, 0.08, 0.05, 6), paint(0x9a6a3c, 0.15), [0, 0.28, 0]))
    for (const s of [-1, 1]) g.add(part(ball(0.022), ink(), [s * 0.05, 0.2, 0.135]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.15 - i * 0.03, 0.014, 0.01), bone(), [0, 0.13 - i * 0.04, 0.168 - i * 0.012], [0, 0, 0.1 - i * 0.12]))
  },
  bottle(g) {
    g.rotation.y = 0.7
    const glass = new THREE.MeshLambertMaterial({ color: 0x5fb8a0, emissive: 0x2f7d6d, emissiveIntensity: 0.5, transparent: true, opacity: 0.55 })
    g.add(part(tube(0.09, 0.09, 0.3, 10), glass, [0, 0.06, 0], [0, 0, Math.PI / 2]), part(tube(0.035, 0.08, 0.1, 9), glass, [0.2, 0.06, 0], [0, 0, -Math.PI / 2]), part(tube(0.032, 0.032, 0.08, 8), glass, [0.28, 0.06, 0], [0, 0, Math.PI / 2]), part(tube(0.036, 0.036, 0.05, 7), paint(0xc79257, 0.2), [0.33, 0.06, 0], [0, 0, Math.PI / 2]))
    g.add(part(tube(0.035, 0.035, 0.24, 7), bone(), [-0.01, 0.05, 0], [0, 0, Math.PI / 2]), part(tube(0.037, 0.037, 0.02, 7), paint(0xb23350, 0.5), [-0.01, 0.05, 0], [0, 0, Math.PI / 2]))
  },
  flag(g) {
    g.rotation.y = -0.3
    g.add(part(box(0.46, 0.016, 0.32), ink(), [0, -0.02, 0]), part(box(0.1, 0.02, 0.32), ink(), [0.24, -0.01, 0.01], [0, 0, 0.25]), part(tube(0.018, 0.018, 0.5, 6), paint(0x8a5a34), [-0.24, 0, 0.02], [Math.PI / 2, 0, 0]))
    g.add(part(ball(0.06), bone(), [0, -0.005, -0.03]), part(box(0.06, 0.02, 0.04), bone(), [0, 0, 0.03]))
    for (const s of [-1, 1]) g.add(part(ball(0.017), paint(0xb23350, 0.5), [s * 0.024, 0.045, -0.035]), part(box(0.24, 0.014, 0.024), bone(), [0, -0.006, 0.09], [0, s * 0.5, 0]))
  },
  'old-compass'(g) {
    g.rotation.y = 0.5
    g.add(part(tube(0.14, 0.14, 0.04, 14), gold(), [0, 0, 0]), part(tube(0.115, 0.115, 0.044, 14), bone(), [0, 0.001, 0]), part(tube(0.14, 0.14, 0.025, 14), gold(), [0, 0.12, -0.17], [1.1, 0, 0]), part(new THREE.TorusGeometry(0.035, 0.01, 4, 9), gold(), [0, 0.01, 0.17], [Math.PI / 2, 0, 0]))
    // The needle bent and points to the ceiling.
    g.add(part(new THREE.ConeGeometry(0.014, 0.12, 4), paint(0xe0533d, 0.6), [0.02, 0.07, 0], [0, 0, -0.4]), part(box(0.012, 0.01, 0.17), ink(), [0.03, 0.025, 0.02], [0, 0.7, 0]), part(box(0.012, 0.01, 0.08), ink(), [-0.03, 0.025, 0.03], [0, -0.5, 0]))
  },
  feather(g) {
    g.rotation.y = -0.6
    const quill = part(tube(0.007, 0.011, 0.5, 5), bone(), [0, 0.01, 0], [Math.PI / 2, 0, 0])
    g.add(quill)
    for (let i = 0; i < 9; i++) {
      const [z, w] = [-0.22 + i * 0.042, 0.05 + Math.sin(((i + 1) / 10) * Math.PI) * 0.06]
      for (const s of [-1, 1]) g.add(part(box(w, 0.008, 0.045), paint([0xe0533d, 0xe0533d, 0xeab13c, 0xeab13c, 0x3f7fb0][Math.floor(i / 2)] ?? 0x3f7fb0, 0.5), [s * w * 0.45, 0.012, z], [0, s * 0.5, s * 0.15]))
    }
    g.add(part(box(0.14, 0.01, 0.09), bone(), [0.12, 0, 0.2], [0, 0.3, 0]), part(box(0.09, 0.012, 0.012), ink(), [0.12, 0.004, 0.2], [0, 0.3, 0]))
  },
}
