import * as THREE from 'three'
import type { HouseView } from './house'
import { box, color, paint, part, tube } from './models'
import { lettering } from './props'
import { surface } from './surfaces'

// Enfeites de parede e de chão que servem a qualquer cenário.

/** O giro de um quadro pendurado em cada parede: norte, sul, oeste e leste. */
export const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2]

export function picture(view: HouseView, f: number, name: string, x: number, y: number, z: number, turn: number, size = 1.1) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  g.add(part(box(size + 0.18, size + 0.18, 0.07), paint(color.mustard, 0.08)), part(new THREE.PlaneGeometry(size, size), surface(name, { repeat: false }), [0, 0, 0.04]))
  g.rotation.z = (x % 1) * 0.08 - 0.03 // nenhum quadro está reto
  view.add(f, g)
}

/** Janela com lua. `broken` é por onde alguém costuma entrar. */
export function moonWindow(view: HouseView, f: number, x: number, z: number, turn: number, { broken = false, curtain = false } = {}) {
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
export function backDoor(view: HouseView, f: number, x: number, z: number, turn: number, tint = color.woodLight) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = turn
  g.add(part(box(1.2, 2.2, 0.08), paint(tint), [0, 1.1, 0]), part(new THREE.IcosahedronGeometry(0.06, 0), paint(color.mustard), [0.42, 1.05, 0.07]))
  for (const y of [0.6, 1.6]) g.add(part(box(0.86, 0.72, 0.03), paint(color.wood), [0, y, 0.045]))
  for (const s of [-1, 1]) g.add(part(box(0.1, 2.3, 0.12), paint(color.woodDark), [s * 0.65, 1.15, 0]))
  g.add(part(box(1.4, 0.1, 0.12), paint(color.woodDark), [0, 2.28, 0]))
  view.add(f, g)
}

export function rug(view: HouseView, f: number, x: number, z: number, w: number, d: number, name = 'tapete') {
  const mesh = part(new THREE.PlaneGeometry(w, d), surface(name), [x, 0.012, z], [-Math.PI / 2, 0, 0])
  const uv = (mesh.geometry as THREE.BufferGeometry).attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.7, (uv.getY(i) * d) / 1.7)
  view.add(f, mesh)
}

/** Plaquinha de parede. */
export function sign(view: HouseView, f: number, text: string, x: number, y: number, z: number, turn: number, w = 0.6, h = 0.24, { back = '#1f3d37', front = '#eab13c' } = {}) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  const face = lettering(text, w, h, { back, front })
  face.position.z = 0.025
  g.add(part(box(w + 0.06, h + 0.06, 0.03), paint(color.mustard, 0.1)), face)
  view.add(f, g)
}
