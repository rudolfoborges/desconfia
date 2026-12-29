import * as THREE from 'three'
import type { HouseView } from './house'
import { part } from './models'

// Light that is only drawn, for the places with shadows (gloom.ts): the moon through a window and the coals of a fireplace.
// A real light for each one would be too much for a phone, and these are still there when the power goes out.

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** 1 between two points and 0 outside, with a soft edge. */
const band = (from: number, to: number, edge: number, x: number) => smooth(from - edge, from + edge, x) * (1 - smooth(to - edge, to + edge, x))

/** Light added to what is behind it. Drawn point by point, because the blur of a canvas does not exist in every Safari. */
function shine(tint: number, light: (u: number, v: number) => number, size = 64) {
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const l = 255 * light(((i % size) + 0.5) / size, (Math.floor(i / size) + 0.5) / size)
    data.set([l, l, l, 255], i * 4)
  }
  const map = new THREE.DataTexture(data, size, size)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return new THREE.MeshBasicMaterial({ map, color: tint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })
}

let made: { panes: THREE.Material; dust: THREE.Material; coals: THREE.Material } | undefined
const lights = () => (made ??= {
  panes: shine(0x7d8cff, (u, v) => 0.26 * (band(0.1, 0.46, 0.05, u) + band(0.54, 0.9, 0.05, u)) * (band(0.1, 0.46, 0.05, v) + band(0.54, 0.9, 0.05, v))),
  dust: shine(0x5a68d8, (u, v) => 0.045 * band(0.14, 0.86, 0.12, u) * v),
  coals: shine(0xff7a2a, (u, v) => 0.32 * (1 - smooth(0, 0.48, Math.hypot(u - 0.5, v - 0.5)))),
})

/** Four corners: the two of the top, and the two of the bottom. */
function sheet(corners: number[]) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2))
  geo.setIndex([0, 2, 1, 2, 3, 1])
  return geo
}

/** What the moon draws on the floor through a window, and the dust in the way. Takes the same place and turn as the moonWindow. */
export function moonlight(view: HouseView, f: number, x: number, z: number, turn: number) {
  if (!view.gloom) return
  const { panes, dust } = lights()
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = turn
  g.add(part(sheet([-0.25, 0.02, 0.9, 0.95, 0.02, 0.9, 0.15, 0.02, 2.7, 1.45, 0.02, 2.7]), panes))
  for (const px of [-0.45, 0.05, 0.5]) g.add(part(sheet([px, 2.55, 0.08, px + 0.02, 0.95, 0.08, px + 0.7, 0.05, 2.7, px + 0.45, 0.05, 0.9]), dust))
  view.add(f, g)
}

/** The coals on the floor in front of a fireplace, that faces +x. */
export function embers(view: HouseView, f: number, x: number, z: number) {
  if (view.gloom) view.add(f, part(new THREE.PlaneGeometry(3.4, 3.8), lights().coals, [x + 0.9, 0.022, z], [-Math.PI / 2, 0, 0]))
}
