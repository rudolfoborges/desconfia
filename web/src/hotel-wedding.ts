import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, danceTile, dark, easel, gold, groomsman, ink, iron, lettering, locket, note, openBook, pale, tableSpot, waitingTray, wood } from './props'
import type { PlotLook, Prop } from './scenarios'

// O terceiro enredo do hotel, O casamento da nevasca: o que ele põe na casa e as seis pistas.

/** O quadro de chaves atrás da recepção: doze ganchos, e o do quarto da vez não para quieto. */
function keyBoard(g: THREE.Group): Prop {
  g.add(part(box(1.2, 0.8, 0.05), dark(), [0, 0, 0]), part(box(1.08, 0.68, 0.055), paint(0x1f3d37, 0.15), [0, 0, 0]))
  const keys = Array.from({ length: 12 }, (_, i) => {
    const k = moving(g, -0.44 + (i % 6) * 0.176, 0.16 - Math.floor(i / 6) * 0.32, 0.04)
    k.add(part(tube(0.008, 0.008, 0.04, 5), gold(), [0, 0.01, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.028, 0.008, 4, 8), gold(), [0, -0.03, 0.01]), part(box(0.012, 0.1, 0.01), gold(), [0, -0.1, 0.01]), part(box(0.05, 0.06, 0.014), paint([0xb23350, 0x3f7fb0][Math.floor(i / 6)], 0.3), [0.03, -0.075, 0.014], [0, 0, 0.3]))
    return k
  })
  const sign = lettering('Quem perdeu a hora?', 0.9, 0.12, { back: '#1f3d37', front: '#eab13c' })
  sign.position.set(0, 0.45, 0.02)
  g.add(part(box(0.94, 0.16, 0.03), dark(), [0, 0.45, 0]), sign)
  return {
    turn: 0,
    gadget: {
      update({ time, done }) {
        keys.forEach((k, i) => (k.rotation.z = done.has('despertar') ? 0 : Math.sin(time * 14 + i * 2) * 0.22 * Math.max(0, Math.sin(time * 0.8 + i * 1.9) - 0.6)))
      },
    },
  }
}

/** O carrinho de serviço em que o bolo espera, no frio do depósito. */
const cakeCart = waitingTray('brinde', 0.52, (g) => {
  for (const y of [0.16, 0.5]) g.add(part(box(0.7, 0.03, 0.5), paint(0xb9b3c9, 0.15), [0, y, 0]))
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(part(tube(0.016, 0.016, 0.44, 5), iron(), [x * 0.32, 0.3, z * 0.22]), part(tube(0.05, 0.05, 0.03, 9), ink(), [x * 0.32, 0.05, z * 0.22], [Math.PI / 2, 0, 0]))
  g.add(part(tube(0.016, 0.016, 0.5, 5), iron(), [-0.4, 0.62, 0], [Math.PI / 2, 0, 0]))
  // Embaixo, os pratinhos, contados errado.
  for (let i = 0; i < 4; i++) g.add(part(tube(0.12, 0.09, 0.02, 10), bone(), [0.1, 0.19 + i * 0.022, 0.02]))
})

/** O livro de valsas em uma estante de partitura, marcando o compasso sozinho. */
function waltzBook(g: THREE.Group): Prop {
  for (const a of [0.5, 2.6, 4.7]) g.add(part(tube(0.016, 0.022, 0.34, 5), gold(), [Math.cos(a) * 0.13, 0.08, Math.sin(a) * 0.13], [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1]))
  g.add(part(tube(0.018, 0.018, 0.86, 6), gold(), [0, 0.52, 0]))
  const desk = new THREE.Group()
  desk.position.y = 1
  desk.rotation.x = 0.7
  desk.add(part(box(0.62, 0.02, 0.44), wood(), [0, 0, 0]), part(box(0.62, 0.05, 0.03), pale(), [0, 0.03, 0.22]))
  openBook(desk, 0xb23350, 0.54, 0.38)
  g.add(desk)
  const stick = moving(g, 0.4, 1.02, 0.02)
  stick.add(part(box(0.07, 0.2, 0.07), wood(), [0, 0.06, 0]))
  const arm = moving(stick, 0, 0, 0.045)
  arm.add(part(box(0.012, 0.22, 0.01), iron(), [0, 0.11, 0]), part(ball(0.02), gold(), [0, 0.16, 0]))
  return { turn: -Math.PI / 2, y: 0, gadget: { update: ({ time }) => void (arm.rotation.z = Math.sin(time * 3.4) * 0.45) } }
}

const clues: PlotLook['clues'] = {
  'gravata-frouxa'(g) {
    g.rotation.y = 0.5
    const silk = () => paint(0x3f7fb0, 0.2)
    g.add(part(new THREE.TorusGeometry(0.11, 0.018, 4, 10), silk(), [0, 0, -0.1], [Math.PI / 2, 0, 0]), part(box(0.05, 0.03, 0.05), silk(), [0, 0, 0.02]), part(box(0.07, 0.014, 0.26), silk(), [0.01, 0, 0.16], [0, 0.1, 0]), part(new THREE.ConeGeometry(0.05, 0.06, 4), silk(), [0.036, 0, 0.32], [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.075, 0.016, 0.02), gold(), [0.01, 0.001, 0.08 + i * 0.07], [0, 0.5, 0]))
  },
  'cinta-liga'(g) {
    g.add(note(0.42, 0.58, 7, [0, 0, 0], 0.05))
    g.add(part(new THREE.TorusGeometry(0.11, 0.032, 5, 12), paint(0xf4d3dc, 0.3), [0.1, 0.3, 0.03]), part(ball(0.04), paint(0x3f7fb0, 0.4), [0.1, 0.19, 0.06]))
    for (let i = 0; i < 8; i++) g.add(part(ball(0.022), bone(), [0.1 + Math.cos(i * 0.785) * 0.145, 0.3 + Math.sin(i * 0.785) * 0.145, 0.03]))
  },
  convite(g) {
    for (const s of [-1, 1]) {
      const half = note(0.24, 0.34, 4, [s * 0.15, s * 0.03, 0], s * 0.12)
      for (let i = 0; i < 4; i++) half.add(part(new THREE.ConeGeometry(0.03, 0.05, 3), bone(), [-s * 0.125, -0.12 + i * 0.08, 0], [0, 0, (s * Math.PI) / 2]))
      half.add(part(ball(0.035), paint(0xd1304b, 0.4), [-s * 0.08, -0.12, 0.012]))
      g.add(half)
    }
    g.add(part(ball(0.02), gold(), [-0.15, 0.13, 0.02]), part(ball(0.02), gold(), [0.15, 0.18, 0.02]))
  },
  veu(g) {
    const lace = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xb9c4e0, emissiveIntensity: 0.4, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    g.add(part(tube(0.02, 0.02, 0.24, 6), gold(), [0, 0.18, -0.08], [Math.PI / 2, 0, 0]))
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.34, 1.05, 9, 1, true), lace)
    cloth.position.set(0, -0.36, 0.02)
    cloth.scale.z = 0.4
    g.add(cloth, part(new THREE.TorusGeometry(0.1, 0.02, 4, 10), gold(), [0, 0.16, 0.02], [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 6; i++) g.add(part(ball(0.03), paint([0xf1e6cf, 0xe79ab0][i % 2], 0.35), [Math.cos(i * 1.05) * 0.1, 0.19, 0.02 + Math.sin(i * 1.05) * 0.1]))
    // Rasgado de fugir correndo.
    g.add(note(0.12, 0.16, 3, [0.12, -0.5, 0.15], 0.2))
  },
  'topo-bolo'(g) {
    g.add(part(tube(0.13, 0.15, 0.04, 12), paint(0xf6e7ee, 0.3), [0, -0.02, 0]))
    g.add(part(new THREE.ConeGeometry(0.07, 0.17, 9), paint(0xffffff, 0.3), [-0.055, 0.085, 0]), part(ball(0.032), paint(0xe9b98f, 0.2), [-0.055, 0.19, 0]), part(ball(0.028), paint(0x4a2417), [-0.055, 0.21, -0.012]))
    // O noivo perdeu a cabeça, e ela está no chão do bolo.
    g.add(part(tube(0.035, 0.03, 0.16, 7), ink(), [0.055, 0.08, 0]), part(ball(0.032), paint(0xe9b98f, 0.2), [0.1, 0.03, 0.09]), part(tube(0.022, 0.024, 0.035, 8), ink(), [0.125, 0.045, 0.11], [0.9, 0, -0.9]))
  },
  guardanapo(g) {
    g.rotation.z = -0.1
    g.add(part(box(0.4, 0.4, 0.015), paint(0xf4d3dc, 0.3), [0, 0, 0], [0, 0, 0.78]), part(ball(0.02), gold(), [0, 0.24, 0.02]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.26 - Math.abs(i - 1.5) * 0.06, 0.018, 0.01), ink(), [0, 0.09 - i * 0.055, 0.012]))
    const kiss = new THREE.Group()
    kiss.position.set(0.09, -0.15, 0.012)
    for (const s of [-1, 1]) blob(kiss, 0xd1304b, s * 0.022, 0.008, 0, 0.028, 0.016, 0.006, 0.5)
    blob(kiss, 0xd1304b, 0, -0.012, 0, 0.038, 0.013, 0.006, 0.5)
    g.add(kiss)
  },
}

export const wedding: PlotLook = {
  start: 'comeco-casamento',
  letter: { from: 'do recheio do bolo', after: 'a valsa terminar' },
  carry: { tray: { name: 'o bolo', serving: 'bolo' } },
  verbs: { hospede: 'Acordar o padrinho' },
  props: {
    'quadro-chaves': keyBoard, hospede: groomsman, medalhao: locket(0xb23350), cavalete: easel, bandeja: cakeCart,
    'mesa-posta': tableSpot('brinde', 0.82, 0.56, 0), grimorio: waltzBook, ladrilho: danceTile,
  },
  panels: {
    'quadro-chaves': { title: 'O quadro de chaves', text: 'Só daqui se vê qual padrinho acordar. Grite o quarto, e quem estiver mais perto corre para bater.', leave: 'Sair do quadro' },
    medalhao: { title: 'O medalhão da noiva', text: 'Só daqui se vê a noiva. Descreva cada parte do rosto para quem está no cavalete, no restaurante.', leave: 'Fechar o medalhão' },
    cavalete: { title: 'O retrato da noiva', text: 'Monte o rosto que a outra pessoa descrever. Se errar, os convidados vaiam e dizem quantas partes estão certas.', leave: 'Largar o pincel' },
    grimorio: { title: 'O livro de valsas', text: 'Os passos só aparecem aqui. Alguém no tapete do restaurante precisa parar em cima de cada desenho, nesta ordem.', leave: 'Fechar o livro' },
  },
  clues,
}
