import * as THREE from 'three'
import { cheese } from './cruise-cheese'
import { beachBall, duck } from './cruise-furniture'
import { karaoke } from './cruise-karaoke'
import { diamonds, fishes, planks, plates, stripes } from './cruise-patterns'
import { overboard } from './cruise-overboard'
import { rehearsal } from './cruise-rehearsal'
import { island } from './cruise-island'
import { fishbowl, Ocean, porthole } from './cruise-sea'
import { backDoor, E, N, S, sign, W } from './decor'
import { flame } from './furniture'
import { embers } from './glow'
import type { HouseView } from './house'
import { ball, box, color, paint, part, tube } from './models'
import { fishOnThePhone, flagBriefs, rubberDuck, teeth, wig } from './mischief'
import { lettering } from './props'
import type { Scenery } from './scenarios'
import { raise, type Room } from './shell'
import { surface } from './surfaces'

// The look of the cruise ship. The plan comes from the server, from cruise_house.go: bow to -x, port to +z.

const WIDE = 4.5 // of a cabin
const FROM = 4.5 // where the cabins start
const SEA = 0x1c7484 // the light that comes through water

const cabinStart = (n: number) => FROM + ((n - 1) % 4) * WIDE

function rooms(): Room[] {
  const wood = surface('floor', { tint: 0xe0bd94 })
  const steel = { paper: surface('wall-service', { tint: 0x9fb0b8 }), floor: surface('floor-stone', { tint: 0x9aa6b0 }), tile: 3 }
  const salon = { paper: stripes('#2b4a86', '#355a9c', '#d9b45a'), floor: wood, tile: 2.6, panel: true }
  const cabin = { paper: fishes('#4f8f9b', '#8cc9c9'), floor: diamonds('#2b4580', '#3d5fa3'), tile: 1.1, panel: true }
  const wet = { paper: plates('#b9c6cc', '#8fa0aa'), floor: surface('floor-tiles', { tint: 0xb4b8c4 }), tile: 2.4 }
  const open = { paper: plates('#e6e1ec', '#b9b3c9'), floor: planks('#d6a468', '#8f6437', '#e2b47a'), tile: 2.2, open: true }
  return [
    { f: 0, x1: 0, z1: 0, x2: 6, z2: 7.3, ...salon, paper: stripes('#a34a6e', '#b75c80', '#f1c9a0') },
    { f: 0, x1: 6, z1: 0, x2: 10.4, z2: 7.3, ...salon, floor: surface('floor', { tint: 0xa8785a }), tile: 1.4 },
    { f: 0, x1: 10.4, z1: 0, x2: 20.5, z2: 7.3, ...salon },
    { f: 0, x1: 20.5, z1: 0, x2: 30, z2: 7.3, ...salon },
    { f: 0, x1: 0, z1: 7.3, x2: 9, z2: 13, ...wet },
    { f: 0, x1: 9, z1: 7.3, x2: 20.5, z2: 13, ...salon, paper: stripes('#3f8a78', '#4a9c88', '#f1e6cf') },
    { f: 0, x1: 20.5, z1: 7.3, x2: 30, z2: 13, ...wet, paper: plates('#a9d6c8', '#7fb3a4') },
    { f: 1, x1: 0, z1: 0, x2: FROM, z2: 12, ...salon },
    { f: 1, x1: FROM, z1: 5, x2: 22.5, z2: 7, ...cabin, paper: salon.paper },
    ...[1, 2, 3, 4].map((n): Room => ({ f: 1, x1: cabinStart(n), z1: 0, x2: cabinStart(n) + WIDE, z2: 5, ...cabin })),
    ...[5, 6, 7, 8].map((n): Room => ({ f: 1, x1: cabinStart(n), z1: 7, x2: cabinStart(n) + WIDE, z2: 12, ...cabin })),
    { f: 1, x1: 22.5, z1: 0, x2: 30, z2: 12, ...salon },
    // The deck goes around the bridge, so that two floors do not fight for the same place.
    { f: 2, x1: 0, z1: 0, x2: 2, z2: 12, ...open }, { f: 2, x1: 2, z1: 0, x2: 8, z2: 3, ...open }, { f: 2, x1: 2, z1: 9, x2: 8, z2: 12, ...open },
    { f: 2, x1: 8, z1: 0, x2: 30, z2: 12, ...open },
    { f: 2, x1: 2, z1: 3, x2: 8, z2: 9, ...salon, beams: false },
    { f: -1, x1: 4, z1: 0, x2: 17, z2: 13, ...steel },
    { f: -1, x1: 17, z1: 5.2, x2: 30, z2: 13, ...steel }, { f: -1, x1: 17, z1: 0, x2: 23, z2: 5.2, ...steel },
    { f: -1, x1: 23, z1: 0, x2: 30, z2: 5.2, ...wet },
  ]
}

function mat(view: HouseView, f: number, x: number, z: number, w: number, d: number) {
  view.add(f, part(box(w, 0.014, d), paint(0xd9b45a, 0.05), [x, 0.007, z]), part(box(w - 0.16, 0.016, d - 0.16), paint(0x8e2740), [x, 0.008, z]), part(box(w - 0.5, 0.018, d - 0.5), paint(0x23365c, 0.05), [x, 0.009, z]))
}

function buoy(view: HouseView, f: number, x: number, z: number, turn: number, y = 1.7) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  for (let i = 0; i < 8; i++) g.add(part(new THREE.TorusGeometry(0.3, 0.09, 6, 4, Math.PI / 4), paint(i % 2 ? 0xe9e4ee : 0xe0533d, 0.12), [0, 0, 0.06], [0, 0, (i * Math.PI) / 4]))
  const name = lettering('Inafundável II', 0.62, 0.14, { back: '#23365c', front: '#ffffff' })
  name.position.set(0, -0.52, 0.03)
  g.add(name)
  view.add(f, g)
}

function salonFloor(view: HouseView, ocean: Ocean) {
  // The curtain of the stage, in front of the wall of the dressing room
  for (let i = 0; i < 15; i++) view.add(0, part(tube(0.13, 0.17, 2.85, 6), paint(i % 2 ? color.wine : 0x74203a), [6.32 + (i % 2) * 0.05, 1.43, 0.35 + i * 0.28]))
  view.add(0, part(box(0.3, 0.42, 7), paint(color.wine), [10.35, 2.98, 3.65]), part(box(0.32, 0.06, 7), paint(color.mustard, 0.15), [10.36, 2.76, 3.65]))
  for (let i = 0; i < 9; i++) view.add(0, part(ball(0.06), flame, [10.4, 0.05, 0.6 + i * 0.75]))
  view.add(0, part(box(0.06, 0.012, 6.9), paint(color.mustard, 0.2), [10.4, 0.008, 3.7]))
  // The trapdoor, badly closed
  view.add(0, part(box(1.1, 0.03, 1.1), paint(color.woodDark), [7.8, 0.02, 2.6], [0, 0, 0.02]), part(box(0.95, 0.03, 0.95), paint(color.woodLight), [7.8, 0.035, 2.6], [0, 0, 0.03]), part(new THREE.TorusGeometry(0.07, 0.016, 4, 9), paint(color.mustard), [7.45, 0.07, 2.6], [Math.PI / 2, 0, 0]))
  view.add(0, part(tube(0.02, 0.02, 1.4, 6), paint(color.iron), [9.5, 0.7, 1.1]), part(tube(0.18, 0.2, 0.03, 10), paint(color.iron), [9.5, 0.015, 1.1]), part(ball(0.07), paint(0x20141f), [9.5, 1.44, 1.1]))
  mat(view, 0, 14.9, 4.3, 5.2, 2.6)
  mat(view, 0, 24.4, 3.7, 3.4, 1.8)
  mat(view, 0, 2.2, 5.4, 2.4, 1.6)
  sign(view, 0, 'Hoje: karaokê\nAmanhã: também', 15.3, 2.35, 0.18, N, 1.3, 0.5)
  sign(view, 0, 'Bem-vindos ao\nInafundável II', 21.8, 2.6, 0.18, N, 1.1, 0.44)
  sign(view, 0, 'Não perguntem\npelo primeiro', 20.68, 2.45, 2.1, W, 0.8, 0.36)
  sign(view, 0, 'Camarim', 6.18, 2.62, 5.3, W, 0.7, 0.22)
  sign(view, 0, 'Buffet', 11.5, 2.62, 7.12, S, 0.7, 0.22)
  sign(view, 0, 'Enfermaria', 28.3, 2.62, 7.12, S, 0.8, 0.22)
  sign(view, 0, 'Enjoo: fila A\nSusto: fila B', 21.6, 1.9, 12.82, S, 0.9, 0.4)
  sign(view, 0, 'Se balançar,\nsegure a sopa', 0.18, 2.6, 10.4, W, 0.9, 0.4)
  sign(view, 0, 'Casa de máquinas:\nnão mexa, funciona\nnem sabemos como', 23.33, 2.75, 12.05, E, 1, 0.4)
  for (const x of [8.4, 12.9, 17.7, 19.7]) porthole(ocean, view, 0, x, 0.17, N)
  for (const x of [2.4, 6.2, 14.4, 16.4, 29.2]) porthole(ocean, view, 0, x, 12.83, S)
  porthole(ocean, view, 0, 29.83, 1.6, E)
  porthole(ocean, view, 0, 0.17, 5.6, W)
  porthole(ocean, view, 0, 29.83, 11.8, E)
  buoy(view, 0, 29.84, 6.2, E)
  buoy(view, 0, 20.68, 12, W)
  backDoor(view, 0, 29.8, 4, E, 0x23365c) // the gangway
  const pans = paint(color.iron)
  view.add(0, part(tube(0.02, 0.02, 2.4, 5), pans, [4.3, 2.4, 10.7], [0, 0, Math.PI / 2]))
  ;[0.16, 0.2, 0.14, 0.18].forEach((r, i) => view.add(0, part(tube(r, r * 0.75, 0.14, 9), paint(i % 2 ? 0xb0603a : 0x8b8fa3), [3.5 + i * 0.55, 2.04, 10.7], [0, 0, 0.1 - i * 0.07]), part(box(0.03, 0.3, 0.03), pans, [3.5 + i * 0.55, 2.25, 10.7])))
}

function cabins(view: HouseView, ocean: Ocean) {
  for (let n = 1; n <= 8; n++) {
    const x = cabinStart(n)
    const port = n > 4
    sign(view, 1, String(n), x + 1.35, 2.62, port ? 6.82 : 5.18, port ? S : N, 0.3, 0.24, { back: '#23365c', front: '#ffffff' })
    porthole(ocean, view, 1, x + 1.55, port ? 11.83 : 0.17, port ? S : N)
    mat(view, 1, x + 2.4, port ? 9.6 : 2.4, 1.7, 1.2)
  }
  for (const z of [6.4, 8]) porthole(ocean, view, 1, 0.17, z, W, { size: 0.44 })
  porthole(ocean, view, 1, 3.4, 11.83, S, { size: 0.46, open: true })
  for (const z of [3.4, 8.8]) porthole(ocean, view, 1, 29.83, z, E)
  for (const x of [23.3, 29]) porthole(ocean, view, 1, x, 0.17, N)
  mat(view, 1, 2.4, 6.4, 2.6, 2.4)
  mat(view, 1, 25.8, 6, 3.4, 2.2)
  sign(view, 1, 'Capitão\n(batam forte)', 4.68, 2.62, 6, W, 0.8, 0.36, { back: '#23365c', front: '#eab13c' })
  sign(view, 1, 'Corredor da calma.\nSe correr, cai.', 13.5, 1.75, 5.18, N, 0.95, 0.42)
  sign(view, 1, 'Convés: subam.\nMar: não desçam.', 29.82, 2.5, 6.1, E, 1, 0.42)
  buoy(view, 1, 29.84, 7.4, E)
  buoy(view, 1, 22.34 + 0.32, 9, W)
}

/** The bow, the flag, the lights on a string and the things of the deck. */
function openDeck(view: HouseView, ocean: Ocean) {
  const rope = paint(color.iron)
  view.add(2, part(tube(0.015, 0.015, 16.2, 4), rope, [16, 2.96, 6], [0, 0, Math.PI / 2]))
  for (const [x1, x2, z1, z2] of [[8, 14, 3, 0.2], [14, 24, 0.2, 5.4], [8, 15.5, 9, 11.8], [15.5, 24, 11.8, 6.6]]) {
    const [dx, dz] = [x2 - x1, z2 - z1]
    const steps = 8
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps
      const sag = 2.9 - Math.sin(t * Math.PI) * 0.45
      view.add(2, part(ball(0.05), i % 2 ? flame : paint([0xe0533d, 0x4fc4ac, 0x8c9dff][i % 3], 0.9), [x1 + dx * t, sag, z1 + dz * t]))
      const slope = Math.cos(t * Math.PI) * 0.45 * Math.PI
      const run = Math.hypot(dx, dz) / steps
      view.add(2, part(box(run, 0.012, 0.012), rope, [x1 + dx * t, sag + 0.06, z1 + dz * t], [0, -Math.atan2(dz, dx), -Math.atan2(slope, Math.hypot(dx, dz))]))
    }
  }
  for (const [x, z] of [[14, 0.2], [15.5, 11.8]]) view.add(2, part(tube(0.05, 0.06, 3, 6), paint(0xe9e4ee), [x, 1.5, z]))
  // The rope ladder he climbs, and his puddle
  for (const s of [-1, 1]) view.add(2, part(tube(0.03, 0.03, 1.3, 5), paint(0xc79257), [16.4 + s * 0.24, 0.66, 11.72]))
  for (let i = 0; i < 4; i++) view.add(2, part(tube(0.022, 0.022, 0.5, 5), paint(0xc79257), [16.4, 0.16 + i * 0.32, 11.7], [0, 0, Math.PI / 2]))
  view.add(2, part(tube(0.5, 0.5, 0.01, 11), paint(0x4f8fae, 0.3), [16.4, 0.012, 11.1]))
  // The bridge: windows to the bow and the name outside
  for (const z of [4.5, 6, 7.5]) {
    const pane = new THREE.PlaneGeometry(1.3, 0.8)
    const uv = pane.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + (uv.getY(i) - 0.5) * 0.5)
    view.add(2, part(box(0.04, 0.92, 1.42), paint(color.mustard, 0.1), [2.31, 1.75, z]), part(pane, ocean.through(0), [2.34, 1.75, z], [0, W, 0]))
  }
  sign(view, 2, 'Ponte de comando', 8.02, 2.62, 6, W, 1.3, 0.26, { back: '#23365c', front: '#eab13c' })
  sign(view, 2, 'Direção: pra frente', 5, 2.5, 8.68, S, 1.2, 0.26)
  buoy(view, 2, 4.4, 9.02, N, 1.5)
  buoy(view, 2, 6, 2.98, S, 1.5)
  // The flagpole at the stern
  view.add(2, part(tube(0.03, 0.05, 3.2, 6), paint(0xe9e4ee), [29.5, 1.6, 6]), part(box(0.02, 0.42, 0.7), paint(0xb23350, 0.1), [29.5, 2.9, 6.4]), part(box(0.022, 0.1, 0.7), paint(0xf1e6cf, 0.1), [29.5, 2.9, 6.4]))
  ocean.loose(2, beachBall(0.24), 9, 0.24, 0.7, 11.3, 0.24)
  const swimmer = duck()
  ocean.loose(2, swimmer, 14, 0.3, 5, 7, 1, false)
  view.belongs('pool', swimmer)
  const glimmer = embers(view, 2, 14.1, 6, { tint: SEA, w: 9.4, d: 7.4 })
  glimmer.userData.moves = true
  view.belongs('pool', glimmer)
}

function below(view: HouseView, ocean: Ocean) {
  const pipe = paint(0xb0603a)
  view.add(-1, part(tube(0.09, 0.09, 12.6, 7), pipe, [10.5, 2.9, 1.4], [0, 0, Math.PI / 2]), part(tube(0.07, 0.07, 12.6, 6), pipe, [6, 2.8, 6.5], [Math.PI / 2, 0, 0]), part(tube(0.06, 0.06, 12.4, 6), pipe, [23.5, 2.9, 9.2], [0, 0, Math.PI / 2]))
  for (const [x, z, turn, tint] of [[4.17, 9.6, W, 0xe0702c], [16, 12.83, S, 0x8c6bb0], [22, 12.83, S, 0xeab13c], [29.83, 9.6, E, 0xb23350]]) fishbowl(view, -1, x, z, turn, tint)
  for (const [x, z] of [[5.2, 9.6], [16, 11.8], [22, 11.8], [28.8, 9.6]]) embers(view, -1, x, z, { tint: SEA, w: 3, d: 3 })
  backDoor(view, -1, 4.2, 2, W, 0x4a4656)
  sign(view, -1, 'Motor: 1.\nReserva: rezar.', 14.6, 2.3, 0.18, N, 1, 0.42)
  sign(view, -1, 'Carga', 17.18, 2.45, 7.4, W, 0.7, 0.24)
  sign(view, -1, 'Frigorífico.\nBata antes de sair.', 25, 2.35, 5.38, N, 1.1, 0.4)
  sign(view, -1, 'O nível do mar\né aqui em cima', 16.82, 2.55, 7.3, E, 1.1, 0.42)
  // Hooks with fish
  for (const [x, tint] of [[24.4, 0x7f97a8], [25.6, 0x9fb8c9], [26.8, 0x7f97a8]]) {
    const fish = part(ball(0.2), paint(tint, 0.15), [x, 2.2, 2.9])
    fish.scale.set(0.45, 1.5, 0.8)
    view.add(-1, part(tube(0.012, 0.012, 0.75, 4), paint(color.iron), [x, 2.83, 2.9]), fish, part(ball(0.05), paint(color.bone, 0.4), [x + 0.09, 2.02, 2.98]), part(ball(0.022), paint(0x120b18), [x + 0.13, 2.02, 3]))
  }
  const barrel = new THREE.Group()
  barrel.add(part(tube(0.2, 0.2, 0.5, 9), paint(color.wood), [0, 0, 0], [0, 0, Math.PI / 2]))
  for (const x of [-0.16, 0.16]) barrel.add(part(tube(0.215, 0.215, 0.05, 9), paint(color.iron), [x, 0, 0], [0, 0, Math.PI / 2]))
  ocean.loose(-1, barrel, 22.1, 0.21, 0.6, 8.8, 0.21)
}

const underBunk = (n: number) => ({ yaw: n > 4 ? 0 : S, y: 0.24, ahead: 0.05, room: `cabin-${n}` })
const boat = (yaw: number) => ({ yaw, y: 1.12, ahead: 0.1, room: 'deck' })

let ocean: Ocean | undefined

export const cruise: Scenery = {
  inside: 'no navio',
  soup: 'a sopa do dia (de ontem)',
  music: 'music-cruise',
  gloomy: {
    lamp: 0xffc488, glare: 2.8, cone: [1.45, 0.7], back: 0xb8e6d8, sky: 0xaebfe0, ground: 0x66605e, day: [0.42, 2], torch: [1, 0.45],
    fog: 0x10202c, beyond: 0x0a1620, density: 0.04, shine: { [-1]: 'wet', 0: 'waxed', 1: 'waxed', 2: 'waxed' },
    // The cabins have a carpet, and the bridge is dry.
    only: {
      1: [{ x1: 0, z1: 0, x2: FROM, z2: 12 }, { x1: 22.5, z1: 0, x2: 30, z2: 12 }],
      2: [{ x1: 0, z1: 0, x2: 2, z2: 12 }, { x1: 2, z1: 0, x2: 8, z2: 3 }, { x1: 2, z1: 9, x2: 8, z2: 12 }, { x1: 8, z1: 0, x2: 30, z2: 12 }],
    },
    wax: [0.5, 0.8], sparks: true,
  },
  plots: { overboard, karaoke, cheese, island, rehearsal },
  dress(view) {
    ocean = new Ocean(view)
    raise(view.house, rooms(), view.add)
    salonFloor(view, ocean)
    cabins(view, ocean)
    openDeck(view, ocean)
    below(view, ocean)
    for (const [x, z, power] of [[3, 3.8, 15], [8.6, 4.6, 14], [14.8, 3.4, 18], [18.6, 5, 15], [23.4, 3.4, 16], [28.4, 4.6, 14], [11.4, 9.4, 15], [16, 8.9, 16]]) view.lamp(0, x, z, power)
    for (const [x, z] of [[4.4, 9.4], [24.6, 9.7]]) view.lamp(0, x, z, 16, { bare: true })
    for (const x of [7, 13.5, 20]) view.lamp(1, x, 6, 10)
    for (let n = 1; n <= 8; n++) view.lamp(1, cabinStart(n) + 2, n > 4 ? 9.2 : 2.8, 11, { bare: true })
    view.lamp(1, 2.3, 4.6, 14)
    view.lamp(1, 26, 6.4, 15)
    for (const x of [10, 14.5, 18.4, 22.6]) view.lamp(2, x, 6, 15)
    view.lamp(2, 5, 6, 14, { bare: true })
    for (const [x, z] of [[8, 2.6], [15.2, 6], [8.4, 10.6], [19.4, 4], [20, 9], [26.4, 2.8], [27.6, 7]]) view.lamp(-1, x, z, 14, { bare: true })
  },
  sail: (dt, swell, eye) => ocean?.update(dt, swell, eye),
  strike: () => (ocean = undefined),
  nooks: {
    'closet-dressing': { yaw: E }, 'closet-reception': { yaw: E }, 'closet-kitchen': { yaw: E }, 'closet-infirmary': { yaw: W },
    'closet-1': { yaw: E }, 'closet-4': { yaw: E }, 'closet-6': { yaw: E }, 'closet-7': { yaw: E },
    curtain: { yaw: E, y: 1.45, ahead: 0.32, room: 'stage' }, costumes: { yaw: S, y: 1.4, ahead: 0.05, room: 'dressing-room' },
    counter: { yaw: 0, y: 1.24, room: 'reception' }, 'salon-table': { yaw: S, y: 0.5, room: 'salon' }, 'buffet-table': { yaw: 0, y: 0.5, room: 'buffet' },
    pantry: { yaw: 0, y: 1.45, ahead: 0.1, room: 'kitchen' }, stretcher: { yaw: S, y: 0.4, ahead: 0.05, room: 'infirmary' },
    'bunk-2': underBunk(2), 'bunk-3': underBunk(3), 'bunk-5': underBunk(5), 'bunk-8': underBunk(8),
    'captain-bed': { yaw: 0, y: 0.2, ahead: 0.05, room: 'captain' }, 'hall-sofa': { yaw: S, y: 0.98, room: 'aft' },
    'lifeboat-1': boat(S), 'lifeboat-2': boat(0), 'vest-chest': { yaw: S, y: 0.75, ahead: 0.05, room: 'deck' }, 'deck-bar': { yaw: S, y: 1.28, room: 'deck' },
    barrel: { yaw: 0, y: 1.08, room: 'hold' }, luggage: { yaw: S, y: 0.8, room: 'hold' },
    'cold-room': { yaw: S, y: 1.02, ahead: 0.05, room: 'cold-room' }, 'engine-barrel': { yaw: 0, y: 1.08, room: 'engine-room' },
  },
  rooms: {
    stage: 'Palco', 'dressing-room': 'Camarim', reception: 'Recepção', salon: 'Salão', buffet: 'Buffet', kitchen: 'Cozinha', infirmary: 'Enfermaria',
    'cabin-2': 'Cabine 2', 'cabin-3': 'Cabine 3', 'cabin-5': 'Cabine 5', 'cabin-8': 'Cabine 8', captain: 'Cabine do capitão', aft: 'Corredor das cabines',
    deck: 'Convés', hold: 'Porão de carga', 'cold-room': 'Frigorífico', 'engine-room': 'Casa de máquinas',
  },
  places: [
    { f: 0, x: 3, z: 5.6, name: 'Camarim' }, { f: 0, x: 8.4, z: 3.8, name: 'Palco' }, { f: 0, x: 15, z: 4.4, name: 'Salão' }, { f: 0, x: 25.4, z: 3.8, name: 'Recepção' },
    { f: 0, x: 4.6, z: 9.5, name: 'Cozinha' }, { f: 0, x: 14.8, z: 9.2, name: 'Buffet' }, { f: 0, x: 25.6, z: 9.8, name: 'Enfermaria' },
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ f: 1, x: cabinStart(n) + 2.4, z: n > 4 ? 9.4 : 3, name: String(n) })), { f: 1, x: 2.2, z: 7.6, name: 'Capitão' },
    { f: 2, x: 5, z: 6.1, name: 'Ponte' }, { f: 2, x: 14.1, z: 6.1, name: 'Piscina' }, { f: 2, x: 20.4, z: 7, name: 'Bar' },
    { f: -1, x: 10.4, z: 9.6, name: 'Motor' }, { f: -1, x: 20, z: 4.2, name: 'Carga' }, { f: -1, x: 26.4, z: 3, name: 'Frigorífico' },
  ],
  noises: {
    gangway: 'Alguém subiu pela passarela!', trapdoor: 'O alçapão do palco se abriu!', dumbwaiter: 'O elevador de pratos chegou, e não é a janta!',
    funnel: 'Tem alguém descendo pela chaminé!', raft: 'Um bote encostou no convés!', porthole: 'Alguém entrou pela escotilha do capitão!',
    engine: 'Passos na casa de máquinas!',
  },
  pranks: {
    teeth: { f: 0, x: 12.35, y: 0.84, z: 1.75, size: 1.25, make: teeth, task: 'Dentadura na mesa', room: 'Salão', doing: 'Escovando a dentadura', noise: 'Clac, clac, clac, clac…', sound: 'chatter' },
    wig: { f: 0, x: 9.5, y: 1.42, z: 1.1, size: 0.95, make: wig, task: 'Peruca no microfone', room: 'Palco', doing: 'Penteando a peruca', noise: 'Tchi, tchi… laquê!', sound: 'hairspray' },
    fish: { f: 0, x: 25.6, y: 1.12, z: 5.5, turn: S, make: fishOnThePhone, task: 'Peixe no telefone', room: 'Recepção', doing: 'Ligando para o peixe', noise: 'Ploft! Alô? Glub?', sound: 'plop' },
    'captain-duck': { f: 1, x: 1.4, y: 0.82, z: 3.05, make: () => rubberDuck(true), task: 'Patinho capitão na mesa', room: 'Cabine do capitão', doing: 'Promovendo o patinho', noise: 'Nhec, nhec, nhec…', sound: 'squeak' },
    flag: { f: 2, x: 29.46, y: 2.2, z: 6.02, turn: E, size: 1.15, make: flagBriefs, task: 'Cueca no mastro', room: 'Convés', doing: 'Hasteando a cueca', noise: 'Nhec, nhec… flap!', sound: 'sheet-on' },
  },
  lobby: {
    camera: [14.9, 1.45, 6.1],
    look: [14.8, 0.95, 1.6],
    seats: [[14.9, 2.6], [13.9, 2.9], [15.9, 2.8], [12.9, 3], [16.9, 2.9], [17.8, 3.1]],
  },
}
