import * as THREE from 'three'
import { Tray } from './carried'
import { ease, moving } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, dark, gold, ink, iron, lettering, note, pale, pictureFrame, sleeper } from './props'
import type { PlotLook, Prop } from './scenarios'
import type { Thing } from './types'

// O primeiro enredo do hotel, O último check-out: o que ele põe na casa e as seis pistas.

/** O telefone da recepção, que não para de tocar. */
function telephone(g: THREE.Group): Prop {
  const red = () => paint(0xb23350, 0.2)
  const body = moving(g)
  body.add(part(box(0.3, 0.09, 0.24), red(), [0, 0.045, 0]), part(tube(0.09, 0.12, 0.1, 8), red(), [0, 0.12, -0.01]), part(tube(0.07, 0.07, 0.02, 12), bone(), [0, 0.12, 0.1], [1.1, 0, 0]))
  for (let i = 0; i < 8; i++) body.add(part(ball(0.009, 0), ink(), [Math.cos(i * 0.785) * 0.05, 0.13 + Math.sin(i * 0.785) * 0.045, 0.115]))
  const horn = moving(body, 0, 0.2, -0.01)
  horn.add(part(tube(0.022, 0.022, 0.26, 6), red(), [0, 0.01, 0], [0, 0, Math.PI / 2]))
  for (const s of [-1, 1]) horn.add(part(tube(0.05, 0.04, 0.05, 8), red(), [s * 0.14, -0.012, 0]))
  return {
    turn: Math.PI, // o disco fica para quem está atrás do balcão
    gadget: {
      update({ time, done }) {
        const ring = !done.has('servico') && time % 3 < 1.2 ? 1 : 0
        horn.position.y = 0.2 + Math.abs(Math.sin(time * 40)) * 0.03 * ring
        horn.rotation.z = Math.sin(time * 52) * 0.14 * ring
        body.rotation.y = Math.sin(time * 47) * 0.05 * ring
      },
    },
  }
}

/** A bandeja do serviço de quarto, à espera do pedido. Some quando alguém a leva. */
function counterTray(g: THREE.Group): Prop {
  const tray = new Tray()
  g.add(tray.root, part(box(0.62, 0.008, 0.42), bone(), [0, 0.004, 0]))
  return { gadget: { update: ({ done, tray: out }) => void (tray.root.visible = !out && !done.has('servico')) } }
}

/** O gancho ao lado de cada porta, e a plaquinha que alguém pendurou. */
function hook(g: THREE.Group, o: Thing): Prop {
  g.add(part(box(0.1, 0.14, 0.02), dark(), [0, 0.18, 0]), part(tube(0.01, 0.01, 0.07, 5), gold(), [0, 0.17, 0.04], [1.2, 0, 0]))
  const tag = moving(g, 0, 0.17, 0.05)
  const face = lettering('Tem algo\nerrado!', 0.26, 0.2, { back: '#b23350', front: '#f1e6cf' })
  face.position.set(0, -0.17, 0.012)
  tag.add(part(box(0.28, 0.22, 0.015), dark(), [0, -0.17, 0]), face)
  for (const s of [-1, 1]) tag.add(part(box(0.008, 0.11, 0.008), bone(), [s * 0.05, -0.03, 0], [0, 0, -s * 0.9]))
  const star = moving(g, 0, 0.02, 0.05)
  star.add(part(new THREE.OctahedronGeometry(0.04), paint(color.mustard, 0.9)))
  let swing = 0
  return {
    turn: Math.PI,
    y: o.y,
    gadget: {
      startle: () => (swing = 1),
      update({ dt, time, things, done }) {
        swing = Math.max(0, swing - dt * 0.7)
        tag.visible = things.has(o.id)
        star.visible = !tag.visible && !done.has('quartos')
        star.rotation.y = time * 2
        tag.rotation.z = Math.sin(time * 9) * 0.5 * swing
      },
    },
  }
}

function buzzer(g: THREE.Group): Prop {
  const plate = lettering('Gerente\n(só se for grave)', 0.4, 0.17)
  plate.position.set(0, 0.22, 0.02)
  g.add(part(box(0.44, 0.21, 0.02), dark(), [0, 0.22, 0.005]), plate, part(box(0.2, 0.2, 0.05), gold(), [0, 0, 0.02]))
  const knob = moving(g, 0, 0, 0.05)
  knob.add(part(tube(0.055, 0.055, 0.04, 10), paint(0xe0533d, 0.6), [0, 0, 0.01], [Math.PI / 2, 0, 0]))
  return { turn: -Math.PI / 2, gadget: { update: ({ time, done }) => void knob.scale.setScalar(done.has('quartos') ? 1 : 1 + Math.sin(time * 3) * 0.08) } }
}

const linens: ((g: THREE.Group) => void)[] = [
  // Coração, listras, bolinhas e xadrez: fáceis de dizer em voz alta.
  (g) => {
    g.add(part(box(1.62, 0.08, 1.4), paint(0xb23350, 0.12), [0, 0.04, 0]))
    for (const s of [-1, 1]) g.add(part(tube(0.2, 0.2, 0.012, 12), paint(0xf4d3dc, 0.25), [s * 0.15, 0.085, -0.12]))
    g.add(part(box(0.38, 0.012, 0.38), paint(0xf4d3dc, 0.25), [0, 0.085, 0.06], [0, Math.PI / 4, 0]))
  },
  (g) => {
    g.add(part(box(1.62, 0.08, 1.4), paint(0x2f5f9a, 0.12), [0, 0.04, 0]))
    for (let i = 0; i < 4; i++) g.add(part(box(1.63, 0.085, 0.16), paint(0xf1e6cf, 0.2), [0, 0.042, -0.52 + i * 0.35]))
  },
  (g) => {
    g.add(part(box(1.62, 0.08, 1.4), paint(0xe0ac2c, 0.12), [0, 0.04, 0]))
    for (let i = 0; i < 12; i++) g.add(part(tube(0.11, 0.11, 0.012, 10), paint(0x3a2f45, 0.1), [-0.6 + (i % 4) * 0.4, 0.085, -0.45 + Math.floor(i / 4) * 0.45]))
  },
  (g) => {
    g.add(part(box(1.62, 0.08, 1.4), paint(0x2f7a55, 0.12), [0, 0.04, 0]))
    for (let i = 0; i < 20; i++) if ((i + Math.floor(i / 5)) % 2) g.add(part(box(0.324, 0.012, 0.35), paint(0xcfe8d6, 0.2), [-0.648 + (i % 5) * 0.324, 0.082, -0.525 + Math.floor(i / 5) * 0.35]))
  },
]

const lamps: ((g: THREE.Group) => void)[] = [
  // Cone, bola, abacaxi e pato.
  (g) => void g.add(part(tube(0.05, 0.17, 0.2, 9), paint(0xe0533d, 0.75), [0, 0.34, 0])),
  (g) => void g.add(part(ball(0.13), paint(0xf4f7ff, 0.85), [0, 0.35, 0])),
  (g) => {
    blob(g, 0xe39a24, 0, 0.34, 0, 0.1, 0.13, 0.1, 0.75)
    for (let i = 0; i < 6; i++) g.add(part(new THREE.ConeGeometry(0.026, 0.15, 4), paint(0x4f8f3a, 0.3), [Math.cos(i * 1.05) * 0.04, 0.51, Math.sin(i * 1.05) * 0.04], [Math.sin(i * 1.05) * 0.5, 0, -Math.cos(i * 1.05) * 0.5]))
  },
  (g) => {
    blob(g, 0x58b7a4, 0, 0.29, 0, 0.12, 0.09, 0.13, 0.7)
    blob(g, 0x58b7a4, 0, 0.42, 0.08, 0.075, 0.075, 0.075, 0.7)
    g.add(part(box(0.07, 0.02, 0.08), paint(0xe0702c, 0.6), [0, 0.41, 0.17]))
    for (const s of [-1, 1]) g.add(part(ball(0.014), ink(), [s * 0.035, 0.45, 0.145]))
  },
]

const vases: ((g: THREE.Group) => void)[] = [
  // Girassol, cacto, desentupidor e peixe.
  (g) => {
    g.add(part(tube(0.015, 0.015, 0.36, 5), paint(0x4f8f3a, 0.15), [0, 0.34, 0]), part(tube(0.06, 0.06, 0.03, 10), paint(0x4a2417), [0, 0.52, 0.03], [Math.PI / 2 - 0.2, 0, 0]))
    for (let i = 0; i < 9; i++) g.add(part(new THREE.ConeGeometry(0.035, 0.1, 4), paint(0xf2c230, 0.45), [Math.cos(i * 0.698) * 0.1, 0.52 + Math.sin(i * 0.698) * 0.1, 0.02], [0, 0, i * 0.698 - Math.PI / 2]))
  },
  (g) => {
    blob(g, 0x3f8f4a, 0, 0.36, 0, 0.075, 0.2, 0.075, 0.2)
    for (const s of [-1, 1]) g.add(part(tube(0.032, 0.032, 0.12, 6), paint(0x3f8f4a, 0.2), [s * 0.1, 0.34 + s * 0.04, 0], [0, 0, 1.4]), part(tube(0.032, 0.028, 0.13, 6), paint(0x3f8f4a, 0.2), [s * 0.15, 0.4 + s * 0.04, 0]))
    g.add(part(ball(0.035), paint(0xe79ab0, 0.4), [0, 0.57, 0]))
  },
  (g) => void g.add(part(tube(0.016, 0.016, 0.42, 6), pale(), [0, 0.36, 0], [0, 0, 0.12]), part(new THREE.SphereGeometry(0.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), paint(0xb9402f, 0.2), [-0.025, 0.56, 0], [0, 0, 0.12])),
  (g) => {
    blob(g, 0x3f7fb0, 0, 0.4, 0, 0.07, 0.17, 0.045, 0.25)
    g.add(part(new THREE.ConeGeometry(0.08, 0.1, 4), paint(0x2f5f86, 0.2), [0, 0.59, 0], [Math.PI, 0, 0]))
    for (const s of [-1, 1]) g.add(part(ball(0.024), bone(), [s * 0.045, 0.3, 0.03]), part(ball(0.011), ink(), [s * 0.05, 0.3, 0.052]))
  },
]

const paintings = ['quadro-montanha', 'quadro-yeti', 'quadro-cozinheira', 'quadro-gerente']

/** Um enfeite dos quartos iguais: `<enfeite>-<andar>-<quarto>-<variação>`. */
function decor(g: THREE.Group, o: Thing): Prop {
  const [what, , , look] = o.id.split('-')
  const n = Number(look)
  if (what === 'quadro') {
    g.add(pictureFrame(paintings[n], 0.85))
    return { turn: Math.PI, y: o.y }
  }
  if (what === 'colcha') {
    linens[n](g)
    return { turn: Math.PI, y: 0.63 }
  }
  if (what === 'abajur') {
    g.add(part(tube(0.07, 0.09, 0.03, 9), gold(), [0, 0.015, 0]), part(tube(0.018, 0.018, 0.24, 6), gold(), [0, 0.14, 0]))
    lamps[n](g)
    return { turn: Math.PI }
  }
  g.add(part(tube(0.07, 0.1, 0.2, 9), paint([0x8c6bb0, 0xb9552c, 0xf1e6cf, 0x58b7a4][n], 0.15), [0, 0.1, 0]), part(tube(0.075, 0.075, 0.02, 9), dark(), [0, 0.2, 0]))
  vases[n](g)
  return { turn: Math.PI / 2 }
}

/** A porta de vidro de uma máquina de lavar. Aberta, mostra o tambor; com a meia de volta, ganha um laço. */
function washer(g: THREE.Group, o: Thing): Prop {
  const n = Number(o.id.split('-')[1])
  const row = n < 7 // a fileira da parede do oeste
  const dial = moving(g, 0, 0.3, -0.05)
  dial.add(part(new THREE.OctahedronGeometry(0.035), paint(color.mustard, 0.9)))
  const door = moving(g, -0.24, -0.16, -0.055)
  door.add(part(new THREE.TorusGeometry(0.22, 0.034, 5, 14), paint(0x8f93a3, 0.1), [0.24, 0, 0.02]), part(tube(0.2, 0.2, 0.02, 14), paint(0x5f8fb4, 0.35), [0.24, 0, 0.02], [Math.PI / 2, 0, 0]))
  let [swing, spin] = [0, 0]
  return {
    turn: row ? Math.PI / 2 : Math.PI,
    y: o.y,
    gadget: {
      startle: () => (spin = 1.6),
      update({ dt, time, things, done }) {
        spin = Math.max(0, spin - dt)
        const open = things.has(o.id)
        swing = ease(swing, open ? 1 : 0, dt * 7)
        door.rotation.y = -swing * 1.9
        door.position.x = -0.24 + Math.sin(time * 50) * 0.012 * spin
        dial.visible = !open && !done.has('meias')
        dial.rotation.y = time * 2
      },
    },
  }
}

/** O ponteiro da caldeira, no meio dela. Quando apita, treme tudo. */
function gauge(g: THREE.Group): Prop {
  g.add(part(tube(0.27, 0.27, 0.06, 16), gold(), [0, 0, 0], [Math.PI / 2, 0, 0]), part(tube(0.23, 0.23, 0.065, 16), bone(), [0, 0, 0.003], [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 9; i++) {
    const a = -1.9 + i * 0.475
    g.add(part(box(0.022, 0.06, 0.01), paint(i > 6 ? 0xd1304b : i > 3 ? 0x3f8f4a : 0x3a2f45, 0.4), [Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.04], [0, 0, -a]))
  }
  const needle = moving(g, 0, 0, 0.05)
  needle.add(part(box(0.024, 0.19, 0.012), paint(0xd1304b, 0.5), [0, 0.08, 0]), part(ball(0.03), ink()))
  const steam = Array.from({ length: 5 }, (_, i) => {
    const p = moving(g, (i - 2) * 0.12, 0.3, 0.1)
    blob(p, 0xf4f7ff, 0, 0, 0, 0.12, 0.1, 0.1, 0.5)
    p.visible = false
    return p
  })
  let blow = 0
  return {
    turn: 0,
    y: 1.3,
    gadget: {
      startle: () => (blow = 2.4),
      update({ dt, time, things, done }) {
        blow = Math.max(0, blow - dt)
        const open = [...things.keys()].filter((k) => k.startsWith('aquecedor')).length
        const aim = blow ? 1.9 : done.has('caldeira') ? 0.2 : -1.9 + open * 0.42
        needle.rotation.z = -ease(-needle.rotation.z, aim, dt * 5) + Math.sin(time * 34) * 0.012
        steam.forEach((p, i) => {
          p.visible = blow > 0
          const age = (time * 0.9 + i * 0.21) % 1
          p.position.y = 0.25 + age * 0.9
          p.scale.setScalar(0.5 + age * 1.6)
        })
      },
    },
  }
}

/** Um aquecedor de ferro com uma válvula. Aberto, esquenta e solta vapor. */
function radiator(g: THREE.Group, o: Thing): Prop {
  for (let i = 0; i < 6; i++) g.add(part(box(0.09, 0.62, 0.13), paint(0xcfc5c4, 0.05), [-0.3 + i * 0.12, 0.42, 0]))
  g.add(part(box(0.76, 0.05, 0.08), paint(0xb5abaa), [0, 0.16, 0]), part(box(0.76, 0.05, 0.08), paint(0xb5abaa), [0, 0.68, 0]), part(tube(0.025, 0.025, 0.2, 6), iron(), [0.44, 0.16, 0], [0, 0, Math.PI / 2]))
  for (const x of [-0.3, 0.3]) g.add(part(box(0.05, 0.12, 0.08), iron(), [x, 0.06, 0]))
  const valve = moving(g, 0.44, 0.68, 0.03)
  valve.add(part(new THREE.TorusGeometry(0.07, 0.018, 4, 9), paint(0xe0533d, 0.5)), part(box(0.13, 0.016, 0.016), paint(0xe0533d, 0.5)), part(box(0.016, 0.13, 0.016), paint(0xe0533d, 0.5)))
  const heat = moving(g)
  for (let i = 0; i < 5; i++) heat.add(part(box(0.02, 0.5, 0.02), paint(0xff7a3c, 1), [-0.24 + i * 0.12, 0.42, 0.062]))
  const puff = moving(g, 0, 0.8, 0.02)
  blob(puff, 0xf4f7ff, 0, 0, 0, 0.11, 0.07, 0.07, 0.5)
  let turn = 0
  return {
    y: 0,
    gadget: {
      update({ dt, time, things }) {
        const on = things.has(o.id)
        turn = ease(turn, on ? 4 : 0, dt * 4)
        valve.rotation.z = turn
        heat.visible = puff.visible = on
        const age = (time * 0.7 + o.x) % 1
        puff.position.y = 0.76 + age * 0.5
        puff.position.x = Math.sin(time + o.z) * 0.12
        puff.scale.setScalar(0.4 + Math.sin(age * Math.PI) * 0.9)
      },
    },
  }
}

const clues: PlotLook['clues'] = {
  comanda(g) {
    g.rotation.y = 0.3
    g.add(part(box(0.24, 0.014, 0.34), pale(), [0, 0.0, 0]), part(box(0.2, 0.01, 0.29), bone(), [0, 0.012, 0.01]), part(box(0.1, 0.03, 0.04), gold(), [0, 0.02, -0.14]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.15 - (i % 2) * 0.04, 0.006, 0.012), ink(), [-0.01, 0.02, -0.07 + i * 0.045]))
    blob(g, 0xb9402f, 0.06, 0.018, 0.12, 0.035, 0.005, 0.03) // molho, provavelmente
  },
  'aviso-porta'(g) {
    const tag = lettering('Não perturbe\nAINDA', 0.24, 0.3, { back: '#3f7fb0', front: '#ffffff' })
    tag.position.set(0, -0.06, 0.014)
    g.rotation.z = 0.1
    g.add(part(box(0.26, 0.42, 0.02), paint(0x2f5f86, 0.2)), tag, part(tube(0.07, 0.07, 0.024, 12), ink(), [0, 0.15, 0], [Math.PI / 2, 0, 0]), part(tube(0.02, 0.02, 0.06, 6), gold(), [0, 0.19, 0.01], [Math.PI / 2, 0, 0]))
  },
  'quadro-torto'(g) {
    const frame = pictureFrame('quadro-montanha', 0.62)
    frame.rotation.z = -0.32
    frame.position.set(-0.05, 0.05, 0.03)
    g.add(frame, note(0.24, 0.3, 4, [0.26, -0.26, 0.02], 0.15))
  },
  'chave-extra'(g) {
    g.rotation.y = -0.5
    g.add(part(new THREE.TorusGeometry(0.055, 0.015, 5, 9), gold(), [-0.12, 0, 0], [Math.PI / 2, 0, 0]), part(tube(0.013, 0.013, 0.2, 6), gold(), [0.03, 0, 0], [0, 0, Math.PI / 2]))
    for (const x of [0.08, 0.12]) g.add(part(box(0.018, 0.012, 0.05), gold(), [x, 0, 0.03]))
    // O chaveiro é maior que a chave, para ninguém levar para casa. Levaram.
    const tag = lettering('203', 0.26, 0.17, { back: '#b23350', front: '#f1e6cf' })
    tag.position.set(-0.33, 0.0, 0.02)
    tag.rotation.set(-Math.PI / 2, 0, 0.2)
    g.add(part(box(0.28, 0.02, 0.19), dark(), [-0.33, -0.015, 0.02], [0, 0.2, 0]), tag)
  },
  bolso(g) {
    const cloth = paint(0x3f5a78, 0.12)
    g.add(part(box(0.34, 0.16, 0.06), cloth, [0, 0.16, 0]), part(box(0.36, 0.04, 0.07), dark(), [0, 0.24, 0]))
    for (const s of [-1, 1]) g.add(part(box(0.155, 0.66, 0.06), cloth, [s * 0.09, -0.24, 0], [0, 0, s * 0.03]), part(box(0.02, 0.12, 0.02), pale(), [s * 0.12, 0.29, 0.02]))
    g.add(part(box(0.11, 0.1, 0.03), paint(0x2c4158, 0.12), [0.09, 0.08, 0.035]), part(box(0.09, 0.14, 0.012), bone(), [0.09, 0.15, 0.03], [0, 0, 0.15]))
  },
  'etiqueta-roupa'(g) {
    g.rotation.y = 0 // no varal, vira para quem entra
    g.add(part(box(0.32, 0.4, 0.02), paint(0xe79ab0, 0.15), [0, 0, 0]), part(box(0.17, 0.22, 0.012), bone(), [0.03, -0.05, 0.02], [0, 0, -0.08]))
    for (const s of [-1, 1]) g.add(part(box(0.13, 0.16, 0.02), paint(0xe79ab0, 0.15), [s * 0.2, 0.12, 0], [0, 0, s * 0.5]), part(box(0.03, 0.08, 0.04), pale(), [s * 0.12, 0.21, 0]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.11 - i * 0.02, 0.01, 0.01), ink(), [0.03, 0 - i * 0.045, 0.028], [0, 0, -0.08]))
    for (const o of g.children) o.position.z -= 0.09 // encosta no lençol
  },
}

export const checkout: PlotLook = {
  start: 'comeco-checkout',
  letter: { from: 'do vapor da caldeira', after: 'a água esquentar' },
  carry: { tray: { name: 'a bandeja', serving: 'jantar' } },
  verbs: { hospede: 'Entregar o jantar' },
  props: { telefone: telephone, montagem: counterTray, hospede: sleeper, plaquinha: hook, campainha: buzzer, enfeite: decor, lavadora: washer, caldeira: gauge, aquecedor: radiator },
  panels: {
    telefone: { title: 'O pedido', text: 'Só daqui se ouve o hóspede. Conte o quarto e cada item para quem está na bancada da cozinha.', leave: 'Desligar' },
    montagem: { title: 'A bancada', text: 'Monte a bandeja com o que a pessoa do telefone disser. Ela não vê os desenhos.', leave: 'Largar tudo' },
    lavadora: { title: 'A máquina', text: 'Só daqui se vê esta meia. Grite como ela é, até achar quem está com a outra igual.', leave: 'Fechar a máquina' },
    caldeira: { title: 'O ponteiro da caldeira', text: 'Só daqui se vê a pressão. Mande abrir e fechar os aquecedores até ela parar no verde. No vermelho, apita.', leave: 'Sair da frente' },
  },
  clues,
}
