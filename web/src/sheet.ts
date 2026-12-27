import * as THREE from 'three'
import { paint, peekingEyes } from './models'

const SIDES = 22
/** Radius and height of the cloth, from the top of the head to the floor. */
const PROFILE: [number, number][] = [[0.09, 1.86], [0.17, 1.8], [0.215, 1.68], [0.225, 1.52], [0.25, 1.38], [0.33, 1.24], [0.375, 1.02], [0.41, 0.74], [0.455, 0.4], [0.52, 0.05]]

/** Whoever goes around under the ghost sheet. It is the same for everybody, because nobody should know who is in there. */
export class Ghost {
  readonly root = new THREE.Group()
  private body = new THREE.Group()
  private cloth = new THREE.BufferGeometry()
  private clock = Math.random() * 20
  private walk = 0
  private step = 0
  private tip = 0
  private drag = 0
  private jump = 0

  constructor() {
    const count = PROFILE.length * SIDES + 1
    this.cloth.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage))
    const faces: number[] = []
    const at = (ring: number, side: number) => 1 + ring * SIDES + (side % SIDES)
    for (let s = 0; s < SIDES; s++) {
      faces.push(0, at(0, s), at(0, s + 1))
      for (let r = 0; r + 1 < PROFILE.length; r++) faces.push(at(r, s), at(r + 1, s), at(r, s + 1), at(r, s + 1), at(r + 1, s), at(r + 1, s + 1))
    }
    this.cloth.setIndex(faces)
    this.drape()
    this.cloth.computeVertexNormals()
    const mesh = new THREE.Mesh(this.cloth, paint(0xe9e2d6, 0.16))
    mesh.frustumCulled = false
    this.body.add(mesh)

    const dark = paint(0x120b18)
    for (const side of [-1, 1]) {
      const hole = new THREE.Mesh(new THREE.CircleGeometry(side < 0 ? 0.078 : 0.066, 9), dark)
      hole.position.set(side * 0.088, 1.585, -0.232)
      hole.rotation.set(0, Math.PI + side * -0.3, side * 0.3)
      hole.scale.y = 1.25
      this.body.add(hole)
    }
    const eyes = peekingEyes()
    eyes.scale.setScalar(0.52)
    eyes.position.set(0, 1.585, -0.205)
    eyes.children.forEach((c) => (c.position.x *= 1.65))
    this.body.add(eyes)
    this.root.rotation.order = 'YXZ'
    this.root.add(this.body)
    this.root.visible = false
  }

  /** The folds, deeper towards the floor, and the hem that swings late. */
  private drape() {
    const pos = this.cloth.attributes.position as THREE.BufferAttribute
    pos.setXYZ(0, 0, 1.885, 0)
    PROFILE.forEach(([radius, height], r) => {
      const low = r / (PROFILE.length - 1)
      const fold = 0.015 + low * low * 0.13
      const late = low * low * this.drag
      for (let s = 0; s < SIDES; s++) {
        const a = (s / SIDES) * Math.PI * 2
        const wide = radius * (1 + fold * Math.cos(a * 7 + low * 1.4) + fold * 0.5 * Math.sin(a * 3 - this.clock * (0.8 + this.walk * 3)) * (0.3 + this.walk))
        const hem = low > 0.8 ? Math.cos(a * 7) * 0.025 + Math.abs(Math.sin(a * 2 + this.step)) * 0.09 * this.walk : 0
        pos.setXYZ(1 + r * SIDES + s, Math.sin(a) * wide, height + hem, Math.cos(a) * wide + late)
      }
    })
    pos.needsUpdate = true
  }

  hop() {
    this.jump = 0.42
  }

  update(dt: number, speed: number, fallen: boolean) {
    this.clock += dt
    this.walk += (Math.min(1, speed / 1.5) - this.walk) * Math.min(1, dt * 8)
    this.step += dt * (3 + speed * 2.6) * (speed > 0.05 ? 1 : 0)
    this.drag += (Math.min(0.32, speed * 0.075) - this.drag) * Math.min(1, dt * 5)
    this.tip += ((fallen ? 1 : 0) - this.tip) * Math.min(1, dt * 12)
    this.jump = Math.max(0, this.jump - dt)
    this.drape()
    const { walk, step, clock } = this
    this.body.position.y = Math.abs(Math.sin(step)) * 0.06 * walk + Math.sin((this.jump / 0.42) * Math.PI) * 0.5
    // Standing still, whoever is inside shakes a little.
    this.body.rotation.set(-0.05 * walk, 0, Math.sin(step) * 0.07 * walk + Math.sin(clock * 23) * 0.004 * (1 - walk))
    this.root.rotation.x = -this.tip * 1.5
    this.root.position.y = this.tip * 0.3
  }
}
