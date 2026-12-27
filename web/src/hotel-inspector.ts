import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, dark, gold, ink, iron, letterBoard, lettering, note, onBarrel, pale, photoBook, registry, rubberStamp, wood } from './props'
import type { PlotLook, Prop } from './scenarios'
import type { Thing } from './types'

// O quarto enredo do hotel, O inspetor de hotéis: o que ele põe na casa e as seis pistas.

/** A caixa registradora. Conta errada, ela cospe a gaveta e grita. */
function till(g: THREE.Group): Prop {
  const body = moving(g)
  const brass = () => paint(0xb98a34, 0.15)
  body.add(part(box(0.46, 0.16, 0.36), brass(), [0, 0.08, 0]), part(box(0.44, 0.22, 0.2), brass(), [0, 0.26, -0.07]), part(box(0.44, 0.03, 0.2), brass(), [0, 0.2, 0.08], [0.6, 0, 0]))
  for (let i = 0; i < 15; i++) body.add(part(tube(0.016, 0.016, 0.02, 7), bone(), [-0.15 + (i % 5) * 0.075, 0.245 - Math.floor(i / 5) * 0.035, 0.045 + Math.floor(i / 5) * 0.05], [0.6, 0, 0]))
  const price = lettering('$ ???', 0.32, 0.13, { back: '#20141f', front: '#eab13c' })
  price.position.set(0, 0.46, -0.03)
  body.add(part(box(0.38, 0.17, 0.05), brass(), [0, 0.46, -0.06]), price)
  const crank = moving(body, 0.24, 0.2, 0)
  crank.add(part(tube(0.012, 0.012, 0.2, 5), iron(), [0.02, 0.07, 0.03], [0.4, 0, 0]), part(ball(0.03), paint(0xb23350, 0.3), [0.02, 0.17, 0.07]))
  const drawer = moving(body, 0, 0.07, 0.1)
  drawer.add(part(box(0.38, 0.09, 0.18), dark(), [0, 0, 0]), part(box(0.4, 0.1, 0.02), pale(), [0, 0, 0.09]), part(ball(0.018), gold(), [0, 0, 0.11]))
  for (let i = 0; i < 4; i++) drawer.add(part(tube(0.026, 0.026, 0.012, 8), gold(), [-0.12 + i * 0.08, 0.05, -0.02]))
  let [mad, out] = [0, 0]
  return {
    turn: 0,
    gadget: {
      startle: () => (mad = 1.2),
      update({ dt, time, done }) {
        mad = Math.max(0, mad - dt)
        out = ease(out, done.has('conta') ? 0.16 : mad > 0.4 ? 0.2 : 0, dt * 12)
        drawer.position.z = 0.1 + out
        crank.rotation.x = mad ? Math.sin(time * 18) * 0.8 : 0
        body.rotation.z = Math.sin(time * 44) * 0.05 * mad
      },
    },
  }
}

/** O papagaio no poleiro, que sabe tudo e não vale nada. */
function parrot(g: THREE.Group): Prop {
  g.add(part(tube(0.2, 0.24, 0.05, 10), wood(), [0, 0.025, 0]), part(tube(0.022, 0.028, 1.22, 6), wood(), [0, 0.63, 0]), part(tube(0.022, 0.022, 0.6, 6), pale(), [0, 1.22, 0], [0, 0, Math.PI / 2]))
  for (const s of [-1, 1]) g.add(part(tube(0.055, 0.04, 0.06, 8), gold(), [s * 0.29, 1.25, 0]))
  for (let i = 0; i < 6; i++) g.add(part(ball(0.012), paint(0xc4a13c, 0.2), [Math.cos(i * 2.3) * 0.2, 0.06, Math.sin(i * 2.3) * 0.18]))
  const bird = moving(g, 0, 1.24, 0)
  blob(bird, 0xd1304b, 0, 0.17, 0, 0.1, 0.16, 0.1, 0.25)
  blob(bird, 0xeab13c, 0, 0.14, 0.05, 0.07, 0.1, 0.06, 0.25)
  const wings = [-1, 1].map((s) => {
    const w = moving(bird, s * 0.09, 0.24, -0.01)
    w.add(part(box(0.03, 0.22, 0.1), paint(0x3f7fb0, 0.25), [s * 0.01, -0.1, 0]), part(box(0.028, 0.1, 0.08), paint(0x4f8f5a, 0.25), [s * 0.012, -0.2, -0.02]))
    return { w, s }
  })
  bird.add(part(box(0.05, 0.34, 0.03), paint(0x3f7fb0, 0.25), [0, -0.12, -0.09], [0.25, 0, 0]), part(box(0.03, 0.3, 0.03), paint(0xd1304b, 0.25), [0.03, -0.1, -0.08], [0.25, 0, 0.08]))
  const head = moving(bird, 0, 0.37, 0.01)
  blob(head, 0xd1304b, 0, 0, 0, 0.085, 0.08, 0.085, 0.25)
  for (const s of [-1, 1]) head.add(part(tube(0.036, 0.036, 0.02, 9), bone(), [s * 0.066, 0.015, 0.035], [0, 0, Math.PI / 2]), part(ball(0.014), ink(), [s * 0.08, 0.015, 0.04]))
  for (let i = 0; i < 3; i++) head.add(part(new THREE.ConeGeometry(0.018, 0.12, 4), paint([0xd1304b, 0xeab13c, 0x3f7fb0][i], 0.3), [0, 0.1, -0.03 - i * 0.025], [-0.4 - i * 0.3, 0, 0]))
  head.add(part(new THREE.ConeGeometry(0.036, 0.11, 5), paint(0xf1e6cf, 0.3), [0, -0.005, 0.105], [Math.PI / 2 + 0.5, 0, 0]))
  const jaw = moving(head, 0, -0.035, 0.075)
  jaw.add(part(new THREE.ConeGeometry(0.024, 0.06, 4), ink(), [0, 0, 0.02], [Math.PI / 2 + 0.3, 0, 0]))
  let talk = 0
  return {
    y: 0,
    gadget: {
      startle: () => (talk = 2),
      update({ dt, time }) {
        talk = Math.max(0, talk - dt)
        const loud = Math.min(1, talk)
        jaw.rotation.x = Math.abs(Math.sin(time * 16)) * 0.7 * loud
        head.rotation.y = loud ? Math.sin(time * 5) * 0.3 : Math.round(Math.sin(time * 0.9) * 1.4) * 0.5 // vira a cabeça aos trancos
        head.rotation.z = loud ? 0 : Math.round(Math.sin(time * 0.6 + 2)) * 0.35
        for (const { w, s } of wings) w.rotation.z = s * (0.08 + Math.abs(Math.sin(time * 13)) * 1.1 * loud)
        bird.position.y = 1.24 + Math.abs(Math.sin(time * 9)) * 0.05 * loud
      },
    },
  }
}

/** O livro de hóspedes, em um púlpito no fim do corredor. */
function register(g: THREE.Group): Prop {
  g.add(part(box(0.5, 0.05, 0.42), dark(), [0, 0.025, 0]), part(box(0.16, 0.86, 0.14), wood(), [0, 0.46, 0]), part(box(0.7, 0.04, 0.5), pale(), [0, 0.92, 0], [0.12, 0, 0]))
  const book = new THREE.Group()
  book.position.y = 0.94
  photoBook(0x8e2740)(book)
  g.add(book)
  return { turn: -Math.PI / 2, y: 0 }
}

/** O letreiro do telhado, trazido para consertar. A palavra certa faz ele acender. */
function roofSign(g: THREE.Group): Prop {
  const board = new THREE.Group()
  board.position.y = 1.18
  const { gadget } = letterBoard({ w: 1.5, h: 0.84, flat: false, back: '#22314a', front: '#ffd873', pointer: 0xe0533d })(board)
  g.add(board)
  for (const s of [-1, 1]) g.add(part(box(0.07, 1.9, 0.06), wood(), [s * 0.72, 0.92, -0.08], [0.08, 0, s * 0.06]), part(box(0.07, 1.5, 0.06), wood(), [s * 0.7, 0.68, -0.42], [-0.35, 0, 0]))
  const bulbs = new THREE.MeshLambertMaterial({ color: 0x8a7a55, emissive: 0xffc765, emissiveIntensity: 0 })
  const lights = moving(g, 0, 1.18, 0.04)
  for (let i = 0; i < 22; i++) {
    const [x, y] = i < 8 ? [-0.77 + i * 0.22, 0.5] : i < 16 ? [-0.77 + (i - 8) * 0.22, -0.5] : [i % 2 ? 0.83 : -0.83, -0.3 + Math.floor((i - 16) / 2) * 0.3]
    lights.add(new THREE.Mesh(ball(0.034, 0), bulbs))
    lights.children.at(-1)!.position.set(x, y, 0)
  }
  return {
    turn: -Math.PI / 2,
    y: 0,
    gadget: {
      startle: () => gadget?.startle?.(),
      update(m) {
        gadget?.update(m)
        // Até o conserto, ele só pisca quando quer.
        bulbs.emissiveIntensity = m.done.has('tabuleiro') ? 1.2 + Math.sin(m.time * 8) * 0.5 : Math.sin(m.time * 2.3) * Math.sin(m.time * 7.1) > 0.7 ? 0.9 : 0.05
      },
    },
  }
}

/** Os carimbos ficam onde o dono largou. O do foguista, em cima de um barril. */
const stampSpot = (g: THREE.Group, o: Thing) => (o.id === 'carimbo-caldeira' ? onBarrel(rubberStamp) : rubberStamp)(g, o)

const clues: PlotLook['clues'] = {
  'nota-fiscal'(g) {
    g.rotation.y = -0.3
    // Comprida como a conta: desce pela frente do balcão.
    g.add(part(box(0.16, 0.012, 0.42), bone(), [0, -0.035, 0]), part(tube(0.03, 0.03, 0.16, 8), bone(), [0, -0.01, -0.22], [0, 0, Math.PI / 2]))
    for (let i = 0; i < 7; i++) g.add(part(box(0.1 - (i % 3) * 0.02, 0.006, 0.01), ink(), [-0.01, -0.026, -0.15 + i * 0.05]))
    g.add(part(tube(0.032, 0.032, 0.02, 9), gold(), [0.05, -0.02, 0.14]))
  },
  cofrinho(g) {
    g.rotation.z = 0.08
    g.add(part(box(0.44, 0.3, 0.03), paint(0xe8c98f, 0.35)))
    for (const s of [-1, 1]) g.add(part(box(0.25, 0.014, 0.012), dark(), [s * 0.105, 0.07, 0.018], [0, 0, s * 0.62]), part(box(0.1, 0.05, 0.012), paint(0xf1e6cf, 0.3), [s * 0.2, 0.15, 0.018], [0, 0, -s * 0.7]))
    // Um porquinho desenhado no lacre, com cara de quem sabe.
    blob(g, 0xe79ab0, 0, -0.02, 0.02, 0.06, 0.05, 0.02, 0.35)
    for (const s of [-1, 1]) g.add(part(ball(0.008), ink(), [s * 0.022, -0.005, 0.04]), part(ball(0.005), ink(), [s * 0.008, -0.025, 0.043]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.11, 0.07, 0.008), paint(0x5f8f5a, 0.3), [-0.1 + i * 0.09, 0.19, 0.0], [0, 0, 0.2 - i * 0.2]))
  },
  pena(g) {
    g.rotation.y = 0.7
    const vane = part(box(0.09, 0.012, 0.4), paint(0xd1304b, 0.3), [0, 0, 0.02])
    g.add(vane, part(new THREE.ConeGeometry(0.046, 0.1, 4), paint(0x3f7fb0, 0.3), [0, 0, -0.22], [-Math.PI / 2, 0, 0]), part(tube(0.006, 0.01, 0.62, 5), bone(), [0, 0.006, 0.06], [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.1, 0.014, 0.012), dark(), [0, 0, -0.1 + i * 0.09], [0, 0.5, 0]))
    const tag = note(0.13, 0.09, 2)
    tag.position.set(0.1, 0.01, 0.3)
    tag.rotation.set(-Math.PI / 2, 0, 0.4)
    g.add(tag)
  },
  cracha(g) {
    const face = lettering('Inspetor?\nEu não', 0.27, 0.16, { back: '#f1e6cf', front: '#8e2740' })
    face.position.set(0, -0.12, 0.022)
    g.rotation.z = 0.12
    g.add(part(box(0.32, 0.42, 0.025), paint(0x3f7fb0, 0.25)), part(box(0.29, 0.38, 0.03), bone(), [0, 0, 0]), face, part(ball(0.06), paint(0xe9b98f, 0.25), [0, 0.09, 0.012]), part(box(0.15, 0.06, 0.012), ink(), [0, 0.0, 0.02]), part(tube(0.07, 0.075, 0.03, 9), ink(), [0, 0.145, 0.02]))
    for (const s of [-1, 1]) g.add(part(box(0.02, 0.36, 0.01), paint(0xb23350, 0.3), [s * 0.06, 0.38, 0], [0, 0, s * 0.3]))
  },
  protocolo(g) {
    g.rotation.y = 0.2
    g.add(part(box(0.18, 0.05, 0.26), paint(0xeab13c, 0.25), [0, -0.03, 0]), part(box(0.15, 0.012, 0.22), bone(), [0, 0, 0]), part(tube(0.05, 0.05, 0.02, 10), paint(0xb23350, 0.4), [0.03, 0.006, 0.05]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.1, 0.006, 0.012), ink(), [-0.01, 0.008, -0.08 + i * 0.035]))
    // Uma aranha fez casa na senha, de tanto esperar.
    g.add(part(ball(0.018), ink(), [-0.06, 0.02, 0.09]))
    for (let i = 0; i < 6; i++) g.add(part(box(0.05, 0.005, 0.005), ink(), [-0.06, 0.018, 0.09], [0, i * 0.55, 0.15]))
  },
  'formulario-azul'(g) {
    g.add(note(0.42, 0.56, 7, [0, 0, 0], -0.06, 0x8fb8e0), note(0.42, 0.56, 0, [0.03, -0.02, -0.012], -0.12, 0x6f9cc8))
    for (let i = 0; i < 3; i++) g.add(part(box(0.045, 0.045, 0.012), bone(), [-0.14, -0.08 - i * 0.07, 0.014], [0, 0, -0.06]))
    g.add(part(tube(0.075, 0.075, 0.012, 11), paint(0xd1304b, 0.5), [0.1, -0.18, 0.016], [Math.PI / 2, 0, 0]), part(ball(0.02), gold(), [0, 0.25, 0.02]))
  },
}

export const inspector: PlotLook = {
  start: 'comeco-inspetor',
  letter: { from: 'de trás do letreiro', after: 'o letreiro acender' },
  oracle: 'papagaio',
  verbs: { tabuleiro: 'Mexer no letreiro', tabeliao: 'Registrar a reclamação' },
  props: { caixa: till, bola: parrot, album: register, carimbo: stampSpot, tabeliao: registry('Reclamações\nSenha 9.034'), tabuleiro: roofSign },
  panels: {
    caixa: { title: 'O caixa', text: 'Achem as notas da estadia e as tabelas de preço, e digitem o total. O caixa não perdoa centavo.', leave: 'Sair do caixa' },
    bola: { title: 'O papagaio', text: 'Pergunte como é o inspetor. O papagaio mente quando quer, e só quem está com o livro de hóspedes percebe.', leave: 'Deixar o papagaio em paz' },
    album: { title: 'O livro de hóspedes', text: 'Os rostos só aparecem aqui, e o aviso de quando o papagaio mente. Conte tudo! Toque em um retrato para riscar.', leave: 'Fechar o livro' },
    tabuleiro: { title: 'O letreiro', text: 'Escrevam a palavra dos avisos. O ponteiro só anda com duas mãos ou mais, e marca a letra em que parar.', leave: 'Tirar a mão' },
  },
  clues,
}
