import * as THREE from 'three'
import { backDoor, E, moonWindow, N, picture, rug, S, W } from './decor'
import { checkout } from './hotel-checkout'
import { inspector } from './hotel-inspector'
import { wedding } from './hotel-wedding'
import { yeti } from './hotel-yeti'
import type { HouseView } from './house'
import { box, color, paint, part, tube } from './models'
import { blob, lettering } from './props'
import type { Scenery } from './scenarios'
import { raise, type Room } from './shell'
import { surface } from './surfaces'

// A cara do hotel na neve. A planta vem do servidor, de hotel_house.go.

const WIDE = 26 / 6 // a largura de um quarto

function rooms(): Room[] {
  const wood = surface('piso', { tint: 0xd8b28c })
  const tiles = surface('piso-azulejo', { tint: 0xa6a2ac })
  const carpet = surface('carpete')
  const lobby = { paper: surface('papel-recepcao'), floor: wood, tile: 2.6, panel: true, beams: true }
  const logs = { paper: surface('parede-toras'), floor: wood, tile: 2.6, beams: true }
  const wet = { paper: surface('papel-cozinha', { tint: 0x9aa4ac }), floor: tiles, tile: 2.4 }
  const service = { paper: surface('parede-servico', { tint: 0xa9a4a8 }), floor: surface('piso-pedra'), tile: 3 }
  const hall = (f: number): Room => ({ f, x1: 0, z1: 0, x2: 26, z2: 4.2, paper: lobby.paper, floor: carpet, tile: 2, panel: true })
  const bedrooms = (f: number) => Array.from({ length: 6 }, (_, i): Room =>
    ({ f, x1: i * WIDE, z1: 4.2, x2: (i + 1) * WIDE, z2: 10, paper: surface('papel-hospede'), floor: wood, tile: 2.6, panel: true }))
  return [
    { f: 0, x1: 0, z1: 0, x2: 20, z2: 8.5, ...lobby },
    { f: 0, x1: 20, z1: 0, x2: 26, z2: 8.5, ...logs },
    { f: 0, x1: 0, z1: 8.5, x2: 13, z2: 16, ...lobby, paper: surface('papel-restaurante') },
    { f: 0, x1: 13, z1: 8.5, x2: 18.6, z2: 16, ...wet, beams: true },
    { f: 0, x1: 18.6, z1: 8.5, x2: 26, z2: 16, ...wet, paper: surface('parede-servico', { tint: 0xc9c2c6 }) },
    hall(1), ...bedrooms(1), hall(2), ...bedrooms(2),
    { f: -1, x1: 6, z1: 0, x2: 26, z2: 5.5, ...service, beams: true },
    { f: -1, x1: 6, z1: 5.5, x2: 16, z2: 16, ...service },
    { f: -1, x1: 16, z1: 5.5, x2: 26, z2: 12, ...service, beams: true },
    { f: -1, x1: 16, z1: 12, x2: 26, z2: 16, ...service },
  ]
}

const snow = 0xf4f7ff

/** A janela da mansão, com neve no parapeito e uns pingentes de gelo. */
function snowWindow(view: HouseView, f: number, x: number, z: number, turn: number, options: Parameters<typeof moonWindow>[5] = {}) {
  moonWindow(view, f, x, z, turn, options)
  const g = new THREE.Group()
  g.position.set(x, 1.75, z)
  g.rotation.y = turn
  for (let i = 0; i < 5; i++) blob(g, snow, -0.44 + i * 0.22, -0.82 + (i % 2) * 0.03, 0.07, 0.15, 0.09 + (i % 3) * 0.03, 0.09, 0.3)
  for (const [dx, dy] of [[-0.36, 0.3], [-0.12, -0.2], [0.3, -0.35], [0.05, 0.6], [0.42, 0.2]]) g.add(part(new THREE.OctahedronGeometry(0.03), paint(snow, 0.9), [dx, dy, 0.02]))
  if (options.broken) for (let i = 0; i < 5; i++) blob(g, snow, -0.5 + i * 0.25, -1.72, 0.25 + (i % 2) * 0.14, 0.2, 0.05, 0.16, 0.3) // a neve entrou junto
  view.add(f, g)
}

/** Plaquinha de parede. */
function sign(view: HouseView, f: number, text: string, x: number, y: number, z: number, turn: number, w = 0.6, h = 0.24) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  const face = lettering(text, w, h, { back: '#1f3d37', front: '#eab13c' })
  face.position.z = 0.025
  g.add(part(box(w + 0.06, h + 0.06, 0.03), paint(color.mustard, 0.1)), face)
  view.add(f, g)
}

function ground(view: HouseView) {
  rug(view, 0, 8, 3.2, 3.6, 2.4, 'tapete-neve')
  rug(view, 0, 14.5, 5.6, 4.4, 2.8, 'tapete-neve')
  rug(view, 0, 5.7, 12.2, 7, 3.4, 'tapete-neve')
  rug(view, 0, 1.6, 6.6, 2.2, 1.4)
  picture(view, 0, 'quadro-gerente', 5.6, 1.95, 0.2, N, 1.15)
  picture(view, 0, 'quadro-montanha', 10, 1.9, 8.38, S, 1.5)
  picture(view, 0, 'quadro-yeti', 13.4, 1.9, 8.38, S, 1.1)
  picture(view, 0, 'quadro-cozinheira', 10.6, 1.95, 8.68, N, 1.1)
  picture(view, 0, 'quadro-montanha', 2.4, 1.95, 8.68, N, 1.2)
  picture(view, 0, 'quadro-gerente', 9.6, 1.9, 15.82, S, 1.05)
  picture(view, 0, 'quadro-yeti', 24.6, 1.95, 0.2, N, 1)
  sign(view, 0, 'Recepção', 1.4, 2.4, 0.18, N, 0.9, 0.26)
  sign(view, 0, 'Restaurante', 6, 2.5, 8.38, S, 0.9, 0.24)
  sign(view, 0, 'Hoje: fondue\nOntem: fondue', 9.2, 1.75, 8.7, N, 0.8, 0.5)
  sign(view, 0, 'Esqui: por sua\nconta e risco', 19.8, 2.4, 4.9, E, 0.9, 0.3)
  sign(view, 0, 'Lave as mãos.\nJá viu suas mãos?', 13.18, 1.8, 10.4, W, 0.8, 0.36)
  sign(view, 0, 'Serviço', 19.82, 2.45, 15, E, 0.6, 0.2)
  snowWindow(view, 0, 0.17, 4.4, W, { curtain: true })
  snowWindow(view, 0, 0.17, 13.4, W)
  snowWindow(view, 0, 2.6, 15.82, S, { curtain: true })
  snowWindow(view, 0, 16, 15.82, S)
  snowWindow(view, 0, 22.4, 15.82 - 1.9, S)
  sign(view, 0, 'Funcionário do mês:\no freezer', 25.82, 1.9, 10.4, E, 0.9, 0.36)
  picture(view, 0, 'quadro-cozinheira', 20.2, 1.95, 8.68, N, 1.1)
  backDoor(view, 0, 0.2, 6.6, W, 0x8e2740)
  backDoor(view, 0, 25.8, 7.05, E, 0x3f6f8a)
  backDoor(view, 0, 25.8, 12.6, E, 0x5d6f58)
  // A neve entra por baixo das portas da rua.
  for (const [x, z, s] of [[0.35, 6.6, 1], [25.65, 7.05, -1], [25.65, 12.6, -1]]) for (let i = 0; i < 4; i++) blob(view.floorOf(0), snow, x + s * (i % 2) * 0.14, 0.01, z - 0.45 + i * 0.3, 0.24, 0.05, 0.2, 0.3)
  // Panelas de fondue penduradas em cima da bancada
  view.add(0, part(tube(0.02, 0.02, 2.2, 5), paint(color.iron), [15.9, 2.35, 13.4], [0, 0, Math.PI / 2]))
  ;[0.16, 0.2, 0.14, 0.18].forEach((r, i) => {
    const x = 15.1 + i * 0.52
    view.add(0, part(tube(r, r * 0.75, 0.16, 9), paint(i % 2 ? 0xb23350 : 0x8a5a34), [x, 1.98, 13.4]), part(box(0.03, 0.32, 0.03), paint(color.iron), [x, 2.2, 13.4]))
  })
}

function bedrooms(view: HouseView, f: number) {
  for (let n = 1; n <= 6; n++) {
    const x = (n - 1) * WIDE
    sign(view, f, String(f * 100 + n), x + 1.9, 2.42, 4.02, S, 0.42, 0.22)
    rug(view, f, x + 2.1, 6.9, 1.9, 1.3, 'tapete-neve')
    snowWindow(view, f, x + 1.15, 9.82, S, { curtain: n % 3 === 0 })
  }
  sign(view, f, f === 1 ? 'Silêncio: hóspedes\nfingindo dormir' : 'Vista para a neve.\nToda ela.', 9.1, 1.7, 0.18, N, 0.9, 0.42)
  picture(view, f, 'quadro-montanha', f === 1 ? 13 : 14.6, 1.95, 0.2, N, 1.25)
  picture(view, f, 'quadro-gerente', f === 1 ? 2.2 : 1.8, 1.95, 0.2, N, 1.1)
  picture(view, f, 'quadro-yeti', 23.4, 1.95, 0.2, N, 1.15)
  picture(view, f, 'quadro-cozinheira', f === 1 ? 20.4 : 18.6, 1.95, 0.2, N, 1.1)
  snowWindow(view, f, 0.17, f === 1 ? 3 : 1.4, W, { broken: f === 1 })
  snowWindow(view, f, 25.82, f === 1 ? 3.1 : 3.25, E, { broken: f === 2 })
}

function service(view: HouseView) {
  // A porta de entregas, por onde só chega encomenda estranha.
  backDoor(view, -1, 25.8, 2.4, E, 0x6e4436)
  sign(view, -1, 'Lavanderia', 7.6, 2.4, 5.68, N, 0.8, 0.24)
  sign(view, -1, 'Caldeira:\nnão irritar', 15.82, 2.5, 9.3, E, 0.8, 0.34)
  sign(view, -1, 'Depósito', 12.8, 2.3, 0.18, N, 0.7, 0.22)
  // Canos do teto, que juntam a caldeira ao hotel inteiro
  const pipe = paint(0x6e4436)
  view.add(-1, part(tube(0.07, 0.07, 14, 7), pipe, [14, 2.9, 7], [0, 0, Math.PI / 2]), part(tube(0.05, 0.05, 10, 6), pipe, [7.4, 2.85, 10.6], [Math.PI / 2, 0, 0]), part(tube(0.05, 0.05, 6, 6), pipe, [23.4, 2.85, 8.6], [Math.PI / 2, 0, 0]))
  // Uma pilha de toalhas dobradas, em forma de cisne arrependido
  for (let i = 0; i < 4; i++) view.add(-1, part(box(0.5, 0.09, 0.36), paint(i % 2 ? 0xf4f1fa : 0xcfe0ee, 0.12), [6.5, 1 + i * 0.09, 10.4], [0, i * 0.12, 0]))
  // Carvão ao lado da caldeira
  for (let i = 0; i < 9; i++) view.add(-1, part(new THREE.IcosahedronGeometry(0.13 + (i % 3) * 0.04, 0), paint(0x1d1722), [22.6 + (i % 3) * 0.22, 0.1 + Math.floor(i / 6) * 0.17, 6 + Math.floor(i / 3) * 0.22]))
}

const guestRoom = (n: number) => ({ yaw: 0, y: 0.25, ahead: 0.05, room: String(n) })

export const hotel: Scenery = {
  inside: 'no hotel',
  soup: 'a fondue',
  music: 'musica-hotel',
  plots: { checkout, neve: yeti, casamento: wedding, inspetor: inspector },
  panels: { elevador: { title: 'O elevador', text: 'Cabem quatro. Cinco, só se alguém prender a respiração, e não adianta.', leave: 'Ficar neste andar' } },
  dress(view) {
    raise(view.house, rooms(), view.add)
    ground(view)
    bedrooms(view, 1)
    bedrooms(view, 2)
    service(view)
    view.lamp(0, 4.4, 5.6, 17)
    view.lamp(0, 11.4, 5.2, 17)
    view.lamp(0, 17, 4.6, 15)
    view.lamp(0, 23, 4.2, 17)
    view.lamp(0, 5.7, 12.2, 18)
    view.lamp(0, 15.8, 11.3, 16, { bare: true })
    view.lamp(0, 22, 11.6, 16, { bare: true })
    for (const f of [1, 2]) {
      for (const x of [3.4, 12.6, 21.4]) view.lamp(f, x, 3, 12)
      for (let n = 0; n < 6; n++) view.lamp(f, n * WIDE + 2.1, 6.9, 11, { bare: true })
    }
    for (const [x, z] of [[12.8, 3.4], [21, 3.2], [11, 8], [19.4, 9.2], [21, 13.2]]) view.lamp(-1, x, z, 14, { bare: true })
  },
  nooks: {
    'armario-1': { yaw: W }, 'armario-2': { yaw: E }, 'armario-3': { yaw: W }, 'armario-4': { yaw: W },
    'armario-5': { yaw: E }, 'armario-6': { yaw: E }, 'armario-7': { yaw: E }, 'armario-8': { yaw: E },
    balcao: { yaw: S, y: 1.24, room: 'recepcao' }, cortina: { yaw: E, y: 1.45, ahead: 0.32, room: 'recepcao' }, sofa: { yaw: 0, y: 0.98, room: 'recepcao' },
    carrinho: { yaw: 0, y: 1.05, ahead: 0.1, room: 'recepcao' }, 'mesa-recepcao': { yaw: S, y: 0.5, room: 'recepcao' }, casacos: { yaw: S, y: 1.4, ahead: 0.05, room: 'esqui' },
    'mesa-restaurante': { yaw: S, y: 0.5, room: 'restaurante' }, despensa: { yaw: 0, y: 1.45, ahead: 0.1, room: 'cozinha' }, freezer: { yaw: S, y: 1.02, ahead: 0.05, room: 'copa' },
    'cama-102': guestRoom(102), 'cama-105': guestRoom(105), 'cama-201': guestRoom(201), 'cama-204': guestRoom(204), 'cama-206': guestRoom(206),
    malas: { yaw: S, y: 0.8, room: 'deposito' }, lencois: { yaw: 0, y: 1.45, room: 'lavanderia' }, cesto: { yaw: S, y: 1, room: 'lavanderia' }, barril: { yaw: 0, y: 1.08, room: 'caldeira' },
  },
  rooms: {
    recepcao: 'Recepção', restaurante: 'Restaurante', cozinha: 'Cozinha', copa: 'Copa', esqui: 'Sala de esqui',
    deposito: 'Depósito', lavanderia: 'Lavanderia', caldeira: 'Caldeira',
    102: 'Quarto 102', 105: 'Quarto 105', 201: 'Quarto 201', 204: 'Quarto 204', 206: 'Quarto 206',
  },
  places: [
    { f: 0, x: 5, z: 6.8, name: 'Recepção' }, { f: 0, x: 23, z: 5.6, name: 'Esqui' }, { f: 0, x: 5.7, z: 14.2, name: 'Restaurante' }, { f: 0, x: 15.8, z: 11, name: 'Cozinha' }, { f: 0, x: 22, z: 12.4, name: 'Copa' },
    ...[1, 2].flatMap((f) => Array.from({ length: 6 }, (_, i) => ({ f, x: (i + 0.5) * WIDE, z: 6.6, name: String(f * 100 + i + 1) }))),
    { f: -1, x: 14, z: 3.8, name: 'Depósito' }, { f: -1, x: 11, z: 13.4, name: 'Lavanderia' }, { f: -1, x: 20.4, z: 10, name: 'Caldeira' },
  ],
  noises: {
    porta: 'A porta da frente do hotel se abriu!', elevador: 'O elevador chegou sozinho ao térreo!', cozinha: 'Tem alguém na entrada da copa!',
    esqui: 'Botas cheias de neve na sala de esqui!', janela: 'Uma janela quebrou no segundo andar!', quartos: 'Tem alguém entrando pelo primeiro andar!',
    servico: 'Uma encomenda chegou no depósito. Ela anda!',
  },
  lobby: {
    camera: [9.6, 1.4, 6.9],
    look: [9.5, 0.95, 2.6],
    // Do meio para as pontas, na frente da lareira e do elevador.
    seats: [[9.9, 3.1], [8.9, 2.9], [10.9, 3.2], [7.9, 2.7], [11.9, 3.1], [12.8, 2.9]],
  },
}
