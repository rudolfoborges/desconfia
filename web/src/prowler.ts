import * as THREE from 'three'
import { Killer } from './killer'
import type { Hunter } from './map'
import { nameTag } from './models'
import type { Plan } from './plan'
import { scene, towards } from './stage'
import type { KillerState, Spot } from './types'

// The same numbers as server/internal/game/killer.go.
const SIGHT = 7
const HALF = (110 / 2) * (Math.PI / 180)
const RAYS = 30

/** The edge of what he sees, with the walls already taken out; d is the distance to it. */
function sightEdge(plan: Plan, spot: Spot, yaw: number) {
  return Array.from({ length: RAYS + 1 }, (_, i) => {
    const a = yaw - HALF + (2 * HALF * i) / RAYS
    const [dx, dz] = [-Math.sin(a), -Math.cos(a)]
    const d = plan.sight(spot, dx, dz, SIGHT)
    return { x: spot.x + dx * d, z: spot.z + dz * d, d }
  })
}

/** The killer loose in the house: the body, the mumbling and the fan on the floor that shows how far he sees. */
export class Prowler {
  readonly killer = new Killer()
  /** Where he is and how far he sees, for the map. Out of the house, he does not exist. */
  hunter?: Hunter
  private lift = new THREE.Group()
  private fan: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private speech?: { sprite: THREE.Sprite; until: number }

  constructor() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 4).fill(1), 4))
    geo.setIndex(Array.from({ length: RAYS }, (_, i) => [0, i + 2, i + 1]).flat())
    this.fan = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff5a3c, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false }))
    this.fan.frustumCulled = false
    this.fan.visible = false
    this.lift.add(this.killer.root)
    scene.add(this.lift, this.fan)
  }

  /** The height of the floor under him. */
  get height() {
    return this.lift.position.y
  }

  get at() {
    return this.killer.root.position
  }

  say(text: string) {
    if (this.speech) this.killer.root.remove(this.speech.sprite)
    const sprite = nameTag(text, '#f1e6cf')
    sprite.scale.set(2.6, 0.49, 1)
    sprite.position.y = 3.05
    this.killer.root.add(sprite)
    this.speech = { sprite, until: performance.now() + 3000 }
  }

  draw(dt: number, k: KillerState | null, plan: Plan, sees: (f: number) => boolean) {
    const { killer } = this
    if (this.speech && performance.now() > this.speech.until) {
      killer.root.remove(this.speech.sprite)
      this.speech = undefined
    }
    if (this.speech) this.speech.sprite.visible = !!k
    if (!k) {
      killer.visible = this.fan.visible = false
      this.hunter = undefined
      return
    }
    const fresh = !killer.visible
    if (fresh) {
      killer.root.position.set(k.x, 0, k.z)
      killer.root.rotation.y = k.yaw
    }
    killer.visible = true
    killer.crowned = !!k.crown
    killer.ill = k.ill ?? ''
    this.lift.visible = sees(k.f)
    const moving = towards(killer.root, k.x, k.z, k.yaw, dt, 5)
    const spot = { x: killer.root.position.x, z: killer.root.position.z, f: k.f }
    const height = plan.height(spot)
    this.lift.position.y += (height - this.lift.position.y) * (fresh ? 1 : Math.min(1, dt * 14))
    killer.update(dt, moving, k.fall, k.sniff, k.sick)

    const edge = k.blind ? [] : sightEdge(plan, spot, k.yaw)
    this.hunter = { ...spot, fall: k.fall, edge }
    this.fan.visible = edge.length > 0 && sees(k.f)
    if (this.fan.visible) this.spread(spot, edge, height)
  }

  private spread(spot: Spot, edge: ReturnType<typeof sightEdge>, height: number) {
    const [pos, tint] = [this.fan.geometry.attributes.position, this.fan.geometry.attributes.color]
    pos.setXYZ(0, spot.x, height + 0.03, spot.z)
    tint.setW(0, 0.75)
    edge.forEach(({ x, z, d }, i) => {
      pos.setXYZ(i + 1, x, height + 0.03, z)
      tint.setW(i + 1, 0.75 - (d / SIGHT) * 0.6)
    })
    pos.needsUpdate = tint.needsUpdate = true
  }
}
