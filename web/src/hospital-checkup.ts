import * as THREE from 'three'
import { gadgets, moving } from './gadgets'
import { clues } from './hospital-clues'
import { candle } from './mansion-seance'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, carriedByTwo, dark, ink, lettering } from './props'
import type { PlotLook, Prop } from './scenarios'
import type { Thing } from './types'

// A provisional plot, to try the hospital in blocks. It never goes to the live game: the real plots take its place.

/** The board of the reception: one light per bed. */
function callBoard(g: THREE.Group): Prop {
  g.add(part(box(1.2, 0.8, 0.05), dark()), part(box(1.08, 0.68, 0.055), paint(0x1f3d37, 0.12)))
  const [off, on] = [paint(0x4a5a50), paint(0xff5a3c, 1)]
  const lights = Array.from({ length: 8 }, (_, i) => {
    const l = moving(g, -0.39 + (i % 4) * 0.26, 0.16 - Math.floor(i / 4) * 0.32, 0.04)
    const bulb = part(ball(0.06, 1), off)
    l.add(bulb, part(box(0.14, 0.03, 0.012), bone(), [0, -0.11, 0]))
    return bulb
  })
  const sign = lettering('Chamando desde 1994', 0.94, 0.12, { back: '#1f3d37', front: '#eab13c' })
  sign.position.set(0, 0.47, 0.02)
  g.add(part(box(0.98, 0.16, 0.03), dark(), [0, 0.47, 0]), sign)
  return { gadget: { update: ({ time, done }) => lights.forEach((b, i) => (b.material = !done.has('despertar') && Math.sin(time * 0.9 + i * 2.3) > 0.7 && Math.sin(time * 12) > 0 ? on : off)) } }
}

/** Asleep since 1994. The beard kept working. The object is at the foot of the bed, and the body goes to -z. */
function patient(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.split('-')[1])
  const skin = [0xe9b98f, 0xc98f63, 0x8a5a3c, 0xf2cdb0][(n * 3) % 4]
  const hair = [0x8b8fa3, 0x7a4a28, 0xe9e4ee, 0x3a2024][n % 4]
  blob(g, [0x7fa597, 0x6d9385, 0x8fb0b4][n % 3], 0, 0.76, -0.98, 0.36, 0.17, 0.72, 0)
  // One leg in plaster, pointing to the ceiling.
  if (n % 2) g.add(part(tube(0.09, 0.08, 0.6, 8), bone(), [0.14, 0.98, -0.5], [0.95, 0, 0]), part(ball(0.05), paint(skin), [0.14, 1.18, -0.24]))
  else for (const s of [-1, 1]) g.add(part(ball(0.07), paint(skin), [s * 0.1, 0.86, -0.28]))
  const head = moving(g, 0, 0.9, -1.74)
  blob(head, skin, 0, 0, 0, 0.14, 0.13, 0.15)
  head.add(part(tube(0.145, 0.15, 0.07, 10), bone(), [0, 0.03, -0.06], [Math.PI / 2 - 0.2, 0, 0]), part(ball(0.03), paint(0xd98a72, 0.2), [0, 0.13, 0.02]))
  const beard = part(new THREE.ConeGeometry(0.11, 0.75, 7), paint(hair), [0, 0.06, 0.46], [Math.PI / 2 - 0.08, 0, 0])
  head.add(beard)
  const [shut, open] = [moving(head), moving(head)]
  for (const s of [-1, 1]) {
    shut.add(part(box(0.05, 0.012, 0.012), ink(), [s * 0.055, 0.12, -0.02]))
    open.add(part(ball(0.035), bone(), [s * 0.055, 0.115, -0.02]), part(ball(0.015), ink(), [s * 0.055, 0.147, -0.02]))
  }
  const bubble = moving(head, 0.02, 0.18, 0.05)
  bubble.add(part(ball(0.06), paint(0xbfe6f5, 0.6)))
  let up = 0
  return {
    turn: o.x < 5 ? Math.PI / 2 : 0,
    y: 0,
    gadget: {
      startle: () => (up = 3),
      update({ dt, time }) {
        up = Math.max(0, up - dt)
        const sit = Math.min(1, up * 2)
        head.position.y = 0.9 + sit * 0.28 + Math.sin(time * 1.4 + n) * 0.012
        head.rotation.x = sit * 0.9
        open.visible = up > 0
        shut.visible = bubble.visible = !open.visible
        bubble.scale.setScalar(0.35 + Math.max(0, Math.sin(time * 1.4 + n)) * 0.9)
      },
    },
  }
}

/** It came in 1994 and nobody signed for it. A foot shows. */
const parcel = carriedByTwo((body, lid) => {
  const [paper, string] = [paint(0xb08a5a), paint(0xe9e4d0)]
  body.add(part(box(0.7, 0.44, 1.7), paper, [0, 0.23, 0]))
  for (const z of [-0.5, 0.45]) body.add(part(box(0.72, 0.46, 0.035), string, [0, 0.235, z]))
  body.add(part(tube(0.03, 0.03, 0.2, 6), bone(), [0.12, 0.28, 0.93], [Math.PI / 2, 0, 0]), part(box(0.09, 0.17, 0.05), bone(), [0.12, 0.33, 1.04]))
  for (const s of [-1, 1]) {
    const label = lettering('Frágil.\nEle também.', 0.8, 0.26, { back: '#f1e6cf', front: '#a8323f' })
    label.position.set(s * 0.355, 0.25, 0)
    label.rotation.y = (s * Math.PI) / 2
    body.add(label)
  }
  lid.add(part(box(0.74, 0.05, 1.74), paint(0x9a7549), [0, 0.47, 0]), part(box(0.035, 0.055, 1.76), string, [0, 0.472, 0]), part(new THREE.TorusGeometry(0.08, 0.016, 4, 10), string, [0.07, 0.53, 0], [0.3, 0.6, 0]), part(new THREE.TorusGeometry(0.08, 0.016, 4, 10), string, [-0.07, 0.53, 0], [0.3, -0.6, 0]))
})

/** Where the parcel has to get to. */
function landing(g: THREE.Group): Prop {
  g.add(part(box(0.9, 0.015, 1.9), paint(0xa8323f, 0.1), [0, 0.012, 0]), part(box(0.78, 0.017, 1.78), paint(0xf1e6cf, 0.1), [0, 0.013, 0]))
  const tag = moving(g)
  const sign = lettering('Deixe aqui.\nNão é o almoço.', 0.66, 0.28, { back: '#1f3d37', front: '#ffffff' })
  sign.position.set(0, 0.04, 0)
  sign.rotation.x = -Math.PI / 2
  tag.add(sign)
  return { turn: 0, y: 0, gadget: { update: ({ done }) => void (tag.visible = !done.has('caixao')) } }
}

export const checkup: PlotLook = {
  start: 'comeco-hospital',
  letter: { from: 'do fundo da panela', after: 'o gerador voltar' },
  carry: { load: 'a encomenda' },
  sleeper: 'O paciente da cama',
  verbs: { hospede: 'Acordar o paciente', 'quadro-chaves': 'Olhar o painel de chamada' },
  props: { vela: candle, 'quadro-chaves': callBoard, hospede: patient, caixao: parcel, velorio: landing, disjuntor: (g) => ({ y: 0, gadget: gadgets.disjuntor(1.1, 2.25, 0.12, g) }) },
  panels: { 'quadro-chaves': { title: 'O painel de chamada', text: 'Só daqui se vê qual paciente chamou. Grite o número da cama, e quem estiver mais perto corre para acordar.', leave: 'Sair do painel', call: 'Acordem a cama' } },
  clues,
}
