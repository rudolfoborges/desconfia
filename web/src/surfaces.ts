import * as THREE from 'three'
import { image } from './assets'

const made = new Map<string, THREE.MeshLambertMaterial>()

/** A material with an image of public/img. The same request gives back the same material. */
export function surface(name: string, { repeat = true, tint = 0xffffff } = {}) {
  const key = `${name}:${repeat}:${tint}`
  let m = made.get(key)
  if (!m) {
    const map = new THREE.Texture(image(name))
    map.needsUpdate = true
    map.colorSpace = THREE.SRGBColorSpace
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 4
    m = new THREE.MeshLambertMaterial({ map, color: tint })
    made.set(key, m)
  }
  return m
}

/** A box with the texture to scale: one tile every `tile` meters. */
export function tiledBox(w: number, h: number, d: number, tile: number) {
  const geo = new THREE.BoxGeometry(w, h, d)
  const uv = geo.attributes.uv
  const faces: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  faces.forEach(([u, v], f) => {
    for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, (uv.getX(i) * u) / tile, (uv.getY(i) * v) / tile)
  })
  return geo
}
