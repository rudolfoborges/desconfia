import { piece } from './assets'
import { backDoor, E, moonWindow, N, S, sign, W } from './decor'
import type { HouseView } from './house'
import { discharge } from './hospital-discharge'
import { doctor } from './hospital-doctor'
import { queue } from './hospital-queue'
import { skeleton } from './hospital-furniture'
import { checker, concrete, ward } from './hospital-patterns'
import { box, color, paint, part, tube } from './models'
import { bandagedBear, bigEyes, glove, pot, sportyBall } from './mischief'
import type { Scenery } from './scenarios'
import { raise, type Room } from './shell'
import { zero } from './hospital-zero'

// The look of the abandoned hospital. The plan comes from the server, from hospital_house.go: the front door to -x, the ambulances to +z.

const [WARN, PAPER] = [{ back: '#a8323f', front: '#ffffff' }, { back: '#d9d6c2', front: '#20141f' }]

function rooms(): Room[] {
  const ceiling = paint(0x4d5752)
  const tiled = { ceiling, tall: true, floor: checker('#a9b3a6', '#77857c', '#4a544d'), tile: 2.4 }
  const hall = { ...tiled, paper: ward('#b9c4b4', '#5f8f86', '#4b736c', '#d6b24a') }
  const white = { ...tiled, paper: ward('#c2c9c4', '#9fb0ac', '#74847f', '#5f8f86') }
  const mustard = { ...tiled, paper: ward('#c3bda0', '#a08a4c', '#7d6b38', '#5b3328') }
  const pink = { ...tiled, paper: ward('#c4b3b2', '#94676c', '#74494f', '#d6b24a') }
  const blue = { ...tiled, paper: ward('#a9b8c0', '#5d7c92', '#466173', '#c3cbbf') }
  const bare = { ceiling: paint(0x3b403e), tall: true, paper: concrete('#7f8680'), floor: concrete('#656c67'), tile: 3.2 }
  const office = { ...tiled, paper: ward('#8f7f6a', '#5b3328', '#3a2024', '#d6b24a'), floor: checker('#6f5a48', '#54423a', '#33272a') }
  return [
    { f: 0, x1: 0, z1: 0, x2: 8.5, z2: 14, ...hall },
    { f: 0, x1: 8.5, z1: 0, x2: 15, z2: 5.4, ...pink }, { f: 0, x1: 15, z1: 0, x2: 22, z2: 5.4, ...mustard }, { f: 0, x1: 22, z1: 0, x2: 32, z2: 5.4, ...blue },
    { f: 0, x1: 8.5, z1: 5.4, x2: 32, z2: 8, ...hall }, { f: 0, x1: 8.5, z1: 8, x2: 16.5, z2: 14, ...hall },
    { f: 0, x1: 16.5, z1: 8, x2: 26, z2: 14, ...mustard }, { f: 0, x1: 26, z1: 8, x2: 32, z2: 14, ...bare },
    { f: 1, x1: 0, z1: 0, x2: 8.5, z2: 14, ...white },
    { f: 1, x1: 8.5, z1: 0, x2: 14.1, z2: 5.4, ...blue }, { f: 1, x1: 14.1, z1: 0, x2: 19.7, z2: 5.4, ...pink }, { f: 1, x1: 19.7, z1: 0, x2: 25.3, z2: 5.4, ...mustard }, { f: 1, x1: 25.3, z1: 0, x2: 32, z2: 5.4, ...blue },
    { f: 1, x1: 8.5, z1: 5.4, x2: 32, z2: 8, ...hall }, { f: 1, x1: 8.5, z1: 8, x2: 16.5, z2: 14, ...hall },
    { f: 1, x1: 16.5, z1: 8, x2: 26.5, z2: 14, ...pink }, { f: 1, x1: 26.5, z1: 8, x2: 32, z2: 14, ...hall },
    { f: 2, x1: 4, z1: 0, x2: 14, z2: 8, ...office }, { f: 2, x1: 14, z1: 0, x2: 26, z2: 8, ...white }, { f: 2, x1: 26, z1: 0, x2: 32, z2: 8, ...blue },
    { f: 2, x1: 4, z1: 8, x2: 16.5, z2: 14, ...hall }, { f: 2, x1: 16.5, z1: 8, x2: 32, z2: 14, ...office },
    { f: -1, x1: 4, z1: 0, x2: 18, z2: 8, ...bare }, { f: -1, x1: 18, z1: 0, x2: 32, z2: 8, ...bare }, { f: -1, x1: 4, z1: 8, x2: 16.5, z2: 14, ...bare },
    { f: -1, x1: 16.5, z1: 8, x2: 25.5, z2: 14, ...bare, paper: hall.paper }, { f: -1, x1: 25.5, z1: 8, x2: 32, z2: 14, ...bare, paper: white.paper },
  ]
}

/** The coloured lines on the floor. */
function line(view: HouseView, f: number, tint: number, points: [number, number][]) {
  for (let i = 1; i < points.length; i++) {
    const [[x1, z1], [x2, z2]] = [points[i - 1], points[i]]
    view.add(f, part(box(Math.abs(x2 - x1) + 0.09, 0.004, Math.abs(z2 - z1) + 0.09), paint(tint, 0.08), [(x1 + x2) / 2, 0.002, (z1 + z2) / 2]))
  }
}

/** A bottle on a stick. */
function drip(view: HouseView, f: number, x: number, z: number) {
  const stand = piece('iv-stand')
  stand.position.set(x, 0, z)
  stand.rotation.y = x * 2.3
  view.add(f, stand)
}

/** Pipes along the ceiling, and a drop that fell from one of them. */
function pipes(view: HouseView, f: number, x1: number, x2: number, z: number) {
  view.add(f, part(tube(0.07, 0.07, x2 - x1, 7), paint(0x59625e), [(x1 + x2) / 2, 3.02, z], [0, 0, Math.PI / 2]), part(tube(0.04, 0.04, x2 - x1, 6), paint(0x7d4a2c), [(x1 + x2) / 2, 3.08, z + 0.18], [0, 0, Math.PI / 2]))
  for (let x = x1 + 1.5; x < x2; x += 4) view.add(f, part(box(0.05, 0.2, 0.36), paint(color.iron), [x, 3.1, z + 0.08]))
}

/** The top of the seat, in the waiting room. */
const SEAT = 0.39

function seated(view: HouseView, x: number, z: number, turn: number, pose: Parameters<typeof skeleton>[0]) {
  const g = skeleton(pose)
  g.position.set(x, SEAT, z)
  g.rotation.y = turn
  view.add(0, g)
}

function groundFloor(view: HouseView) {
  seated(view, 1.75, 6.72, 0, 'reading')
  seated(view, 2.45, 6.72, 0, 'asleep')
  seated(view, 4.55, 6.72, 0, 'fed-up')
  seated(view, 5.25, 6.72, 0, 'raised')
  seated(view, 2.45, 4.72, 0, 'fed-up')
  seated(view, 0.46, 11.6, W, 'asleep')
  sign(view, 0, 'Hospital\nSanta Paciência', 4.3, 2.55, 0.18, N, 2.2, 0.62)
  sign(view, 0, 'Senha atual: 3', 0.18, 2.55, 5.4, W, 1.2, 0.34, WARN)
  sign(view, 0, 'Tempo de espera:\n32 anos', 0.18, 2.3, 6.9, W, 1.2, 0.42, PAPER)
  sign(view, 0, 'Silêncio.\nEles estão esperando.', 5.6, 2.35, 13.82, S, 1.3, 0.44)
  sign(view, 0, 'Triagem', 9.4, 2.62, 5.58, N, 0.8, 0.24)
  sign(view, 0, 'Farmácia', 18.4, 2.62, 5.58, N, 0.8, 0.24)
  sign(view, 0, 'Raio X', 25.7, 2.62, 5.58, N, 0.7, 0.24)
  sign(view, 0, 'Refeitório', 20.4, 2.62, 7.82, S, 0.9, 0.24)
  sign(view, 0, 'Ambulâncias', 29.4, 2.62, 7.82, S, 1, 0.24)
  sign(view, 0, 'Dói?\nMuito: sente-se.\nPouco: sente-se.', 14.82, 1.95, 2.4, E, 1, 0.62, PAPER)
  sign(view, 0, 'Genérico, original\ne parecido', 18.4, 2.72, 0.18, N, 1.5, 0.4)
  sign(view, 0, 'Ele vê tudo.\nE comenta.', 27.4, 2.6, 0.18, N, 1.1, 0.42)
  sign(view, 0, 'Subsolo:\nsó com alta', 14.82, 2.6, 10.9, W, 0.8, 0.34, WARN)
  sign(view, 0, 'Vaga de ambulância.\nNão buzine.', 26.18, 2.45, 9.4, W, 1.1, 0.4, WARN)
  for (const x of [2.2, 7]) moonWindow(view, 0, x, 13.83, S)
  moonWindow(view, 0, 0.17, 1.4, W)
  moonWindow(view, 0, 12.8, 0.17, N)
  for (const x of [19.4, 22.2]) moonWindow(view, 0, x, 13.83, S)
  moonWindow(view, 0, 24, 0.17, N)
  backDoor(view, 0, 0.2, 8.4, W, 0x5f8f86)
  // The garage door, with the ambulance inside
  for (let i = 0; i < 11; i++) view.add(0, part(box(3, 0.22, 0.06), paint(i % 2 ? 0x59625e : 0x6d7772), [30.2, 0.13 + i * 0.24, 13.82]))
  backDoor(view, 0, 27.95, 13.8, S, 0x59625e)
  line(view, 0, 0xd6b24a, [[7.4, 6.6], [23.7, 6.6], [23.7, 4.6]])
  line(view, 0, 0x4f8fae, [[7.4, 6.8], [18.1, 6.8], [18.1, 9.2]])
  line(view, 0, 0xa8323f, [[27, 6.4], [30, 6.4], [30, 7.4], [27, 7.4], [27, 6.4]])
  drip(view, 0, 11.9, 0.5)
  drip(view, 0, 25.2, 7.5)
  pipes(view, 0, 8.7, 31.8, 5.8)
}

function wards(view: HouseView) {
  for (const [n, x] of [[1, 11], [2, 16.4], [3, 22.2], [4, 28.8]]) sign(view, 1, String(n), x + 1.05, 2.0, 5.58, N, 0.34, 0.34, { back: '#c3cbbf', front: '#1f3d37' })
  for (const [n, z] of [[5, 1.5], [6, 4.2], [7, 9.7], [8, 12.4]]) sign(view, 1, String(n), 0.18, 1.75, z, W, 0.3, 0.3, { back: '#c3cbbf', front: '#1f3d37' })
  sign(view, 1, 'Visitas: das 15h\nàs 15h05', 8.32, 2.45, 4.4, E, 1.1, 0.42, PAPER)
  sign(view, 1, 'Enfermaria', 8.68, 2.62, 6.7, W, 0.9, 0.24)
  sign(view, 1, 'Fisioterapia', 21, 2.62, 7.82, S, 1, 0.24)
  sign(view, 1, 'Corra só se for\npara a esteira', 21.4, 2.5, 13.82, S, 1.3, 0.44)
  sign(view, 1, 'Ala fechada.\nFechada mesmo.', 9.82, 2.62, 10.9, E, 0.9, 0.36, WARN)
  sign(view, 1, 'Elevador: use a escada.\nEscada: use o elevador.', 28.9, 2.45, 13.82, S, 1.7, 0.44)
  sign(view, 1, 'Lave as mãos.\nAs suas.', 12.9, 1.85, 13.82, S, 0.9, 0.4, PAPER)
  for (const z of [2.75, 6.7, 11]) moonWindow(view, 1, 0.17, z, W)
  for (const x of [12, 16.86, 23.05, 28.7]) moonWindow(view, 1, x, 0.17, N, { curtain: x > 20 })
  for (const x of [18.8, 24.4]) moonWindow(view, 1, x, 13.83, S)
  line(view, 1, 0xd6b24a, [[8.8, 6.7], [31, 6.7]])
  drip(view, 1, 9.6, 1.2)
  drip(view, 1, 3, 8.8)
  drip(view, 1, 26.2, 1.1)
  pipes(view, 1, 8.7, 31.8, 5.8)
}

function lockedFloor(view: HouseView) {
  sign(view, 2, 'Diretoria', 5.4, 2.62, 8.18, N, 0.9, 0.24)
  sign(view, 2, 'Centro cirúrgico.\nEntre com fome.', 18, 2.5, 8.18, N, 1.2, 0.44)
  sign(view, 2, 'Só 1 cirurgião\npor vez, por favor', 24, 2.4, 0.18, N, 1.2, 0.44, PAPER)
  sign(view, 2, 'O que sobrar,\ndevolva', 25.82, 2.4, 2, E, 1, 0.4, WARN)
  sign(view, 2, 'Metas de 1994:\n1. sobreviver', 4.18, 2.1, 1.6, W, 1, 0.42, PAPER)
  sign(view, 2, 'Alunos: não aplaudam', 22, 2.62, 13.82, S, 1.7, 0.28)
  sign(view, 2, 'Lave até aparecer\no osso. Pare aí.', 28.4, 2.7, 0.18, N, 1.5, 0.4)
  for (const x of [11.6, 20.6]) moonWindow(view, 2, x, 0.17, N)
  for (const x of [7.8, 12.6, 19.2, 25]) moonWindow(view, 2, x, 13.83, S)
  drip(view, 2, 17.9, 4.6)
  pipes(view, 2, 14.2, 31.8, 7.7)
}

function basement(view: HouseView) {
  sign(view, -1, 'Arquivo morto.\nDeixe-o em paz.', 13, 2.6, 7.82, S, 1.3, 0.42, WARN)
  sign(view, -1, 'A–F: perdidos', 6.5, 2.75, 0.18, N, 1, 0.24, PAPER)
  sign(view, -1, 'G–Z: também', 11.8, 2.75, 0.18, N, 1, 0.24, PAPER)
  sign(view, -1, 'Gerador. Se parar,\nchute. Se não parar,\ncorra.', 31.82, 2.4, 6.2, E, 1.2, 0.6)
  sign(view, -1, 'Lavanderia: o que\nencolhe não volta', 23.9, 2.4, 13.82, S, 1.4, 0.44)
  sign(view, -1, 'Câmara fria', 27.3, 2.62, 8.18, N, 1, 0.26)
  sign(view, -1, 'Bata antes.\nEles batem depois.', 27.6, 2.4, 13.82, S, 1.3, 0.44, WARN)
  sign(view, -1, 'Cadeiras em\nmanutenção desde...', 4.18, 2.2, 9.6, W, 1.2, 0.42, PAPER)
  pipes(view, -1, 4.2, 31.8, 7.5)
  pipes(view, -1, 16.7, 25.3, 9.6)
  // Sheets on a line
  view.add(-1, part(tube(0.01, 0.01, 6, 4), paint(color.iron), [20, 2.5, 12.3], [0, 0, Math.PI / 2]))
  for (const [x, w] of [[18, 0.9], [19.3, 1.2], [21.4, 1]]) view.add(-1, part(box(w, 1.3, 0.02), paint(0xcfd2c6), [x, 1.86, 12.3], [0.03, 0, 0.02]))
}

const under = (yaw: number, room: string) => ({ yaw, y: 0.24, ahead: 0.05, room })
const low = (yaw: number, room: string) => ({ yaw, y: 0.45, room })

export const hospital: Scenery = {
  inside: 'no hospital',
  soup: 'a sopa do convênio',
  music: 'music-hospital',
  plots: { discharge, 'patient-zero': zero, doctor, queue },
  gloomy: {
    lamp: 0xd6f5e6, glare: 2.2, cone: [1.25, 0.6], back: 0xd2ecc0, sky: 0x86aeb0, ground: 0x1c2a2c, day: [0.18, 0.48], torch: [0.75, 0.32],
    fog: 0x0a1214, beyond: 0x070b0d, density: 0.055, shine: { [-1]: 'wet', 0: 'wet', 1: 'wet', 2: 'wet' },
  },
  catching: true,
  dress(view) {
    raise(view.house, rooms(), view.add, { step: paint(0x6d7772), tread: paint(0x8b958f), runner: paint(0x5f8f86), trim: paint(0x59706a), core: paint(0x59625e) })
    groundFloor(view)
    wards(view)
    lockedFloor(view)
    basement(view)
    const tubes = (f: number, list: [x: number, z: number, power: number, bad?: boolean][]) => list.forEach(([x, z, power, bad]) => view.lamp(f, x, z, power, { tube: bad ? 'bad' : 'good' }))
    tubes(0, [[3.6, 3.4, 15], [3.8, 9.4, 15], [11.7, 3.2, 13], [18.6, 2.9, 13, true], [25.4, 3.7, 14], [30.4, 3.4, 10, true], [11, 6.7, 10], [17.6, 6.7, 9, true], [24.2, 6.7, 10], [30, 6.7, 9], [12.2, 9, 11], [20.5, 10.8, 15], [24.2, 11, 12, true], [28, 10.4, 13]])
    tubes(1, [[4.4, 3, 14], [4.4, 9.8, 13, true], [12, 3.2, 12], [17, 3.2, 12, true], [22.9, 3.2, 12], [28.6, 3.2, 12], [11.2, 6.7, 10], [17.8, 6.7, 9], [24.4, 6.7, 9, true], [30.2, 6.7, 9], [12.2, 8.9, 11], [21.4, 10.8, 15], [29.2, 10.4, 13, true]])
    tubes(2, [[8.7, 5.4, 13], [20.2, 3.9, 20], [28.8, 4.2, 12, true], [7, 10.6, 12], [13.6, 8.9, 11, true], [21.6, 10, 13], [28.4, 10.4, 12]])
    tubes(-1, [[7.6, 6.9, 11, true], [13.9, 6.9, 12], [9.7, 3.6, 9], [16.6, 3.8, 9], [20.4, 6, 13], [27.6, 6, 12, true], [6.6, 9.6, 11], [12.2, 9, 11], [21, 9.4, 13], [28.2, 9.4, 12, true]])
  },
  nooks: {
    'closet-triage': { yaw: E }, 'closet-pharmacy': { yaw: W }, 'closet-xray': { yaw: E }, 'closet-canteen': { yaw: E }, 'closet-broom': { yaw: E },
    'closet-ward': { yaw: S }, 'closet-2': { yaw: S }, 'closet-4': { yaw: S }, 'closet-physio': { yaw: E },
    desk: { yaw: S, y: 0.62, room: 'reception' }, 'skeleton-seat': { yaw: S, y: 1.05, room: 'waiting-room' }, 'triage-curtain': { yaw: S, y: 1.35, ahead: 0.1, room: 'triage' },
    'pharmacy-counter': { yaw: S, y: 1.24, room: 'pharmacy' }, scanner: { yaw: W, y: 1.1, room: 'xray' }, gurney: { ...low(W, 'corridor'), ahead: 0.42 },
    'canteen-table': low(S, 'canteen'), ambulance: { yaw: W, y: 1.3, ahead: 0.05, room: 'ambulance' },
    'bed-1': under(E, 'patient-1'), 'bed-3': under(E, 'patient-3'), 'bed-6': under(S, 'infirmary'), 'bed-8': under(E, 'infirmary'), 'room-sofa': under(0, 'patient-4'),
    'ball-basket': { yaw: S, y: 1.04, room: 'physio' }, 'massage-table': low(0, 'physio'), 'lift-gurney': low(0, 'lift-hall'),
    'director-desk': low(0, 'director'), 'director-sofa': { yaw: S, y: 0.98, room: 'director' }, 'operating-table': low(S, 'surgery'),
    aprons: { yaw: E, y: 1.04, room: 'scrub' }, 'gallery-bench': { yaw: 0, y: 0.96, room: 'gallery' },
    'archive-crate': { yaw: S, y: 0.95, room: 'archive' }, barrel: { yaw: S, y: 1.08, room: 'generator' }, wheelchairs: { yaw: E, y: 0.8, room: 'storeroom' },
    'laundry-basket': { yaw: S, y: 1.04, room: 'laundry' }, 'cold-drawer': { yaw: W, y: 1.05, room: 'cold-chamber' },
  },
  rooms: {
    reception: 'Recepção', 'waiting-room': 'Sala de espera', triage: 'Triagem', pharmacy: 'Farmácia', xray: 'Raio X', corridor: 'Corredor', canteen: 'Refeitório', ambulance: 'Ambulância',
    infirmary: 'Enfermaria', 'patient-1': 'Quarto 1', 'patient-3': 'Quarto 3', 'patient-4': 'Quarto 4', physio: 'Fisioterapia', 'lift-hall': 'Elevador',
    director: 'Diretoria', surgery: 'Centro cirúrgico', scrub: 'Esterilização', gallery: 'Galeria',
    archive: 'Arquivo morto', generator: 'Gerador', storeroom: 'Depósito', laundry: 'Lavanderia', 'cold-chamber': 'Câmara fria',
  },
  places: [
    { f: 0, x: 4.2, z: 3.4, name: 'Recepção' }, { f: 0, x: 4.4, z: 9.4, name: 'Espera' }, { f: 0, x: 11.8, z: 3.4, name: 'Triagem' }, { f: 0, x: 18.4, z: 3, name: 'Farmácia' }, { f: 0, x: 26.6, z: 4.4, name: 'Raio X' },
    { f: 0, x: 21, z: 11, name: 'Refeitório' }, { f: 0, x: 28, z: 10, name: 'Ambulância' },
    { f: 1, x: 4.6, z: 5, name: 'Enfermaria' }, { f: 1, x: 12.4, z: 3, name: '1' }, { f: 1, x: 17.4, z: 3, name: '2' }, { f: 1, x: 23.4, z: 3, name: '3' }, { f: 1, x: 28.8, z: 3, name: '4' },
    { f: 1, x: 21.4, z: 10.4, name: 'Fisioterapia' }, { f: 1, x: 28.9, z: 10.4, name: 'Elevador' },
    { f: 2, x: 9, z: 6.2, name: 'Diretoria' }, { f: 2, x: 20, z: 6, name: 'Cirurgia' }, { f: 2, x: 29, z: 5, name: 'Esterilização' }, { f: 2, x: 22, z: 10.2, name: 'Galeria' },
    { f: -1, x: 11, z: 7, name: 'Arquivo morto' }, { f: -1, x: 24.4, z: 6.2, name: 'Gerador' }, { f: -1, x: 6.4, z: 10, name: 'Depósito' }, { f: -1, x: 21, z: 12, name: 'Lavanderia' }, { f: -1, x: 28.6, z: 9.4, name: 'Câmara fria' },
  ],
  noises: {
    'ambulance-bay': 'Uma ambulância chegou, sem paciente!', 'front-door': 'A porta da frente rangeu!', chute: 'Tem alguém descendo pelo duto de roupa suja!',
    lift: 'O elevador quebrado chegou no primeiro andar!', 'lift-up': 'O elevador quebrado chegou na ala fechada!', drawer: 'Uma gaveta da câmara fria se abriu por dentro!',
  },
  pranks: {
    glove: { f: 0, x: 3.4, y: 1.12, z: 1.98, turn: 0.12, size: 1.05, make: glove, task: 'Luva cheia no balcão', room: 'Recepção', doing: 'Enchendo a luva', noise: 'Fuuu… fuuu… nhec!', sound: 'puff-up' },
    bedpan: { f: 0, x: 4.55, y: 1.2, z: 6.72, lean: 0.12, make: pot, task: 'Penico na cabeça do esqueleto', room: 'Sala de espera', doing: 'Provando o chapéu', noise: 'Clanc! Clonc! Clanc!', sound: 'clink' },
    eyes: { f: 0, x: 26.34, y: 1.75, z: 2.3, turn: E, make: bigEyes, task: 'Olhos na máquina de raio X', room: 'Raio X', doing: 'Colando os olhos', noise: 'Chlep… chlep… ploc!', sound: 'plop' },
    wheelchair: { f: 0, x: 26.55, y: 0.5, z: 5.95, make: bandagedBear, task: 'Urso enfaixado na cadeira', room: 'Raio X', doing: 'Atendendo o urso', noise: 'Rasg! Enrola, enrola…', sound: 'bandage-take' },
    treadmill: { f: 1, x: 17.6, y: 0.24, z: 11.7, turn: 1.45, make: sportyBall, task: 'Bola atleta na esteira', room: 'Fisioterapia', doing: 'Calçando os tênis', noise: 'Boing! Boing! Nhec…', sound: 'squeak' },
  },
  lobby: {
    camera: [4.3, 1.5, 12.9],
    look: [4.2, 1.05, 8],
    seats: [[4.3, 9.4], [3.3, 9.7], [5.3, 9.7], [2.3, 9.4], [6.3, 9.5], [7.2, 9.9]],
  },
}
