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

/** Dust goes away close to the eyes. Whoever stands in the light would see everything through it. */
function airy(material: THREE.Material) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float away;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\naway = length(mvPosition.xyz);')
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float away;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight *= smoothstep(0.8, 2.6, away);\n#include <opaque_fragment>')
  }
  return material
}

/** The color on the floor, and of the dust in the air. */
type Moon = [floor: number, air: number]
const VIOLET: Moon = [0x7d8cff, 0x5a68d8]

const moons = new Map<Moon, { panes: THREE.Material; dust: THREE.Material }>()
const moon = (tint: Moon) => moons.get(tint) ?? moons.set(tint, {
  panes: shine(tint[0], (u, v) => 0.26 * (band(0.1, 0.46, 0.05, u) + band(0.54, 0.9, 0.05, u)) * (band(0.1, 0.46, 0.05, v) + band(0.54, 0.9, 0.05, v))),
  dust: airy(shine(tint[1], (u, v) => 0.045 * band(0.14, 0.86, 0.12, u) * v)),
}).get(tint)!

const COALS = 0xff7a2a
const spots = new Map<number, THREE.Material>()
const spot = (tint: number) => spots.get(tint) ?? spots.set(tint, shine(tint, (u, v) => 0.32 * (1 - smooth(0, 0.48, Math.hypot(u - 0.5, v - 0.5))))).get(tint)!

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
export function moonlight(view: HouseView, f: number, x: number, z: number, turn: number, tint = VIOLET) {
  if (!view.gloom) return
  const { panes, dust } = moon(tint)
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = turn
  g.add(part(sheet([-0.25, 0.02, 0.9, 0.95, 0.02, 0.9, 0.15, 0.02, 2.7, 1.45, 0.02, 2.7]), panes))
  for (const px of [-0.45, 0.05, 0.5]) g.add(part(sheet([px, 2.55, 0.08, px + 0.02, 0.95, 0.08, px + 0.7, 0.05, 2.7, px + 0.45, 0.05, 0.9]), dust))
  view.add(f, g)
}

/** What a fire, or water with a light in it, draws on the floor around it. Takes the middle of the light. */
export function embers(view: HouseView, f: number, x: number, z: number, { tint = COALS, w = 3.4, d = 3.8 } = {}) {
  const g = new THREE.Group()
  if (view.gloom) g.add(part(new THREE.PlaneGeometry(w, d), spot(tint), [x, 0.022, z], [-Math.PI / 2, 0, 0]))
  view.add(f, g)
  return g
}

/** The moon through a porthole. Whoever has it moves the map, and the light slides on the floor. */
export const roundBeam = () => shine(0x8fc4ff, (u, v) => 0.2 * (1 - smooth(0.16, 0.25, Math.hypot(u - 0.5, v - 0.5))))

/** Where the light of a porthole falls, with the wall behind it and room to slide. Its middle is at [0.15, 1.55]. */
export const roundPatch = (material: THREE.Material) => part(sheet([-0.75, 0.03, 0.2, 1.05, 0.03, 0.2, -0.75, 0.03, 2.9, 1.05, 0.03, 2.9]), material)
