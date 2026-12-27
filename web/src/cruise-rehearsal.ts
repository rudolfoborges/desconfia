import * as THREE from 'three'
import { gadgets, moving } from './gadgets'
import { candle } from './mansion-seance'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, carriedByTwo, dark, gold, ink, lettering, note, pale, wood } from './props'
import type { PlotLook, Prop } from './scenarios'
import type { Thing } from './types'

// A provisional plot, to try the ship in blocks. It goes away when the four plots of the PRD arrive.

/** The board of the crew: one bell per cabin. */
function crewBoard(g: THREE.Group): Prop {
  g.add(part(box(1.2, 0.8, 0.05), dark()), part(box(1.08, 0.68, 0.055), paint(0x23365c, 0.15)))
  const bells = Array.from({ length: 8 }, (_, i) => {
    const b = moving(g, -0.39 + (i % 4) * 0.26, 0.2 - Math.floor(i / 4) * 0.34, 0.04)
    b.add(part(new THREE.ConeGeometry(0.06, 0.1, 7), gold(), [0, -0.03, 0.02]), part(ball(0.018), ink(), [0, -0.09, 0.02]))
    return b
  })
  const sign = lettering('Tripulação (acordada?)', 0.94, 0.12, { back: '#23365c', front: '#eab13c' })
  sign.position.set(0, 0.45, 0.02)
  g.add(part(box(0.98, 0.16, 0.03), dark(), [0, 0.45, 0]), sign)
  return {
    turn: Math.PI / 2,
    gadget: { update: ({ time, done }) => bells.forEach((b, i) => (b.rotation.z = done.has('despertar') ? 0 : Math.sin(time * 14 + i * 2) * 0.24 * Math.max(0, Math.sin(time * 0.8 + i * 1.9) - 0.6))) },
  }
}

/** A sailor asleep on the lower bunk, boots on. The object is at the edge of the bed. */
function sailor(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.split('-')[1])
  const skin = [0xe9b98f, 0xc98f63, 0x8a5a3c, 0xf2cdb0][(n * 3) % 4]
  blob(g, [0x3f6ea0, 0x7a3a5c, 0x3f6f5a, 0x8a6a2c][n % 4], 0.1, 0.62, -0.5, 0.62, 0.16, 0.32, 0.08)
  for (const s of [-1, 1]) g.add(part(box(0.24, 0.14, 0.12), ink(), [0.82, 0.66, -0.5 + s * 0.1]))
  const head = moving(g, -0.66, 0.72, -0.5)
  blob(head, skin, 0, 0, 0, 0.14, 0.13, 0.13)
  head.add(part(tube(0.13, 0.13, 0.05, 10), bone(), [-0.08, 0.07, 0], [0, 0, 0.9]), part(ball(0.03), paint(0xd98a72, 0.2), [0.04, 0.13, 0]))
  const [shut, open] = [moving(head), moving(head)]
  for (const s of [-1, 1]) {
    shut.add(part(box(0.012, 0.012, 0.05), ink(), [-0.01, 0.125, s * 0.055]))
    open.add(part(ball(0.035), bone(), [-0.01, 0.12, s * 0.055]), part(ball(0.015), ink(), [-0.01, 0.152, s * 0.055]))
  }
  const bubble = moving(head, 0.08, 0.17, 0)
  bubble.add(part(ball(0.06), paint(0xbfe6f5, 0.6)))
  let up = 0
  return {
    turn: o.z > 6 ? Math.PI : 0,
    y: 0,
    gadget: {
      startle: () => (up = 3),
      update({ dt, time }) {
        up = Math.max(0, up - dt)
        const sit = Math.min(1, up * 2)
        head.position.y = 0.72 + sit * 0.3 + Math.sin(time * 1.6 + n) * 0.012
        open.visible = up > 0
        shut.visible = bubble.visible = !open.visible
        bubble.scale.setScalar(0.35 + Math.max(0, Math.sin(time * 1.6 + n)) * 0.9)
      },
    },
  }
}

/** Nobody knows what is inside. It looks through the slit. */
const cargo = carriedByTwo((body, lid) => {
  body.add(part(box(0.72, 0.46, 1.7), paint(0x9a7046), [0, 0.24, 0]))
  for (const z of [-0.7, 0, 0.7]) body.add(part(box(0.78, 0.5, 0.1), wood(), [0, 0.25, z]))
  body.add(part(box(0.4, 0.09, 0.02), ink(), [0, 0.32, -0.86]))
  for (const s of [-1, 1]) body.add(part(ball(0.035), bone(), [s * 0.08, 0.32, -0.865]), part(ball(0.015), ink(), [s * 0.08, 0.32, -0.9]))
  for (const s of [-1, 1]) {
    const label = lettering('Este lado para cima.\nOu não.', 0.9, 0.24, { back: '#f1e6cf', front: '#b23350' })
    label.position.set(s * 0.395, 0.27, 0.35)
    label.rotation.y = (s * Math.PI) / 2
    body.add(label)
  }
  lid.add(part(box(0.76, 0.06, 1.74), pale(), [0, 0.5, 0]), part(tube(0.05, 0.08, 0.3, 6), paint(0x4f8f5a, 0.2), [0.2, 0.55, 0.6], [0.3, 0, -0.9]))
})

/** Where the cargo has to get to: a mat on the floor of the kitchen. */
function landing(g: THREE.Group): Prop {
  g.add(part(box(0.9, 0.015, 1.9), paint(0xb23350, 0.1), [0, 0.012, 0]), part(box(0.78, 0.017, 1.78), paint(0xf1e6cf, 0.1), [0, 0.013, 0]))
  const tag = moving(g)
  const sign = lettering('Deixe aqui.\nCorra depois.', 0.62, 0.26, { back: '#23365c', front: '#ffffff' })
  sign.position.set(0, 0.04, 0)
  sign.rotation.x = -Math.PI / 2
  tag.add(sign)
  return { turn: 0, y: 0, gadget: { update: ({ done }) => void (tag.visible = !done.has('caixao')) } }
}

function switchboard(g: THREE.Group): Prop {
  return { y: 0, gadget: gadgets.disjuntor(1.1, 2.25, 0.12, g) }
}

const clues: PlotLook['clues'] = {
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

export const rehearsal: PlotLook = {
  start: 'comeco-cruise',
  letter: { from: 'do fundo da panela', after: 'o farol acender' },
  carry: { load: 'a carga' },
  verbs: { hospede: 'Bater na cabine', 'quadro-chaves': 'Olhar o quadro da tripulação' },
  props: { vela: candle, 'quadro-chaves': crewBoard, hospede: sailor, caixao: cargo, velorio: landing, disjuntor: switchboard },
  panels: { 'quadro-chaves': { title: 'O quadro da tripulação', text: 'Só daqui se vê quem dormiu no serviço. Conte o número da cabine para quem está lá em cima.', leave: 'Sair do quadro' } },
  clues,
}
