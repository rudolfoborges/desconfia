import * as THREE from 'three'
import type { HouseView } from './house'
import { box, paint, part } from './models'
import type { ThingState } from './types'

// The prescription painted in pieces over the walls. The server throws the drawing and sends only the pieces, so nobody finds
// the spot by looking at what the page received.

/** Signs and handrails are up to this far from the wall. The paint goes over them. */
const OVER = 0.12

/** Every point comes a bit closer to the eye, along the line of sight: it stays at the same place on the screen, and in front of the signs. */
function brush() {
  const m = new THREE.MeshLambertMaterial({ color: 0x2447c8, emissive: 0x2447c8, emissiveIntensity: 0.42, side: THREE.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      mvPosition.xyz *= 1.0 - ${OVER} / max(length(mvPosition.xyz), ${OVER * 4});
      gl_Position = projectionMatrix * mvPosition;`)
  }
  return m
}

export class Scrawl {
  private mesh?: THREE.Mesh
  private prints?: THREE.Group
  private age = 0

  constructor(private view: HouseView) {}

  /** Each piece has four corners, with x, y and z. */
  paint(f: number, pieces: number[][]) {
    this.mesh?.removeFromParent()
    this.mesh?.geometry.dispose()
    if (!pieces.length) return void (this.mesh = undefined)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pieces.flat(), 3))
    geo.setIndex(pieces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => 4 * i + k)))
    geo.computeVertexNormals()
    this.mesh = new THREE.Mesh(geo, this.mesh?.material ?? brush())
    this.mesh.frustumCulled = false
    this.view.floorOf(f).add(this.mesh)
  }

  /** The footprints of whoever wrote it, for a group that is lost. */
  update(dt: number, at?: ThingState) {
    if (!at) {
      if (this.prints) this.prints.visible = false
      return
    }
    if (!this.prints) {
      this.prints = new THREE.Group()
      for (const s of [-1, 1]) this.prints.add(part(box(0.12, 0.012, 0.2), paint(0xffd25e, 0.9), [s * 0.12, 0.012, -0.05]), part(box(0.1, 0.012, 0.09), paint(0xffd25e, 0.9), [s * 0.12, 0.012, 0.14]))
      this.prints.add(part(new THREE.RingGeometry(0.38, 0.44, 24), paint(0xffd25e, 0.9), [0, 0.014, 0], [-Math.PI / 2, 0, 0]))
      this.view.floorOf(at.f).add(this.prints)
    }
    this.age += dt
    this.prints.visible = true
    this.prints.position.set(at.x, 0, at.z)
    this.prints.rotation.y = at.yaw
    this.prints.scale.setScalar(1 + Math.sin(this.age * 4) * 0.08)
  }
}
