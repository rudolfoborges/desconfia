import * as THREE from 'three'
import { backDoor, E, moonWindow, N, picture, rug, S, W } from './decor'
import { embers, moonlight } from './glow'
import type { HouseView } from './house'
import { crime } from './mansion-crime'
import { dinner } from './mansion-dinner'
import { seance } from './mansion-seance'
import { will } from './mansion-will'
import { box, color, paint, part, tube } from './models'
import { chicken, moustache, rubberDuck, underpants, whoopee } from './mischief'
import type { Scenery } from './scenarios'
import { raise, type Room } from './shell'
import { surface, tiledBox } from './surfaces'

function rooms(): Room[] {
  const wood = surface('floor')
  const tiles = surface('floor-tiles', { tint: 0x9a8b98 })
  const hall = { paper: surface('wallpaper-hall'), floor: wood, tile: 2.6, panel: true, beams: true }
  const library = { ...hall, paper: surface('wallpaper-library') }
  const bedroom = { ...hall, paper: surface('wallpaper-bedroom') }
  const wet = { paper: surface('wallpaper-kitchen', { tint: 0x8f9a92 }), floor: tiles, tile: 2.4 }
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
    { f: 2, x1: 8, z1: 0, x2: 24, z2: 10, paper: surface('wall-attic'), floor: wood, tile: 2.6, beams: true },
    { f: -1, x1: 6, z1: 8, x2: 24, z2: 20, paper: surface('wall-cellar'), floor: surface('floor-stone'), tile: 3, beams: true },
  ]
}

function ground(view: HouseView) {
  rug(view, 0, 12, 11.4, 22.6, 1.5)
  rug(view, 0, 7.2, 6.4, 4.2, 3.2)
  rug(view, 0, 20.2, 4.6, 3.4, 3)
  rug(view, 0, 5.5, 16.4, 6.4, 3.4)
  picture(view, 0, 'portrait-countess', 3, 1.95, 0.2, N, 1.25)
  picture(view, 0, 'portrait-butler', 11.8, 1.9, 8.8, E, 1.05)
  picture(view, 0, 'portrait-general', 7.4, 1.9, 12.8, S, 1.2)
  picture(view, 0, 'portrait-countess', 17, 1.9, 12.8, S, 1.05)
  picture(view, 0, 'poem', 14.6, 1.8, 9.8, S, 1.3)
  picture(view, 0, 'portrait-general', 0.2, 1.95, 14.4, W, 0.95)
  picture(view, 0, 'portrait-butler', 8.2, 2.05, 13.2, N, 1.1)
  moonWindow(view, 0, 0.17, 3, W, { curtain: true })
  moonWindow(view, 0, 3, 19.82, S)
  moonWindow(view, 0, 14.4, 19.82, S)
  for (const [x, turn] of [[0.2, W], [23.8, E]]) backDoor(view, 0, x, 11.4, turn)
  backDoor(view, 0, 23.8, 15.6, E, 0x5d6f58)

  // Pans hanging over the counter
  const bar = part(tube(0.02, 0.02, 2.4, 5), paint(color.iron), [16, 2.35, 16.1], [0, 0, Math.PI / 2])
  view.add(0, bar)
  ;[0.16, 0.22, 0.13, 0.19].forEach((r, i) => {
    const x = 15.2 + i * 0.55
    view.add(0, part(tube(r, r * 0.8, 0.14, 9), paint(i % 2 ? 0x8a5a34 : color.iron), [x, 1.98, 16.1]), part(box(0.03, 0.34, 0.03), paint(color.iron), [x, 2.2, 16.1]))
  })
  moonlight(view, 0, 0.17, 3, W)
  moonlight(view, 0, 3, 19.82, S)
  moonlight(view, 0, 14.4, 19.82, S)
  embers(view, 0, 1.65, 6)
  // Firewood next to the fireplace
  for (const [y, z] of [[0.09, 4.6], [0.09, 4.8], [0.25, 4.7]]) view.add(0, part(tube(0.09, 0.09, 0.5, 6), paint(color.woodLight), [0.45, y, z], [0, 0, Math.PI / 2]))
}

function upstairs(view: HouseView) {
  rug(view, 1, 5.3, 3, 9.6, 1.4)
  rug(view, 1, 17.8, 3, 11, 1.4)
  rug(view, 1, 4.4, 8.4, 3, 3.6)
  rug(view, 1, 18.8, 7, 5.4, 1.8)
  picture(view, 1, 'portrait-general', 2, 1.95, 0.2, N, 1.3)
  picture(view, 1, 'portrait-butler', 5.4, 1.95, 0.2, N, 1.1)
  picture(view, 1, 'portrait-countess', 13.6, 1.95, 0.2, N, 1.25)
  picture(view, 1, 'portrait-general', 14.2, 1.9, 3.8, S, 1)
  picture(view, 1, 'portrait-countess', 7.8, 1.95, 9.4, E, 1.4)
  picture(view, 1, 'portrait-general', 13.2, 1.95, 8.8, W, 1.4)
  moonWindow(view, 1, 0.17, 2.7, W, { broken: true })
  moonWindow(view, 1, 3.6, 12.82, S, { curtain: true })
  moonWindow(view, 1, 9.4, 12.82, S)
  moonWindow(view, 1, 22.6, 12.82, S, { broken: true })
  moonWindow(view, 1, 23.82, 4.9, E)
  for (const [x, z, turn] of [[0.17, 2.7, W], [3.6, 12.82, S], [9.4, 12.82, S], [22.6, 12.82, S], [23.82, 4.9, E]]) moonlight(view, 1, x, z, turn)
  // A target painted on the pillow of the general.
  for (const [r, c] of [[0.3, color.bone], [0.2, color.wine], [0.1, color.bone]] as const) view.add(1, part(tube(r, r, 0.05, 12), paint(c), [16.4, 1.8, 12.79 + r * 0.06], [Math.PI / 2, 0, 0]))
}

function attic(view: HouseView) {
  // The roof goes down on one side only, away from the stair.
  const slope = Math.hypot(2.5, 1.2)
  view.add(2, part(tiledBox(16, 0.06, slope, 2.2), surface('wall-attic'), [16, 2.6, 8.75], [Math.atan2(1.2, 2.5), 0, 0]))
  for (let x = 9; x < 24; x += 2) view.add(2, part(box(0.16, 0.14, slope), paint(color.woodDark), [x, 2.54, 8.72], [Math.atan2(1.2, 2.5), 0, 0]))
  rug(view, 2, 15.5, 6.2, 4, 2.6)
  picture(view, 2, 'portrait-butler', 14, 0.62, 0.32, N, 0.95)
  picture(view, 2, 'portrait-countess', 23.6, 0.62, 6, E, 0.95)
  moonWindow(view, 2, 23.82, 3.2, E)
  moonlight(view, 2, 23.82, 3.2, E)
  // The trunk where he takes a nap
  view.add(2, part(box(0.7, 2, 1.3), paint(color.wood), [8.5, 1, 8.5]), part(box(0.05, 1.8, 1.1), paint(0x160d1c), [8.87, 1, 8.5]), part(box(0.6, 1.9, 0.08), paint(color.woodLight), [9.05, 1, 9.3], [0, 0.5, 0]))
  // Cobwebs in the corners
  for (const [x, z, turn] of [[8.4, 0.4, Math.PI / 4], [23.6, 0.4, -Math.PI / 4], [23.6, 6.9, -2.4]]) {
    for (let i = 1; i < 4; i++) view.add(2, part(new THREE.TorusGeometry(i * 0.22, 0.006, 3, 6, Math.PI / 2), paint(0x9a93a8), [x, 3.1, z], [0, turn, Math.PI]))
  }
}

function cellar(view: HouseView) {
  // The hole in the wall where he climbs in
  view.add(-1, part(new THREE.CircleGeometry(0.95, 9), paint(0x0d0812), [22.75, 1, 8.17]))
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    view.add(-1, part(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.05, 0), paint(0x4c4760), [22.75 + Math.cos(a) * 1, 1 + Math.sin(a) * 1, 8.22]))
  }
  for (const [x, z] of [[22.2, 8.7], [23.4, 8.6], [22.9, 9.1]]) view.add(-1, part(new THREE.IcosahedronGeometry(0.14, 0), paint(0x4c4760), [x, 0.08, z]))
  // The pipes from the boiler to the fuse boxes
  view.add(-1, part(tube(0.05, 0.05, 17, 6), paint(0x6e4436), [15, 2.95, 9.4], [0, 0, Math.PI / 2]), part(tube(0.05, 0.05, 9, 6), paint(0x6e4436), [7, 2.9, 14], [Math.PI / 2, 0, 0]))
  view.add(-1, part(tube(0.05, 0.05, 1.4, 6), paint(0x6e4436), [23.72, 2.55, 10.6]))
  for (const [x, z] of [[7.2, 19.2], [7.9, 19.4], [7.4, 18.6]]) view.add(-1, part(box(0.5, 0.42, 0.5), paint(color.woodLight), [x, 0.21, z], [0, x, 0]))
}

export const mansion: Scenery = {
  inside: 'na mansão',
  soup: 'a sopa',
  music: 'music-house',
  gloomy: {
    lamp: 0xffc78a, glare: 2.6, cone: [1.45, 0.7], back: 0xffb070, sky: 0xb9a0d8, ground: 0x6b4458, day: [0.4, 1.75], torch: [1, 0.45],
    fog: 0x1a1022, beyond: 0x120a18, density: 0.04, shine: { [-1]: 'wet', 0: 'waxed', 1: 'waxed' },
  },
  plots: { crime, dinner: dinner, will: will, seance: seance },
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
  // Where to look from inside each wardrobe and hiding place, the height of the eyes and how far ahead they go.
  nooks: {
    'wardrobe-1': { yaw: W }, 'wardrobe-2': { yaw: E }, 'wardrobe-3': { yaw: 0 }, 'wardrobe-4': { yaw: E }, 'wardrobe-5': { yaw: W },
    'wardrobe-6': { yaw: W }, 'wardrobe-7': { yaw: E },
    'hall-table': { yaw: 0, y: 0.5, room: 'hall' }, drape: { yaw: E, y: 1.45, ahead: 0.32, room: 'hall' }, sofa: { yaw: 0, y: 0.98, room: 'hall' },
    'library-table': { yaw: S, y: 0.5, room: 'library' }, trunk: { yaw: 0, y: 0.72, ahead: 0.05, room: 'corridor' }, 'dining-table': { yaw: 0, y: 0.5, room: 'dinner' },
    larder: { yaw: 0, y: 1.45, ahead: 0.1, room: 'kitchen' }, bed: { yaw: E, y: 0.22, ahead: 0.05, room: 'countess' }, bathtub: { yaw: 0, y: 0.78, room: 'bathroom' },
    armor: { yaw: E, y: 1.5, ahead: 0.05, room: 'general' }, mannequins: { yaw: S, y: 1.45, ahead: 0.05, room: 'attic' }, cask: { yaw: 0, y: 1.08, room: 'cellar' },
  },
  rooms: {
    hall: 'Hall', library: 'Biblioteca', corridor: 'Corredor', dinner: 'Sala de jantar', kitchen: 'Cozinha',
    countess: 'Quarto da condessa', bathroom: 'Banheiro', general: 'Quarto do general', attic: 'Sótão', cellar: 'Porão',
  },
  places: [
    { f: 0, x: 6, z: 5.5, name: 'Hall' }, { f: 0, x: 18, z: 5.5, name: 'Biblioteca' }, { f: 0, x: 12, z: 11.5, name: 'Corredor' },
    { f: 0, x: 5.5, z: 16.5, name: 'Jantar' }, { f: 0, x: 16.5, z: 15.5, name: 'Cozinha' },
    { f: 1, x: 4, z: 2, name: 'Galeria' }, { f: 1, x: 4, z: 8.5, name: 'Condessa' }, { f: 1, x: 10.5, z: 8.5, name: 'Banho' }, { f: 1, x: 18.5, z: 8.5, name: 'General' },
  ],
  noises: {
    corridor: 'Uma porta bateu no corredor!', fireplace: 'Tem algo caindo na lareira do hall!', stairs: 'A escada rangeu lá em cima!',
    kitchen: 'Panelas no chão da cozinha!', window: 'Uma janela se abriu no quarto do general!', cellar: 'Correntes no porão!',
    attic: 'Arrastaram um baú no sótão!',
  },
  pranks: {
    moustache: { f: 0, x: 2.962, y: 2.105, z: 0.262, size: 1.3, lean: 0.14, make: moustache, task: 'Bigode na condessa', room: 'Hall', doing: 'Desenhando o bigode', noise: 'Rabisco, rabisco, rabisco…', sound: 'scribble' },
    whoopee: { f: 0, x: 21.8, y: 0.5, z: 3.65, turn: W, make: whoopee, task: 'Almofada de pum na poltrona', room: 'Biblioteca', doing: 'Enchendo a almofada', noise: 'Pfff… prrr… pfff…', sound: 'whoopee' },
    chicken: { f: 0, x: 14.95, y: 0.92, z: 15.95, turn: S, make: chicken, task: 'Galinha de borracha na bancada', room: 'Cozinha', doing: 'Temperando a galinha', noise: 'Fuém! Fuém! Fuém!', sound: 'squeak' },
    duck: { f: 1, x: 12.4, y: 0.42, z: 6.8, turn: E, make: rubberDuck, task: 'Patinho no vaso sanitário', room: 'Banheiro', doing: 'Dando banho no patinho', noise: 'Nhec, nhec… splash!', sound: 'squeak' },
    underpants: { f: 1, x: 13.86, y: 1.0, z: 12.15, turn: W, size: 1.3, make: underpants, task: 'Cueca na armadura', room: 'Quarto do general', doing: 'Vestindo a armadura', noise: 'Flap! Clanc! Flap!', sound: 'sheet-on' },
  },
  lobby: {
    camera: [6.4, 1.35, 3.4],
    look: [4.7, 0.95, 7.6],
    // From the middle to the ends, so that nobody covers anybody.
    seats: [[5.14, 7.85], [4.16, 7.56], [6.08, 8.34], [3.13, 7.25], [7.01, 8.5], [2.06, 6.93]],
  },
}
