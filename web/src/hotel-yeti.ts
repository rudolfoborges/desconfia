import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, carriedByTwo, dark, gold, ink, iron, lettering, note, pale, runaway, wood } from './props'
import type { PlotLook, Prop } from './scenarios'
import type { Thing } from './types'

// O segundo enredo do hotel, O abominável homem das neves: o que ele põe na casa e as seis pistas.


/** O pinguim, de gravata e com a chave no bico. */
const penguin = runaway((body) => {
  blob(body, 0x23202f, 0, 0.36, 0.02, 0.2, 0.29, 0.18)
  blob(body, 0xf4f1fa, 0, 0.33, -0.06, 0.15, 0.23, 0.13, 0.25)
  const legs = [-0.09, 0.09].map((x) => {
    const leg = moving(body, x, 0.08, 0)
    leg.add(part(box(0.11, 0.035, 0.17), paint(0xe0702c, 0.25), [0, -0.05, -0.05]))
    return leg
  })
  for (const s of [-1, 1]) body.add(part(box(0.05, 0.28, 0.13), paint(0x23202f), [s * 0.22, 0.4, 0.02], [0, 0, s * 0.35]))
  for (const s of [-1, 1]) body.add(part(new THREE.ConeGeometry(0.045, 0.09, 4), paint(0xb23350, 0.35), [s * 0.05, 0.55, -0.17], [0, 0, s * Math.PI / 2]))
  const head = moving(body, 0, 0.7, 0)
  blob(head, 0x23202f, 0, 0, 0, 0.14, 0.13, 0.14)
  for (const s of [-1, 1]) {
    blob(head, 0xf4f1fa, s * 0.055, 0.02, -0.1, 0.055, 0.06, 0.04, 0.25)
    head.add(part(ball(0.02), ink(), [s * 0.05, 0.025, -0.14]))
  }
  head.add(part(new THREE.ConeGeometry(0.045, 0.14, 5), paint(0xe99a2c, 0.3), [0, -0.03, -0.19], [-Math.PI / 2, 0, 0]))
  head.add(part(new THREE.TorusGeometry(0.035, 0.01, 4, 8), gold(), [0.07, -0.05, -0.22]), part(box(0.012, 0.1, 0.012), gold(), [0.07, -0.13, -0.22]))
  // Um gorrinho, porque até ele achou frio.
  head.add(part(new THREE.ConeGeometry(0.1, 0.15, 7), paint(0x3f7fb0, 0.2), [0, 0.17, 0.02], [0.2, 0, 0]), part(ball(0.035), bone(), [0, 0.25, 0.04]))
  return { legs, head, waddle: 0.24 }
})

/** O hóspede que congelou com as malas na mão, dentro do bloco de gelo. */
const popsicle = carriedByTwo((body, lid) => {
  const ice = new THREE.MeshLambertMaterial({ color: 0xbfe6f5, emissive: 0x3f8fb4, emissiveIntensity: 0.35, transparent: true, opacity: 0.42, depthWrite: false })
  body.add(new THREE.Mesh(box(0.74, 0.5, 1.9), ice))
  body.children.at(-1)!.position.y = 0.26
  for (const [x, y, z, r] of [[0.33, 0.48, -0.8, 0.12], [-0.34, 0.46, 0.7, 0.14], [0.3, 0.1, 0.85, 0.13], [-0.32, 0.08, -0.85, 0.12]]) blob(body, 0xe4f5fc, x, y, z, r, r * 0.8, r, 0.4)
  blob(body, 0xb23350, 0, 0.24, 0.08, 0.19, 0.16, 0.36)
  for (const s of [-1, 1]) {
    body.add(part(tube(0.05, 0.05, 0.62, 6), paint(0x3f5a78), [s * 0.1, 0.22, 0.62], [Math.PI / 2, 0, 0]), part(box(0.1, 0.17, 0.08), ink(), [s * 0.1, 0.26, 0.92]))
    body.add(part(tube(0.04, 0.04, 0.42, 6), paint(0xb23350), [s * 0.24, 0.26, -0.3], [Math.PI / 2, 0, s * 0.3]))
  }
  blob(body, 0x9fc4dc, 0, 0.27, -0.5, 0.14, 0.14, 0.15, 0.3) // roxo de frio
  for (const s of [-1, 1]) body.add(part(ball(0.036), bone(), [s * 0.055, 0.38, -0.54]), part(ball(0.015), ink(), [s * 0.055, 0.412, -0.54]))
  body.add(part(box(0.09, 0.03, 0.05), ink(), [0, 0.385, -0.43]), part(box(0.08, 0.012, 0.03), bone(), [0, 0.4, -0.435]))
  // O gorro ficou para fora, e o palito, na outra ponta.
  lid.add(part(new THREE.ConeGeometry(0.17, 0.24, 8), paint(0xeab13c, 0.2), [0, 0.6, -0.62], [-0.3, 0, 0]), part(ball(0.055), bone(), [0, 0.72, -0.66]))
  body.add(part(box(0.2, 0.05, 0.42), paint(0xe0bd84, 0.2), [0, 0.24, 1.12]))
})

/** O tapete de degelo na frente da lareira: um círculo de toalhas, à espera. */
function thaw(g: THREE.Group): Prop {
  for (let i = 0; i < 3; i++) g.add(part(box(0.8, 0.02, 0.9), paint([0xf4f1fa, 0xcfe0ee, 0xf1e6cf][i], 0.15), [(i - 1) * 0.68, 0.02 + (i % 2) * 0.006, 0], [0, (i - 1) * 0.12, 0]))
  const tag = moving(g)
  const sign = lettering('Descongele aqui', 0.6, 0.16, { back: '#3f7fb0', front: '#ffffff' })
  sign.position.set(0, 0.42, 0.47)
  tag.add(sign, part(box(0.64, 0.2, 0.015), dark(), [0, 0.42, 0.458]))
  for (const s of [-1, 1]) tag.add(part(box(0.03, 0.34, 0.03), wood(), [s * 0.26, 0.17, 0.45]))
  return { turn: 0, y: 0, gadget: { update: ({ done }) => void (tag.visible = !done.has('caixao')) } }
}

/** A câmera de fole no tripé, com um flash que cega. */
function camera(g: THREE.Group): Prop {
  for (const a of [0.5, 2.6, 4.7]) g.add(part(tube(0.02, 0.03, 1.25, 5), wood(), [Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2], [Math.sin(a) * 0.32, 0, -Math.cos(a) * -0.32]))
  g.add(part(box(0.34, 0.32, 0.18), dark(), [0, 1.33, -0.08]), part(box(0.28, 0.26, 0.2), paint(0x6b2436), [0, 1.33, 0.08]), part(box(0.24, 0.24, 0.06), gold(), [0, 1.33, 0.2]), part(tube(0.08, 0.09, 0.12, 10), ink(), [0, 1.33, 0.27], [Math.PI / 2, 0, 0]), part(tube(0.06, 0.06, 0.125, 10), paint(0x8fb4d8, 0.5), [0, 1.33, 0.272], [Math.PI / 2, 0, 0]))
  // O pano preto, para fotografar sem ver a vergonha dos outros.
  g.add(part(box(0.4, 0.5, 0.05), ink(), [0, 1.24, -0.2], [0.12, 0, 0]), part(box(0.38, 0.04, 0.3), ink(), [0, 1.51, -0.1]))
  g.add(part(tube(0.012, 0.012, 0.36, 5), iron(), [0.26, 1.5, 0.05]))
  const flash = moving(g, 0.26, 1.72, 0.05)
  flash.add(part(tube(0.12, 0.05, 0.07, 10), gold(), [0, 0, 0.02], [Math.PI / 2, 0, 0]))
  const pop = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 })
  const bulb = moving(flash, 0, 0, 0.07)
  bulb.add(new THREE.Mesh(ball(0.05), pop))
  let glare = 0
  return {
    turn: Math.PI,
    y: 0,
    gadget: {
      startle: () => (glare = 1),
      update({ dt }) {
        glare = Math.max(0, glare - dt * 1.8)
        pop.emissiveIntensity = 0.4 + glare * 6
        bulb.scale.setScalar(1 + glare * 5)
      },
    },
  }
}

const marks = [0xe0533d, 0xeab13c, 0x4fc4ac, 0x8c9dff, 0xe79ab0, 0x9fcf5a]
/** A marca de pose no chão, com o número virado para a câmera. */
function mark(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.split('-')[1])
  g.add(part(tube(0.42, 0.42, 0.012, 18), paint(marks[n - 1], 0.35), [0, 0.012, 0]), part(tube(0.34, 0.34, 0.014, 18), dark(), [0, 0.012, 0]))
  const face = lettering(String(n), 0.64, 0.64, { back: '#5a3a26', front: '#f1e6cf' })
  face.geometry = new THREE.CircleGeometry(0.34, 18)
  face.position.y = 0.024
  face.rotation.x = -Math.PI / 2
  g.add(face)
  return { turn: 0, y: 0 }
}

const clues: PlotLook['clues'] = {
  negativo(g) {
    g.rotation.z = -0.12
    g.add(part(box(0.46, 0.54, 0.02), bone()), part(box(0.38, 0.36, 0.022), paint(0x2a3b4d, 0.2), [0, 0.05, 0.002]), part(ball(0.02), gold(), [0, 0.25, 0.02]))
    // O iéti saiu tremido em três lugares ao mesmo tempo.
    for (const x of [-0.09, 0, 0.09]) blob(g, 0xdfe9f2, x, 0.03, 0.015, 0.07, 0.13, 0.008, 0.25 + x)
    for (const s of [-1, 1]) g.add(part(ball(0.013), ink(), [s * 0.022, 0.09, 0.028]))
  },
  pegada(g) {
    g.rotation.y = 0.35
    const card = () => paint(0xb48a5e, 0.2)
    const sole = part(tube(0.17, 0.17, 0.03, 12), card(), [0, 0, 0.04])
    sole.scale.z = 1.5
    g.add(sole)
    for (let i = 0; i < 4; i++) g.add(part(tube(0.055, 0.055, 0.03, 9), card(), [-0.15 + i * 0.1, 0, -0.27 + Math.abs(i - 1.2) * 0.025]), part(new THREE.ConeGeometry(0.025, 0.07, 4), dark(), [-0.15 + i * 0.1, 0, -0.35 + Math.abs(i - 1.2) * 0.025], [-Math.PI / 2, 0, 0]))
    g.add(part(box(0.44, 0.012, 0.05), paint(0x8f93a8, 0.2), [0, 0.02, 0.05], [0, 0.1, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.18 - i * 0.03, 0.006, 0.014), ink(), [0, 0.02, 0.13 + i * 0.045]))
  },
  sardinha(g) {
    g.rotation.y = -0.4
    const tin = () => paint(0xb9b3c9, 0.2)
    g.add(part(box(0.3, 0.07, 0.2), tin(), [0, -0.01, 0]), part(box(0.26, 0.02, 0.16), paint(0xc4a13c, 0.2), [0, 0.022, 0]), part(tube(0.05, 0.05, 0.2, 9), tin(), [-0.13, 0.07, 0], [Math.PI / 2, 0, 0]), part(box(0.1, 0.01, 0.2), tin(), [-0.09, 0.04, 0]))
    for (let i = 0; i < 3; i++) blob(g, 0x7f97a8, 0.03, 0.035, -0.05 + i * 0.05, 0.1, 0.018, 0.02, 0.25)
    g.add(part(ball(0.012), bone(), [0.11, 0.05, 0]), part(ball(0.006), ink(), [0.118, 0.056, 0]))
  },
  gravata(g) {
    g.rotation.y = 0.3
    for (const s of [-1, 1]) g.add(part(new THREE.ConeGeometry(0.09, 0.18, 4), paint(0x23202f, 0.15), [s * 0.1, 0.03, 0], [0, 0, s * Math.PI / 2]), part(ball(0.018), bone(), [s * 0.12, 0.07, 0.03]))
    g.add(part(ball(0.045), paint(0xb23350, 0.3), [0, 0.03, 0]), note(0.14, 0.1, 2, [0.02, 0.0, 0.14]))
    g.children.at(-1)!.rotation.x = -Math.PI / 2
  },
  gelo(g) {
    blob(g, 0xbfe6f5, 0, -0.04, 0, 0.4, 0.02, 0.3, 0.3)
    for (const [x, z, s, r] of [[-0.2, -0.08, 0.16, 0.4], [0.2, 0.06, 0.14, 1.1], [0.06, -0.16, 0.12, 0.2]]) g.add(part(box(s, s * 0.8, s), paint(0xcfeafb, 0.4), [x, s * 0.3, z], [0.1, r, 0.1]))
    const sheet = note(0.22, 0.28, 4)
    sheet.position.set(0, 0.02, 0.08)
    sheet.rotation.set(-Math.PI / 2 + 0.12, 0, 0.3)
    g.add(sheet)
  },
  cachecol(g) {
    g.add(part(tube(0.02, 0.02, 0.14, 6), gold(), [0, 0.3, -0.04], [Math.PI / 2, 0, 0]))
    const tints = [0xb23350, 0xf1e6cf]
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.add(part(box(0.13, 0.11, 0.035), paint(tints[i % 2], 0.2), [s * (0.07 + i * 0.006), 0.22 - i * 0.108 - (s > 0 ? 0.06 : 0), 0], [0, 0, s * 0.05]))
    g.add(part(new THREE.TorusGeometry(0.075, 0.045, 5, 8, Math.PI), paint(tints[0], 0.2), [0, 0.27, 0]), part(box(0.1, 0.1, 0.03), pale(), [0.1, -0.12, 0.03]), part(box(0.08, 0.1, 0.012), bone(), [0.1, -0.06, 0.03], [0, 0, 0.15]))
  },
}

export const yeti: PlotLook = {
  start: 'comeco-neve',
  letter: { from: 'do fundo da panela', after: 'a fondue ficar pronta' },
  carry: { load: 'o picolé' },
  pet: 'pinguim',
  props: { bicho: penguin, caixao: popsicle, velorio: thaw, camera, posicao: mark },
  panels: {
    camera: { title: 'A câmera', text: 'Só daqui se vê a pose do folheto. Mande cada pessoa para a marca certa, virada para o lado certo, e bata a foto.', leave: 'Sair da câmera' },
  },
  clues,
}
