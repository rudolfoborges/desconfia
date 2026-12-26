import * as THREE from 'three'
import type { HouseView } from './house'
import { crime } from './mansion-crime'
import { dinner } from './mansion-dinner'
import { box, color, paint, part, tube } from './models'
import type { Scenery } from './scenarios'
import { raise, type Room } from './shell'
import { surface, tiledBox } from './surfaces'

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2] // giro de um quadro pendurado em cada parede

function rooms(): Room[] {
  const wood = surface('piso')
  const tiles = surface('piso-azulejo', { tint: 0x9a8b98 })
  const hall = { paper: surface('papel-hall'), floor: wood, tile: 2.6, panel: true, beams: true }
  const library = { ...hall, paper: surface('papel-biblioteca') }
  const bedroom = { ...hall, paper: surface('papel-quarto') }
  const wet = { paper: surface('papel-cozinha', { tint: 0x8f9a92 }), floor: tiles, tile: 2.4 }
  return [
    { f: 0, x1: 0, z1: 0, x2: 12, z2: 10, ...hall },
    { f: 0, x1: 12, z1: 0, x2: 24, z2: 10, ...library },
    { f: 0, x1: 0, z1: 10, x2: 24, z2: 13, ...hall },
    { f: 0, x1: 0, z1: 13, x2: 11, z2: 20, ...bedroom },
    { f: 0, x1: 11, z1: 13, x2: 24, z2: 20, ...wet, beams: true },
    { f: 1, x1: 0, z1: 0, x2: 24, z2: 4, ...hall },
    { f: 1, x1: 0, z1: 4, x2: 8, z2: 13, ...bedroom },
    { f: 1, x1: 8, z1: 4, x2: 13, z2: 13, ...wet },
    { f: 1, x1: 13, z1: 4, x2: 24, z2: 13, ...library },
    { f: 2, x1: 8, z1: 0, x2: 24, z2: 10, paper: surface('parede-sotao'), floor: wood, tile: 2.6, beams: true },
    { f: -1, x1: 6, z1: 8, x2: 24, z2: 20, paper: surface('parede-porao'), floor: surface('piso-pedra'), tile: 3, beams: true },
  ]
}

function picture(view: HouseView, f: number, name: string, x: number, y: number, z: number, turn: number, size = 1.1) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  g.add(part(box(size + 0.18, size + 0.18, 0.07), paint(color.mustard, 0.08)), part(new THREE.PlaneGeometry(size, size), surface(name, { repeat: false }), [0, 0, 0.04]))
  g.rotation.z = (x % 1) * 0.08 - 0.03 // nenhum quadro está reto
  view.add(f, g)
}

/** Janela com lua. `broken` é por onde alguém costuma entrar. */
function moonWindow(view: HouseView, f: number, x: number, z: number, turn: number, { broken = false, curtain = false } = {}) {
  const g = new THREE.Group()
  g.position.set(x, 1.75, z)
  g.rotation.y = turn
  const wood = paint(color.woodDark)
  g.add(part(new THREE.PlaneGeometry(1.1, 1.7), paint(0x3b3a78, 0.7)), part(new THREE.CircleGeometry(0.2, 8), paint(color.bone, 0.9), [0.15, 0.4, 0.01]))
  for (const px of broken ? [-0.55, 0.55] : [-0.55, 0, 0.55]) g.add(part(box(0.06, 1.76, 0.05), wood, [px, 0, 0.02]))
  for (const py of broken ? [-0.85, 0.85] : [-0.85, 0.05, 0.85]) g.add(part(box(1.16, 0.06, 0.05), wood, [0, py, 0.02]))
  if (broken) {
    // Folhas abertas, pedaços de vidro e a marca de uma bota no parapeito.
    for (const s of [-1, 1]) g.add(part(box(0.55, 1.66, 0.05), paint(color.woodLight), [s * 0.8, 0, 0.17], [0, s * 0.6, 0]))
    for (const [px, r] of [[-0.3, 0.4], [0.05, 1.3], [0.34, 2.2]]) g.add(part(new THREE.ConeGeometry(0.09, 0.05, 3), paint(0x8f93d8, 0.4), [px, -1.72, 0.3 + (r % 0.4)], [0, r, 0]))
    g.add(part(box(0.2, 0.03, 0.12), paint(0x160d1c), [0.1, -0.8, 0.08], [0, 0.5, 0]))
  }
  if (curtain) {
    for (const px of [-0.75, -0.5, 0.5, 0.75]) g.add(part(tube(0.1, 0.17, 2.6, 5), paint(color.wine), [px, -0.39, 0.15]))
    g.add(part(tube(0.03, 0.03, 2, 5), paint(color.mustard), [0, 0.95, 0.15], [0, 0, Math.PI / 2]))
  }
  view.add(f, g)
}

/** Porta de serviço, por onde só o dono da casa entra. */
function backDoor(view: HouseView, f: number, x: number, z: number, turn: number, tint = color.woodLight) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = turn
  g.add(part(box(1.2, 2.2, 0.08), paint(tint), [0, 1.1, 0]), part(new THREE.IcosahedronGeometry(0.06, 0), paint(color.mustard), [0.42, 1.05, 0.07]))
  for (const y of [0.6, 1.6]) g.add(part(box(0.86, 0.72, 0.03), paint(color.wood), [0, y, 0.045]))
  for (const s of [-1, 1]) g.add(part(box(0.1, 2.3, 0.12), paint(color.woodDark), [s * 0.65, 1.15, 0]))
  g.add(part(box(1.4, 0.1, 0.12), paint(color.woodDark), [0, 2.28, 0]))
  view.add(f, g)
}

function rug(view: HouseView, f: number, x: number, z: number, w: number, d: number) {
  const mesh = part(new THREE.PlaneGeometry(w, d), surface('tapete'), [x, 0.012, z], [-Math.PI / 2, 0, 0])
  const uv = (mesh.geometry as THREE.BufferGeometry).attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.7, (uv.getY(i) * d) / 1.7)
  view.add(f, mesh)
}

function ground(view: HouseView) {
  rug(view, 0, 12, 11.4, 22.6, 1.5)
  rug(view, 0, 7.2, 6.4, 4.2, 3.2)
  rug(view, 0, 20.2, 4.6, 3.4, 3)
  rug(view, 0, 5.5, 16.4, 6.4, 3.4)
  picture(view, 0, 'retrato-condessa', 3, 1.95, 0.2, N, 1.25)
  picture(view, 0, 'retrato-mordomo', 11.8, 1.9, 8.8, E, 1.05)
  picture(view, 0, 'retrato-general', 7.4, 1.9, 12.8, S, 1.2)
  picture(view, 0, 'retrato-condessa', 17, 1.9, 12.8, S, 1.05)
  picture(view, 0, 'poema', 14.6, 1.8, 9.8, S, 1.3)
  picture(view, 0, 'retrato-general', 0.2, 1.95, 14.4, W, 0.95)
  picture(view, 0, 'retrato-mordomo', 8.2, 2.05, 13.2, N, 1.1)
  moonWindow(view, 0, 0.17, 3, W, { curtain: true })
  moonWindow(view, 0, 3, 19.82, S)
  moonWindow(view, 0, 14.4, 19.82, S)
  for (const [x, turn] of [[0.2, W], [23.8, E]]) backDoor(view, 0, x, 11.4, turn)
  backDoor(view, 0, 23.8, 15.6, E, 0x5d6f58)

  // Panelas penduradas em cima da bancada
  const bar = part(tube(0.02, 0.02, 2.4, 5), paint(color.iron), [16, 2.35, 16.1], [0, 0, Math.PI / 2])
  view.add(0, bar)
  ;[0.16, 0.22, 0.13, 0.19].forEach((r, i) => {
    const x = 15.2 + i * 0.55
    view.add(0, part(tube(r, r * 0.8, 0.14, 9), paint(i % 2 ? 0x8a5a34 : color.iron), [x, 1.98, 16.1]), part(box(0.03, 0.34, 0.03), paint(color.iron), [x, 2.2, 16.1]))
  })
  // Lenha ao lado da lareira
  for (const [y, z] of [[0.09, 4.6], [0.09, 4.8], [0.25, 4.7]]) view.add(0, part(tube(0.09, 0.09, 0.5, 6), paint(color.woodLight), [0.45, y, z], [0, 0, Math.PI / 2]))
}

function upstairs(view: HouseView) {
  rug(view, 1, 5.3, 3, 9.6, 1.4)
  rug(view, 1, 17.8, 3, 11, 1.4)
  rug(view, 1, 4.4, 8.4, 3, 3.6)
  rug(view, 1, 18.8, 7, 5.4, 1.8)
  picture(view, 1, 'retrato-general', 2, 1.95, 0.2, N, 1.3)
  picture(view, 1, 'retrato-mordomo', 5.4, 1.95, 0.2, N, 1.1)
  picture(view, 1, 'retrato-condessa', 13.6, 1.95, 0.2, N, 1.25)
  picture(view, 1, 'retrato-general', 14.2, 1.9, 3.8, S, 1)
  picture(view, 1, 'retrato-condessa', 7.8, 1.95, 9.4, E, 1.4)
  picture(view, 1, 'retrato-general', 13.2, 1.95, 8.8, W, 1.4)
  moonWindow(view, 1, 0.17, 2.7, W, { broken: true })
  moonWindow(view, 1, 3.6, 12.82, S, { curtain: true })
  moonWindow(view, 1, 9.4, 12.82, S)
  moonWindow(view, 1, 22.6, 12.82, S, { broken: true })
  moonWindow(view, 1, 23.82, 4.9, E)
  // O travesseiro de penas do general tem um alvo pintado.
  for (const [r, c] of [[0.3, color.bone], [0.2, color.wine], [0.1, color.bone]] as const) view.add(1, part(tube(r, r, 0.05, 12), paint(c), [16.4, 1.8, 12.79 + r * 0.06], [Math.PI / 2, 0, 0]))
}

function attic(view: HouseView) {
  // O telhado desce de um lado só, longe da escada.
  const slope = Math.hypot(2.5, 1.2)
  view.add(2, part(tiledBox(16, 0.06, slope, 2.2), surface('parede-sotao'), [16, 2.6, 8.75], [Math.atan2(1.2, 2.5), 0, 0]))
  for (let x = 9; x < 24; x += 2) view.add(2, part(box(0.16, 0.14, slope), paint(color.woodDark), [x, 2.54, 8.72], [Math.atan2(1.2, 2.5), 0, 0]))
  rug(view, 2, 15.5, 6.2, 4, 2.6)
  picture(view, 2, 'retrato-mordomo', 14, 0.62, 0.32, N, 0.95)
  picture(view, 2, 'retrato-condessa', 23.6, 0.62, 6, E, 0.95)
  moonWindow(view, 2, 23.82, 3.2, E)
  // O baú de viagem em que ele tira a soneca
  view.add(2, part(box(0.7, 2, 1.3), paint(color.wood), [8.5, 1, 8.5]), part(box(0.05, 1.8, 1.1), paint(0x160d1c), [8.87, 1, 8.5]), part(box(0.6, 1.9, 0.08), paint(color.woodLight), [9.05, 1, 9.3], [0, 0.5, 0]))
  // Teias nos cantos
  for (const [x, z, turn] of [[8.4, 0.4, Math.PI / 4], [23.6, 0.4, -Math.PI / 4], [23.6, 6.9, -2.4]]) {
    for (let i = 1; i < 4; i++) view.add(2, part(new THREE.TorusGeometry(i * 0.22, 0.006, 3, 6, Math.PI / 2), paint(0x9a93a8), [x, 3.1, z], [0, turn, Math.PI]))
  }
}

function cellar(view: HouseView) {
  // O buraco na parede por onde ele sobe
  view.add(-1, part(new THREE.CircleGeometry(0.95, 9), paint(0x0d0812), [22.75, 1, 8.17]))
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    view.add(-1, part(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.05, 0), paint(0x4c4760), [22.75 + Math.cos(a) * 1, 1 + Math.sin(a) * 1, 8.22]))
  }
  for (const [x, z] of [[22.2, 8.7], [23.4, 8.6], [22.9, 9.1]]) view.add(-1, part(new THREE.IcosahedronGeometry(0.14, 0), paint(0x4c4760), [x, 0.08, z]))
  // Canos da caldeira até os quadros de luz
  view.add(-1, part(tube(0.05, 0.05, 17, 6), paint(0x6e4436), [15, 2.95, 9.4], [0, 0, Math.PI / 2]), part(tube(0.05, 0.05, 9, 6), paint(0x6e4436), [7, 2.9, 14], [Math.PI / 2, 0, 0]))
  view.add(-1, part(tube(0.05, 0.05, 1.4, 6), paint(0x6e4436), [23.72, 2.55, 10.6]))
  for (const [x, z] of [[7.2, 19.2], [7.9, 19.4], [7.4, 18.6]]) view.add(-1, part(box(0.5, 0.42, 0.5), paint(color.woodLight), [x, 0.21, z], [0, x, 0]))
}

export const mansion: Scenery = {
  plots: { crime, jantar: dinner },
  dress(view) {
    raise(view.house, rooms(), view.add)
    ground(view)
    upstairs(view)
    attic(view)
    cellar(view)
    view.lamp(0, 6.4, 5.8, 20)
    view.lamp(0, 19.2, 5, 20)
    view.lamp(0, 6, 11.4, 11)
    view.lamp(0, 18, 11.4, 11)
    view.lamp(0, 5.5, 16.4, 18)
    view.lamp(0, 18.2, 16.6, 18, { bare: true })
    view.lamp(1, 4, 2, 12)
    view.lamp(1, 15, 2, 12)
    view.lamp(1, 4.2, 8.6, 17)
    view.lamp(1, 10.5, 8, 14, { bare: true })
    view.lamp(1, 18.4, 7.4, 18)
    view.lamp(2, 12, 4, 13, { bare: true, late: true })
    view.lamp(2, 19.5, 4.2, 13, { bare: true, late: true })
    view.lamp(-1, 9.9, 13, 13, { bare: true, late: true })
    view.lamp(-1, 16, 11, 13, { bare: true, late: true })
    view.lamp(-1, 20, 15.5, 13, { bare: true, late: true })
  },
  // Para onde se olha de dentro de cada armário e esconderijo, a altura dos olhos e quanto eles avançam.
  nooks: {
    'armario-1': { yaw: W }, 'armario-2': { yaw: E }, 'armario-3': { yaw: 0 }, 'armario-4': { yaw: E }, 'armario-5': { yaw: W },
    'armario-6': { yaw: W }, 'armario-7': { yaw: E },
    'mesa-hall': { yaw: 0, y: 0.5, room: 'hall' }, cortina: { yaw: E, y: 1.45, ahead: 0.32, room: 'hall' }, sofa: { yaw: 0, y: 0.98, room: 'hall' },
    'mesa-biblioteca': { yaw: S, y: 0.5, room: 'biblioteca' }, bau: { yaw: 0, y: 0.72, ahead: 0.05, room: 'corredor' }, 'mesa-jantar': { yaw: 0, y: 0.5, room: 'jantar' },
    despensa: { yaw: 0, y: 1.45, ahead: 0.1, room: 'cozinha' }, cama: { yaw: E, y: 0.22, ahead: 0.05, room: 'condessa' }, banheira: { yaw: 0, y: 0.78, room: 'banheiro' },
    armadura: { yaw: E, y: 1.5, ahead: 0.05, room: 'general' }, manequins: { yaw: S, y: 1.45, ahead: 0.05, room: 'sotao' }, barril: { yaw: 0, y: 1.08, room: 'porao' },
  },
  rooms: {
    hall: 'Hall', biblioteca: 'Biblioteca', corredor: 'Corredor', jantar: 'Sala de jantar', cozinha: 'Cozinha',
    condessa: 'Quarto da condessa', banheiro: 'Banheiro', general: 'Quarto do general', sotao: 'Sótão', porao: 'Porão',
  },
  places: [
    { f: 0, x: 6, z: 5.5, name: 'Hall' }, { f: 0, x: 18, z: 5.5, name: 'Biblioteca' }, { f: 0, x: 12, z: 11.5, name: 'Corredor' },
    { f: 0, x: 5.5, z: 16.5, name: 'Jantar' }, { f: 0, x: 16.5, z: 15.5, name: 'Cozinha' },
    { f: 1, x: 4, z: 2, name: 'Galeria' }, { f: 1, x: 4, z: 8.5, name: 'Condessa' }, { f: 1, x: 10.5, z: 8.5, name: 'Banho' }, { f: 1, x: 18.5, z: 8.5, name: 'General' },
  ],
  noises: {
    corredor: 'Uma porta bateu no corredor!', lareira: 'Tem algo caindo na lareira do hall!', escada: 'A escada rangeu lá em cima!',
    cozinha: 'Panelas no chão da cozinha!', janela: 'Uma janela se abriu no quarto do general!', porao: 'Correntes no porão!',
    sotao: 'Arrastaram um baú no sótão!',
  },
  lobby: {
    camera: [6.4, 1.35, 3.4],
    look: [4.7, 0.95, 7.6],
    // Do meio para as pontas, para ninguém tapar ninguém.
    seats: [[5.14, 7.85], [4.16, 7.56], [6.08, 8.34], [3.13, 7.25], [7.01, 8.5], [2.06, 6.93]],
  },
}
