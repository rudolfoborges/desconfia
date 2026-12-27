import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { stroke } from './paper'
import { blob, bone, carriedByTwo, dark, easel, gold, ink, iron, lettering, locket, onBarrel, pale, registry, rubberStamp, runaway, wood } from './props'
import type { PlotLook, Prop } from './scenarios'

// O terceiro enredo da mansão, O testamento da condessa: o que ele põe na casa e as seis pistas.

/** O poodle da condessa, tosado por alguém que a odiava. */
const poodle = runaway((body) => {
  const fur = 0xf3d9e4
  const skin = 0xe3a9bd
  blob(body, fur, 0, 0.42, 0.02, 0.19, 0.17, 0.2)
  blob(body, skin, 0, 0.38, 0.24, 0.12, 0.12, 0.17)
  const legs = [[-0.1, -0.1], [0.1, -0.1], [0.09, 0.3], [-0.09, 0.3]].map(([x, z]) => {
    const leg = moving(body, x, 0.32, z)
    leg.add(part(tube(0.025, 0.025, 0.28, 5), paint(skin, 0.15), [0, -0.14, 0]))
    blob(leg, fur, 0, -0.24, 0, 0.065, 0.07, 0.065)
    return leg
  })
  const head = moving(body, 0, 0.66, -0.16)
  blob(head, skin, 0, 0, 0, 0.1)
  blob(head, skin, 0, -0.03, -0.13, 0.045, 0.04, 0.09)
  head.add(part(ball(0.025), ink(), [0, -0.01, -0.22]))
  blob(head, fur, 0, 0.15, 0.02, 0.14, 0.12, 0.13)
  for (const s of [-1, 1]) {
    blob(head, fur, s * 0.13, -0.04, 0.02, 0.055, 0.11, 0.07)
    head.add(part(ball(0.028), bone(), [s * 0.045, 0.035, -0.085]), part(ball(0.013), ink(), [s * 0.045, 0.035, -0.11]))
  }
  head.add(part(box(0.1, 0.05, 0.03), paint(color.wine, 0.35), [0, 0.27, -0.06], [0, 0, 0.3]), part(tube(0.095, 0.095, 0.03, 9), paint(0x58b7a4, 0.3), [0, -0.12, 0.03]))
  const tail = moving(body, 0, 0.45, 0.4)
  tail.add(part(tube(0.015, 0.02, 0.18, 5), paint(skin, 0.15), [0, 0.09, 0]))
  blob(tail, fur, 0, 0.21, 0, 0.07)
  return { legs, head, tail, waddle: 0.07 }
})

/** O caixão, com a condessa dentro e uma mão que não coube. */
const coffin = carriedByTwo((body, lid) => {
  const shape = (scale: number) => {
    const s = new THREE.Shape()
    for (const [x, z] of [[-0.2, -0.95], [0.2, -0.95], [0.36, -0.45], [0.22, 0.95], [-0.22, 0.95], [-0.36, -0.45]]) s.lineTo(x * scale, z * scale)
    return s
  }
  const slab = (scale: number, h: number, c: number, y: number) => part(new THREE.ExtrudeGeometry(shape(scale), { depth: h, bevelEnabled: false }), paint(c), [0, y, 0], [-Math.PI / 2, 0, 0])
  body.add(slab(1, 0.34, 0x4a2430, 0))
  for (const s of [-1, 1]) for (const z of [-0.35, 0.4]) body.add(part(new THREE.TorusGeometry(0.07, 0.016, 5, 8), gold(), [s * 0.34, 0.2, z], [0, Math.PI / 2, 0]))
  lid.add(slab(1.05, 0.07, 0x6e3344, 0.35), slab(0.72, 0.03, 0x8a4a5c, 0.42))
  lid.add(part(box(0.06, 0.03, 0.5), gold(), [0, 0.46, 0.35]), part(box(0.24, 0.03, 0.06), gold(), [0, 0.46, 0.24]))
  const plate = lettering('Condessa', 0.34, 0.11, { back: '#eab13c' })
  plate.position.set(0, 0.462, -0.12)
  plate.rotation.set(-Math.PI / 2, 0, 0)
  lid.add(plate)
  // A mão dela ficou para fora, e ainda segura uma xícara de chá.
  blob(body, 0xd9d3c4, -0.33, 0.35, -0.2, 0.06, 0.03, 0.05)
  body.add(part(tube(0.045, 0.03, 0.06, 8), paint(0x8fa3e8, 0.3), [-0.4, 0.36, -0.2]), part(new THREE.TorusGeometry(0.022, 0.007, 4, 7), paint(0x8fa3e8, 0.3), [-0.4, 0.36, -0.145], [0, Math.PI / 2, 0]))
})

/** Dois cavaletes baixos à espera do caixão, com velas e uma faixa. */
function bier(g: THREE.Group): Prop {
  for (const s of [-1, 1]) {
    g.add(part(box(0.1, 0.06, 0.8), pale(), [s * 0.55, 0.46, 0]))
    for (const z of [-0.3, 0.3]) g.add(part(box(0.07, 0.46, 0.07), wood(), [s * 0.55, 0.23, z], [z * 0.4, 0, 0]))
    g.add(part(tube(0.05, 0.08, 0.05, 8), gold(), [s * 1.02, 0.025, 0.3]), part(tube(0.035, 0.035, 0.6, 7), bone(), [s * 1.02, 0.34, 0.3]))
  }
  const sign = lettering('Reservado', 0.5, 0.16, { back: '#8e2740', front: '#f1e6cf' })
  sign.position.set(0, 0.62, 0.02)
  const tag = moving(g)
  tag.add(sign, part(box(0.54, 0.2, 0.015), dark(), [0, 0.62, 0]), part(box(0.03, 0.55, 0.03), wood(), [0, 0.27, -0.01]))
  return { turn: 0, y: 0, gadget: { update: ({ done }) => void (tag.visible = !done.has('caixao')) } }
}

const clues: PlotLook['clues'] = {
  moldura(g) {
    g.rotation.z = 0.07
    g.add(part(box(0.62, 0.74, 0.05), gold()), part(box(0.52, 0.64, 0.06), paint(0xb48a5e, 0.25), [0, 0, 0.002]))
    for (const r of [0.5, -0.5]) g.add(part(box(0.5, 0.05, 0.02), pale(), [0, 0, 0.032], [0, 0, r]))
    for (let i = 0; i < 4; i++) g.add(stroke(0.34 - (i % 2) * 0.09, -0.02, 0.2 - i * 0.05, 0.02, color.night))
    for (const s of [-1, 1]) g.add(part(box(0.32, 0.012, 0.012), bone(), [s * 0.14, 0.42, 0.02], [0, 0, -s * 0.5]))
    g.add(part(ball(0.02), iron(), [0, 0.5, 0.02]))
  },
  espelho(g) {
    const rim = part(tube(0.34, 0.34, 0.05, 14), gold(), [0, 0, 0], [Math.PI / 2, 0, 0])
    rim.scale.set(0.85, 1, 1.15)
    const glass = part(tube(0.29, 0.29, 0.06, 14), paint(0xa9c4d6, 0.35), [0, 0, 0.003], [Math.PI / 2, 0, 0])
    glass.scale.set(0.85, 1, 1.15)
    g.add(rim, glass)
    // Batom, com direito a beijo no fim.
    for (const [w, x, y, t] of [[0.3, -0.02, 0.16, 0.05], [0.34, 0.01, 0.07, -0.03], [0.26, -0.03, -0.02, 0.06]]) g.add(part(box(w, 0.028, 0.012), paint(0xd1304b, 0.6), [x, y, 0.038], [0, 0, t]))
    for (const s of [-1, 1]) g.add(part(ball(0.035), paint(0xd1304b, 0.6), [0.06 + s * 0.025, -0.15, 0.03], [0, 0, s * 0.5]))
  },
  coleira(g) {
    g.add(part(new THREE.TorusGeometry(0.13, 0.024, 5, 12), paint(0x58b7a4, 0.3), [0, 0.03, 0], [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 8; i++) g.add(part(new THREE.ConeGeometry(0.016, 0.045, 4), gold(), [Math.cos(i * 0.785) * 0.16, 0.03, Math.sin(i * 0.785) * 0.16], [0, -i * 0.785, -Math.PI / 2]))
    g.add(part(box(0.12, 0.012, 0.05), gold(), [0, 0.02, 0.22]))
    for (const s of [-1, 1]) for (const z of [0.2, 0.24]) g.add(part(ball(0.024), gold(), [s * 0.06, 0.02, z]))
    g.add(part(box(0.09, 0.006, 0.008), ink(), [0, 0.03, 0.215]), part(box(0.07, 0.006, 0.008), ink(), [0, 0.03, 0.23]))
  },
  osso(g) {
    g.rotation.y = 0.6
    g.add(part(tube(0.04, 0.04, 0.4, 7), bone(), [0, 0.05, 0], [0, 0, Math.PI / 2]))
    for (const s of [-1, 1]) for (const z of [-0.04, 0.04]) g.add(part(ball(0.06), bone(), [s * 0.21, 0.05, z]))
    g.add(part(tube(0.055, 0.055, 0.17, 8), paint(0xffe9b0, 0.4), [0.02, 0.05, 0], [0, 0, Math.PI / 2]), part(box(0.16, 0.15, 0.008), paint(0xffe9b0, 0.4), [0.02, 0.11, 0.07], [0.7, 0, 0.1]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.11, 0.012, 0.01), ink(), [0.02, 0.145 - i * 0.03, 0.053 + i * 0.024], [0.7, 0, 0.1]))
  },
  alca(g) {
    g.add(part(box(0.5, 0.3, 0.02), paint(0xe8c98f, 0.35), [0.04, -0.06, 0], [0, 0, -0.1]), part(new THREE.ConeGeometry(0.21, 0.14, 4), paint(0xe8c98f, 0.35), [-0.28, -0.03, 0], [0, 0, 1.47]))
    g.add(part(new THREE.TorusGeometry(0.028, 0.01, 4, 8), gold(), [-0.27, -0.03, 0.015]), part(box(0.012, 0.28, 0.012), bone(), [-0.27, 0.12, 0.02], [0, 0, 0.1]))
    for (let i = 0; i < 4; i++) g.add(stroke(0.34 - (i % 2) * 0.08, 0.04, 0.03 - i * 0.055, -0.1, color.night))
    g.add(part(new THREE.TorusGeometry(0.1, 0.022, 5, 9, Math.PI), gold(), [-0.24, 0.26, 0.02]), part(box(0.28, 0.05, 0.03), gold(), [-0.24, 0.26, 0.01]))
  },
  'coroa-flores'(g) {
    g.add(part(new THREE.TorusGeometry(0.28, 0.08, 6, 14), paint(0x2c5a49, 0.2), [0, 0.05, 0]))
    for (let i = 0; i < 13; i++) {
      const a = i * 0.483
      g.add(part(ball(0.055 + (i % 3) * 0.012), paint([0xf1e6cf, 0xe0533d, 0xc77dbb, 0xeab13c][i % 4], 0.35), [Math.cos(a) * 0.28, 0.05 + Math.sin(a) * 0.28, 0.08]))
    }
    g.add(part(box(0.66, 0.12, 0.02), paint(0xb23350, 0.35), [0, -0.02, 0.12], [0, 0, 0.2]))
    for (const s of [-1, 1]) g.add(part(box(0.1, 0.34, 0.015), paint(0xb23350, 0.35), [s * 0.12, -0.38, 0.06], [0, 0, s * 0.2]))
    g.add(stroke(0.44, 0, 0, 0.2, color.bone))
    g.children.at(-1)!.position.z = 0.135
  },
}

/** Os avisos que o jogo sorteia caem em cima de móveis; este fica sempre na parede do hall. */
export const will: PlotLook = {
  start: 'comeco-testamento',
  letter: { from: 'do verso do testamento', after: 'registrarem o testamento' },
  carry: { load: 'o caixão' },
  pet: 'latido',
  props: { medalhao: locket(), cavalete: easel, bicho: poodle, caixao: coffin, velorio: bier, carimbo: (g, o) => (o.id === 'carimbo-rato' ? onBarrel(rubberStamp) : rubberStamp)(g, o), tabeliao: registry('Cartório\nSenha 4.812') },
  panels: {
    medalhao: { title: 'O medalhão da condessa', text: 'Só daqui se vê o herdeiro. Descreva cada parte do rosto para quem está no cavalete, na biblioteca.', leave: 'Fechar o medalhão' },
    cavalete: { title: 'O retrato do herdeiro', text: 'Monte o rosto que a outra pessoa descrever. Se errar, a família vaia e diz quantas partes estão certas.', leave: 'Largar o pincel' },
  },
  clues,
}
