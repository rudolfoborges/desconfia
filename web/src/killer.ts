import * as THREE from 'three'
import { balance, crown } from './crown'
import { color, paint, part, tube } from './models'
import { Legs } from './legs'
import { carries } from './outbreak'
import { elbow, Rig } from './rig'

const HEIGHT = 2.5
const STRIDE = 1.7 // meters walked until the same foot lands again
const PLANTED = 0.62 // the part of the cycle with the foot on the floor

/** Seconds. The same as killerSneeze and killerNap, in outbreak.go. */
const [SNEEZE, NAP] = [1.1, 2.6]

export class Killer {
  root = new THREE.Group()
  lamp = new THREE.PointLight(0xffc765, 0, 9, 1.6)
  private body = new THREE.Group()
  private lantern = new THREE.Group()
  private hand = new THREE.Vector3()
  private rig?: Rig
  private legs!: Legs
  private cycle = 0
  private clock = 0
  private walk = 0
  private tip = 0
  private lean = 0
  private queasy = 0
  private crown = crown()
  private hat = new THREE.Vector3()
  private gaze = new THREE.Quaternion()
  private spin = new THREE.Quaternion()
  /** Nobody deserved the crown in the last match, so he wears it. */
  crowned = false
  /** A key of `illnesses`. */
  ill = ''
  private wobble = 0
  private nap = 0
  private nose = 0

  constructor() {
    const iron = paint(0x24262c)
    this.lantern.add(
      part(tube(0.11, 0.13, 0.26, 6), paint(0xffc765, 1), [0, -0.3, 0]),
      part(tube(0.15, 0.15, 0.04, 6), iron, [0, -0.16, 0]),
      part(tube(0.16, 0.16, 0.04, 6), iron, [0, -0.45, 0]),
      part(new THREE.TorusGeometry(0.08, 0.014, 4, 8), paint(color.mustard), [0, -0.07, 0]),
    )
    this.root.rotation.order = 'YXZ' // falls to where he is looking
    this.crown.scale.setScalar(1.25)
    this.body.add(this.crown)
    this.root.add(this.body, this.lantern, this.lamp)
    this.visible = false
  }

  /** Puts the model on. Only after the loading. */
  dress() {
    this.rig = new Rig('assassino', HEIGHT)
    this.hat = this.rig.top().sub(this.rig.rest('Head'))
    this.hat.y -= 0.05
    this.legs = new Legs(this.rig, { planted: PLANTED, lift: 0.3 })
    this.body.add(this.rig.model)
  }

  /** Once, with everything he has. */
  sneeze() {
    this.nose = SNEEZE
  }

  doze() {
    this.nap = NAP
  }

  /** Something else on top of the hat, in the place of the crown. */
  disguise(o: THREE.Group) {
    this.crown.removeFromParent()
    this.crown = o
    this.crown.scale.setScalar(1.25)
    this.crowned = true
    this.body.add(o)
  }

  get visible() {
    return this.body.visible
  }

  /** The light is always in the scene, only turned off: if it came in with him, the whole house would freeze to build the lights again. */
  set visible(on: boolean) {
    this.body.visible = this.lantern.visible = on
    this.lamp.intensity = on ? 16 : 0
  }

  /** `speed` is the real one, in meters per second: the step follows the floor and the foot does not slide. */
  update(dt: number, speed: number, fallen: boolean, sniffing = false, sick = false) {
    const rig = this.rig
    if (!rig) return
    this.clock += dt
    this.cycle += (speed * dt) / STRIDE
    this.walk += (Math.min(1, speed / 0.6) - this.walk) * Math.min(1, dt * 7)
    this.tip += ((fallen ? 1 : 0) - this.tip) * Math.min(1, dt * 11)
    this.lean += ((sniffing ? 1 : 0) - this.lean) * Math.min(1, dt * 5)
    this.queasy += ((sick ? 1 : 0) - this.queasy) * Math.min(1, dt * 4)
    const { clock, tip, lean, queasy } = this
    const snort = Math.max(0, Math.sin(clock * 11)) * lean // each sniff pulls the head
    const up = 1 - tip
    const walk = this.walk * up
    const beat = (lag: number, times = 1) => Math.cos((this.cycle - lag) * Math.PI * 2 * times)

    // The hips go down enough for the long legs to reach the step, and up when they pass over the foot.
    const drop = (0.03 + walk * (0.13 - beat(PLANTED / 2, 2) * 0.035)) * up
    this.body.position.y = -drop

    this.wobble += ((carries(this.ill, 'jelly') ? 1 : 0) - this.wobble) * Math.min(1, dt * 4)
    this.body.position.x = Math.sin(clock * 3.6 + 0.8) * 0.16 * this.wobble * up
    this.body.rotation.z = Math.sin(clock * 3.6) * 0.16 * this.wobble * up
    this.nose = Math.max(0, this.nose - dt)
    this.nap = Math.max(0, this.nap - dt)
    const after = SNEEZE - this.nose
    const achoo = this.nose <= 0 ? 0 : after < 0.18 ? -after / 0.18 : Math.max(0, 1 - (after - 0.18) / (SNEEZE - 0.18)) ** 2
    const nod = Math.min(1, this.nap * 4, (NAP - this.nap) * 2.5) * (1 + Math.sin(clock * 3) * 0.12)
    this.legs.pose(this.cycle, STRIDE, walk, drop, tip)

    // The trunk turns against the legs, and the weight falls to the side of the foot on the floor.
    rig.turn('Waist', -0.12 * up - lean * 0.75 - queasy * (0.3 - lean * 0.2) - achoo * 0.75 - nod * 0.3, beat(0) * 0.1 * walk, beat(PLANTED / 2) * 0.05 * walk)
    rig.turn('Spine02', -0.12 * up - lean * 0.3 + tip * 0.25 + beat(0.1, 2) * 0.03 * walk, beat(0.04) * 0.08 * walk)
    // The head searches slowly, and the beak always gets there a bit later.
    rig.turn('Head', 0.16 * up - achoo * 0.4 - nod * 0.85 + lean * 0.55 + snort * 0.14 + tip * 1.15 - beat(0.18, 2) * 0.05 * walk, Math.sin(clock * (0.9 + lean * 1.6)) * (0.6 - lean * 0.3) * up - beat(0.04) * 0.14 * walk, Math.sin(clock * 1.7) * 0.07)

    // One hand gropes in the dark, and the other carries the lantern. In a fall, both fly.
    // Seasick, the free hand holds what is left of the shrimp.
    rig.turn('L_Upperarm', (0.7 + queasy * 0.45 - beat(0.05) * 0.3 * walk) * up + tip * 2.5, 0, (0.3 + Math.sin(clock * 1.3) * 0.1) * up - tip * 0.4)
    rig.bend('L_Forearm', elbow.L, (0.85 + queasy * 1.1 - beat(0.12) * 0.25 * walk + Math.sin(clock * 2.1) * 0.08) * up + 0.1)
    rig.turn('R_Upperarm', (0.8 + beat(0.05) * 0.1 * walk) * up + tip * 2.6, 0, -0.35 * up + tip * 0.5)
    rig.bend('R_Forearm', elbow.R, (0.8 + beat(0.12) * 0.08 * walk) * up + 0.1)

    this.root.rotation.x = -tip * 1.45
    this.root.position.y = tip * 0.38

    this.crown.visible = this.crowned
    if (this.crowned) {
      rig.bone('Head')?.getWorldPosition(this.hand)
      rig.facing('Head', this.gaze).premultiply(this.body.getWorldQuaternion(this.spin).invert())
      balance(this.crown, this.body.worldToLocal(this.hand), this.gaze, this.hat, beat(0.3) * 0.08 * walk)
    }
    rig.bone('R_Mid1')?.getWorldPosition(this.hand)
    this.lantern.position.copy(this.root.worldToLocal(this.hand))
    this.lamp.position.copy(this.lantern.position).y -= 0.3
    this.lantern.rotation.set(beat(0.2) * 0.2 * walk + tip * 0.25, 0, beat(0.3) * 0.12 * walk)
  }
}
