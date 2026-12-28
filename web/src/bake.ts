import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { coat, glows } from './models'

/** Only the triangles of a part of the geometry, without an index. */
function slice(geo: THREE.BufferGeometry, start: number, count: number) {
  const out = new THREE.BufferGeometry()
  for (const name of ['position', 'normal', 'uv'] as const) {
    const a = geo.attributes[name] as THREE.BufferAttribute
    out.setAttribute(name, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize, a.normalized))
  }
  return out
}

/**
 * Joins everything that does not move into one mesh for each material. The house has thousands of pieces, and what makes a phone choke is too many meshes, not too many triangles. A group marked with userData.moves keeps what is in it, joined apart.
 * With `coated`, the plain colours of paint() go into one mesh too. Where there are shadows and reflections, every mesh is drawn many times in a frame, and a floor has some eighty colours.
 */
export function bake(root: THREE.Object3D, coated = false) {
  const loose: THREE.Object3D[] = []
  root.traverse((o) => o !== root && o.userData.moves && loose.push(o))
  root.updateMatrixWorld(true)
  for (const o of [root, ...loose]) merge(o, coated)
}

/** The colour of a material in every vertex, to draw it with the others. */
function dye(geo: THREE.BufferGeometry, { color: { r, g, b } }: THREE.MeshLambertMaterial, glow: number) {
  const { count } = geo.attributes.position
  const tint = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) tint.set([r, g, b, glow], i * 4)
  geo.setAttribute('color', new THREE.BufferAttribute(tint, 4))
  return geo
}

function merge(root: THREE.Object3D, coated: boolean) {
  const toRoot = root.matrixWorld.clone().invert()
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const used: THREE.Mesh[] = []

  const visit = (o: THREE.Object3D) => {
    if ((o !== root && o.userData.moves) || o instanceof THREE.InstancedMesh) return
    if (o instanceof THREE.Mesh) {
      const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()) as THREE.BufferGeometry
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld))
      const materials: THREE.Material[] = [o.material].flat()
      const parts = Array.isArray(o.material) ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }]
      for (const g of parts) {
        const m = materials[g.materialIndex ?? 0]
        const glow = coated ? glows.get(m) : undefined
        const cut = slice(geo, g.start, g.count)
        const key = glow === undefined ? m : coat
        byMaterial.set(key, [...(byMaterial.get(key) ?? []), glow === undefined ? cut : dye(cut, m as THREE.MeshLambertMaterial, glow)])
      }
      used.push(o)
    }
    o.children.forEach(visit)
  }
  visit(root)

  for (const o of used) o.removeFromParent()
  for (const [material, parts] of byMaterial) root.add(new THREE.Mesh(mergeGeometries(parts), material))
}
