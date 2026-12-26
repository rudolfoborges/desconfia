import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Só os triângulos de um pedaço da geometria, sem índice. */
function slice(geo: THREE.BufferGeometry, start: number, count: number) {
  const out = new THREE.BufferGeometry()
  for (const name of ['position', 'normal', 'uv'] as const) {
    const a = geo.attributes[name] as THREE.BufferAttribute
    out.setAttribute(name, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize, a.normalized))
  }
  return out
}

/**
 * Junta tudo que não se mexe em uma malha por material. A casa tem milhares de peças,
 * e o celular engasga com muitas malhas, não com muitos triângulos.
 * O que está em um grupo marcado com userData.moves fica nele, e é juntado à parte.
 */
export function bake(root: THREE.Object3D) {
  const loose: THREE.Object3D[] = []
  root.traverse((o) => o !== root && o.userData.moves && loose.push(o))
  root.updateMatrixWorld(true)
  for (const o of [root, ...loose]) merge(o)
}

function merge(root: THREE.Object3D) {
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
        byMaterial.set(m, [...(byMaterial.get(m) ?? []), slice(geo, g.start, g.count)])
      }
      used.push(o)
    }
    o.children.forEach(visit)
  }
  visit(root)

  for (const o of used) o.removeFromParent()
  for (const [material, parts] of byMaterial) root.add(new THREE.Mesh(mergeGeometries(parts), material))
}
