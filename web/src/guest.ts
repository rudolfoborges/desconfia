import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { collarBell } from './bell'
import { emptyHands, Hands, PEG, type Load } from './carried'
import { characterOf } from './characters'
import { balance, crown } from './crown'
import { gownFor } from './gown'
import { bracelets } from './hospital-airlock'
import { bandages } from './hospital-mummy'
import { Legs } from './legs'
import { Mime } from './mime'
import { ball, paint, part } from './models'
import { carries } from './outbreak'
import { elbow, Rig } from './rig'
import type { Soup } from './types'

/** Uma mola frouxa: passa do ponto e volta, que é o que faz o corpo parecer mole. */
class Spring {
  value = 0
  private speed = 0

  step(dt: number, target: number, stiffness: number, damping: number) {
    this.speed += ((target - this.value) * stiffness - this.speed * damping) * dt
    this.value += this.speed * dt
    return this.value
  }
}

const sideways = new THREE.Vector3(1, 0, 0)
/** Seconds from the head going back to the head being up again. */
const SNEEZE = 0.9
const near = (from: number, to: number, rate: number) => from + (to - from) * Math.min(1, rate)

/** Personagem de quem joga: pernas que pisam de verdade e, da cintura para cima, um boneco de pano. */
export class Guest {
  root = new THREE.Group()
  private body = new THREE.Group()
  private rig: Rig
  private legs: Legs
  private last = new THREE.Vector3()
  private lastYaw = 0
  private local = new THREE.Vector3()
  private springs = { ahead: new Spring(), side: new Spring(), twist: new Spring(), hop: new Spring(), head: new Spring() }
  private clock = Math.random() * 20
  private cycle = Math.random()
  private walk = 0
  private panic = 0
  private tip = 0
  private pointing = 0
  private jump = 0
  /** Quanto a cabeça inchou e quanto o corpo afinou, de 0 a 1. */
  private big = new Spring()
  private thin = new Spring()
  private soup: Soup = ''
  private ill = ''
  private shape = ''
  /** What the vials did: the head, the height and the girth, from -1 to 1. */
  private build = [0, 0, 0]
  private grown = [new Spring(), new Spring(), new Spring()]
  private band?: THREE.Mesh
  private mime = new Mime()
  /** In the chair of the doctor, with cotton in the ears. */
  private seat = 0
  private seated = false
  private cotton?: THREE.Mesh[]
  /** The bandage that ties this body to a column, and for how long. */
  private ties?: THREE.Mesh
  private tied = 0
  private gown?: THREE.Group
  private paper = new Spring()
  private wobble = new Spring()
  private drowse = 0
  private nose = 0
  private load = emptyHands
  private hands = new Hands()
  private grip = new THREE.Vector3()
  private other = new THREE.Vector3()
  private gaze = new THREE.Quaternion()
  private spin = new THREE.Quaternion()
  private bell = collarBell()
  private crown = crown()
  /** From the bone of the head to the top of the hat. */
  private hat: THREE.Vector3
  private belt: ReturnType<Rig['belt']>

  constructor(private id: string) {
    this.rig = new Rig(id, characterOf(id).height)
    this.hat = this.rig.top().sub(this.rig.rest('Head'))
    this.hat.y -= 0.035
    this.belt = this.rig.belt()
    this.legs = new Legs(this.rig, { planted: 0.52, lift: 0.17 })
    this.body.add(this.rig.model)
    this.root.rotation.order = 'YXZ' // cai para onde está olhando
    this.bell.visible = false
    this.root.add(this.body, this.hands.root, this.bell, this.crown)
  }

  /** O que muda no corpo: o que está nas mãos, o efeito da sopa e o sino no pescoço. */
  dress(load: Load, soup: Soup, bell: boolean, ill = '', shape = '', build = '') {
    this.ill = ill
    this.shape = shape
    this.build.forEach((_, i) => (this.build[i] = { '+': 1, '-': -1 }[build[i]] ?? 0))
    this.load = load
    this.bell.visible = bell
    this.soup = soup
  }

  /** The bracelet of the quarantine, big enough to be seen from the other side of the glass. 0 takes it off. */
  wear(pair: number) {
    if (pair && !this.band) {
      const { at, x, z } = this.belt
      const hoop = new THREE.TorusGeometry(1, 0.13, 7, 24).rotateX(Math.PI / 2).scale(x + 0.035, 0.42, z + 0.035)
      this.band = part(hoop, paint(bracelets[1].tint, 0.9), [at.x, at.y, at.z])
      this.body.add(this.band)
    }
    if (!this.band) return
    this.band.visible = pair > 0
    if (pair) this.band.material = paint(bracelets[pair].tint, 0.9)
  }

  /** One of the gestures of the consultation. */
  act(gesture: number) {
    this.mime.start(gesture)
  }

  laugh(on: boolean) {
    this.mime.merry = on
  }

  sit(on: boolean) {
    this.seated = on
    if (on && !this.cotton) {
      this.cotton = this.rig.ears().map((at) => {
        const plug = part(ball(0.075, 1), paint(0xf4f1ea, 0.35))
        plug.userData.at = at
        this.root.add(plug)
        return plug
      })
    }
    for (const plug of this.cotton ?? []) plug.visible = on
  }

  tie(end: number, seconds: number) {
    this.tied = seconds
    if (!this.ties) {
      const { at, x, z } = this.belt
      // From the hips to the shoulders, each turn a bit crooked
      const turns = [-0.13, -0.01, 0.11, 0.23].map((y, i) => new THREE.CylinderGeometry(1, 1, 0.1, 14).scale(x + 0.09 - i * 0.008, 1, z + 0.09 - i * 0.008).rotateZ(i % 2 ? 0.16 : -0.13).translate(0, y, 0))
      this.ties = part(mergeGeometries(turns), paint(bandages[0].tint, 0.35), [at.x, at.y, at.z])
      this.body.add(this.ties)
    }
    this.ties.material = paint(bandages[end].tint, 0.35)
  }

  /** The gown of whoever has been admitted to the hospital. */
  admit(on: boolean) {
    if (on && !this.gown) this.body.add((this.gown = gownFor(this.id)))
    if (this.gown) this.gown.visible = on
  }

  crowned(on: boolean) {
    this.crown.visible = on
  }

  /** Quanto o nome precisa subir para não entrar na cabeça inchada nem na coroa. */
  get tall() {
    const [head, height] = this.grown.map((s) => s.value)
    return this.big.value * 0.75 + Math.max(0, head) * 0.55 + height * (height > 0 ? 0.62 : 0.55) + (this.crown.visible ? 0.2 : 0)
  }

  sneeze() {
    this.nose = SNEEZE
  }

  /** O pulo do soluço. */
  hop() {
    this.jump = 0.42
  }

  point() {
    this.pointing = 1.8
  }

  update(dt: number, moving: number, fallen: boolean) {
    const { mime } = this
    mime.step(dt)
    fallen ||= mime.down
    this.seat = near(this.seat, this.seated ? 1 : 0, dt * 7)
    this.tied = Math.max(0, this.tied - dt)
    if (this.ties) this.ties.visible = this.tied > 0
    const { rig, springs, clock } = this
    const speed = Math.min(moving, 4.5)
    this.clock += dt

    // Velocidade no eixo do próprio corpo. Quem anda de costas pisa para trás.
    const v = this.local.copy(this.root.position).sub(this.last).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.root.rotation.y).divideScalar(Math.max(dt, 0.001))
    this.last.copy(this.root.position)
    const moved = v.length() > 8 // mudou de lugar sem andar
    const ahead = moved ? 0 : -v.z
    const right = moved ? 0 : v.x
    let spin = this.root.rotation.y - this.lastYaw
    spin -= Math.round(spin / (Math.PI * 2)) * Math.PI * 2
    this.lastYaw = this.root.rotation.y
    const turning = Math.max(-6, Math.min(6, spin / Math.max(dt, 0.001)))

    const stride = this.legs.length * (1.55 + speed * 0.14)
    this.cycle += ((ahead < -0.3 ? -1 : 1) * speed * dt) / stride
    this.walk = near(this.walk, Math.min(1, speed / 0.7), dt * 9)
    this.panic = near(this.panic, speed > 3.2 ? 1 : 0, dt * 5)
    this.tip = near(this.tip, fallen ? 1 : 0, dt * 12)
    this.pointing = Math.max(0, this.pointing - dt)
    const { walk, panic, tip } = this
    const up = 1 - tip
    const beat = (lag: number, times = 1) => Math.cos((this.cycle - lag) * Math.PI * 2 * times)

    // O tronco puxa e o resto chega atrasado.
    const drag = springs.ahead.step(dt, -ahead * 0.17, 48, 2.8)
    const sway = springs.side.step(dt, right * 0.15 + beat(0.1) * 0.22 * walk + Math.sin(clock * 0.9) * 0.07 * (1 - walk), 48, 2.8)
    const twist = springs.twist.step(dt, -turning * 0.13 + beat(0.05) * 0.2 * walk, 45, 3.2)
    const hop = springs.hop.step(dt, beat(0.12, 2) * 0.3 * walk, 130, 6)
    const nod = springs.head.step(dt, drag * 0.5 + hop * 0.6 + tip * 0.8, 80, 5)

    // A sopa muda o corpo aos trancos, porque a mola passa do ponto antes de assentar.
    const step = Math.min(dt, 0.03)
    const big = this.big.step(step, this.soup === 'cabeca' ? 1 : 0, 90, 6)
    const thin = this.thin.step(step, this.soup === 'fina' ? 1 : 0, 90, 6)
    const [head, height, girth] = this.grown.map((s, i) => s.step(step, this.build[i], 80, 6))
    // The neck does not follow the rest: a tall body keeps a round head.
    const stretch = 1 + (height > 0 ? height * 0.38 : height * 0.42)
    const wide = 1 + (girth > 0 ? girth * 0.75 : girth * 0.48)
    const skull = (1 + big * 1.25) * (1 + (head > 0 ? head * 1.05 : head * 0.58))
    rig.bone('Head')?.scale.set(skull / wide ** 0.6, skull / stretch, skull / wide ** 0.6)
    this.body.scale.set((1 - thin * 0.52) * wide, (1 + thin * 0.1) * stretch, (1 - thin * 0.45) * wide)
    this.jump = Math.max(0, this.jump - dt)
    const air = Math.sin((this.jump / 0.42) * Math.PI) * 0.5

    const drop = (0.02 + walk * (0.075 - beat(0.26, 2) * 0.03) + this.seat * this.legs.length * 0.45) * up
    this.body.position.y = air + mime.air - drop

    // The diseases of the hospital.
    const jelly = this.wobble.step(step, carries(this.ill, 'jelly') ? 1 : 0, 60, 6) * up
    this.drowse = near(this.drowse, this.ill === 'drowsy' ? 1 : 0, dt * 2)
    this.nose = Math.max(0, this.nose - dt)
    const after = SNEEZE - this.nose
    const achoo = this.nose <= 0 ? 0 : after < 0.12 ? -after / 0.12 : Math.max(0, 1 - (after - 0.12) / (SNEEZE - 0.12)) ** 2
    const nap = Math.max(0, Math.sin(clock * 0.9)) ** 2 * this.drowse // the head falls, and wakes up on the way
    this.body.position.x = Math.sin(clock * 4.6 + 0.8) * 0.13 * jelly + mime.shake + (this.tied > 0 ? Math.sin(clock * 21) * 0.02 : 0)
    this.body.rotation.z = Math.sin(clock * 4.6) * 0.17 * jelly
    this.body.scale.y *= 1 + Math.sin(clock * 9.2) * 0.06 * jelly
    // Thin as paper, and a bit wider: what a shelf took from one side came out on the other.
    const paper = this.paper.step(step, this.shape === 'flat' ? 1 : 0, 110, 8)
    this.body.scale.z *= Math.max(0.05, 1 - paper * 0.95)
    this.body.scale.x *= 1 + paper * 0.35
    this.body.rotation.y = Math.sin(clock * 3.1) * 0.12 * paper + mime.spin
    this.legs.pose(this.cycle, stride, walk, drop, tip)
    if (tip > 0.5) rig.turn('L_Foot', Math.sin(clock * 16) * 0.5 - tip * 0.6) // caído, o pé de cima ainda treme

    const breath = Math.sin(clock * 1.9) * 0.03
    rig.turn('Waist', (-0.05 - ahead * 0.035) * up - drag * 0.12 - achoo * 0.55 - nap * 0.15 - mime.bow, twist * 0.35 + beat(0) * 0.1 * walk, sway * 0.4 + Math.sin(clock * 0.8) * 0.03)
    rig.turn('Spine02', breath - drag * 0.2 + hop * 0.15, twist * 0.5, sway * 0.45)
    rig.turn('Head', nod * (0.7 + big * 0.5) + breath + tip * 0.6 - achoo * 0.6 - nap * 0.75, twist * 0.7 + Math.sin(clock * 0.6) * 0.3 * (1 - walk) * up, -sway * 0.8 + Math.sin(clock * 1.1) * 0.05)

    for (const [side, out, lag] of [['L', 1, 0.5], ['R', -1, 0]] as const) {
      const wave = Math.sin(clock * 13 + lag * 7) // na correria, os braços abrem para o alto, por fora da cabeça, e sacodem
      const swing = beat(lag + 0.06) * 0.5 * walk
      const loose = drag * 1.3 + swing + hop * 0.4
      let x = loose * (1 - panic) + (0.1 + wave * 0.35) * panic
      let z = (0.52 - Math.abs(hop) * 0.5) * (1 - panic) + (2.05 + wave * 0.35) * panic
      let bend = 0.18 + Math.max(0, -drag) * 0.3 + Math.abs(swing) * 0.5 + hop * 0.5 + Math.sin(clock * 13 + lag * 7 - 1.1) * 0.15 * panic
      if (this.load.slate) [x, z, bend] = [0.32 + hop * 0.1, 0.2, 1.25]
      else if (this.load.tray || this.load.load) [x, z, bend] = [0.75 + hop * 0.1, 0.12, 0.85]
      else if (side === 'R' && this.pointing > 0) [x, z, bend] = [1.35, 0.45, 0.05]
      else if (side === 'R' && this.load.item && this.load.item !== PEG) [x, z, bend] = [0.8 + hop * 0.2, 0.2, 0.7]
      if (mime.on > 0.01) [x, z, bend] = [x, z, bend].map((v, i) => v + (mime.arms[i] - v) * mime.on)
      if (this.tied > 0) [x, z, bend] = [0, 0.05, 0.05]
      rig.turn(`${side}_Upperarm`, x * up + tip * 2.7, 0, out * (z * up - tip * 0.25) + sway * 0.5)
      rig.bend(`${side}_Forearm`, elbow[side], Math.max(-0.1, bend) * up + tip * 0.25)
      rig.turn(`${side}_Hand`, (drag * 0.6 + wave * 0.4 * panic + hop * 0.5) * up, 0, out * hop * 0.4)
    }

    if (this.gown?.visible) {
      this.body.updateWorldMatrix(true, true)
      rig.bone('Waist')?.getWorldPosition(this.gown.position)
      this.body.worldToLocal(this.gown.position)
      rig.facing('Waist', this.gown.quaternion).premultiply(this.body.getWorldQuaternion(this.spin).invert())
    }

    this.root.rotation.x = -tip * 1.5
    this.root.position.y = tip * 0.22
    if (this.bell.visible) {
      rig.bone('Head')?.getWorldPosition(this.grip)
      this.bell.position.copy(this.root.worldToLocal(this.grip)).y -= 0.13 // o osso da cabeça começa no queixo
      this.bell.rotation.set(-drag * 0.4, 0, sway * 0.9 + hop * 0.5)
    }
    if (this.crown.visible) {
      const size = 1 + this.big.value * 1.25
      rig.bone('Head')?.getWorldPosition(this.grip)
      rig.facing('Head', this.gaze).premultiply(this.root.getWorldQuaternion(this.spin).invert())
      balance(this.crown, this.root.worldToLocal(this.grip), this.gaze, this.other.copy(this.hat).multiplyScalar(size), sway * 0.5 + hop * 0.25)
      this.crown.scale.setScalar(size)
    }
    if (this.cotton?.[0].visible) {
      const size = 1 + this.big.value * 1.25
      rig.bone('Head')?.getWorldPosition(this.grip)
      rig.facing('Head', this.gaze).premultiply(this.root.getWorldQuaternion(this.spin).invert())
      this.root.worldToLocal(this.grip)
      for (const plug of this.cotton) plug.position.copy(plug.userData.at).multiplyScalar(size).applyQuaternion(this.gaze).add(this.grip)
    }
    this.carry(dt, sway, drag)
  }

  /** Leva a carga até a mão, ou entre as duas, se for a bandeja. */
  private carry(dt: number, sway: number, drag: number) {
    const { load, rig } = this
    const { root } = this.hands
    this.hands.show(dt, load)
    if (!load.peel && !load.item && !load.tray && !load.slate) return
    if (load.item === PEG) {
      const size = 1 + this.big.value * 1.25
      rig.bone('Head')?.getWorldPosition(this.grip)
      rig.facing('Head', this.gaze).premultiply(this.root.getWorldQuaternion(this.spin).invert())
      root.position.copy(this.root.worldToLocal(this.grip)).add(this.other.set(0, 0.11, -0.21).multiplyScalar(size).applyQuaternion(this.gaze))
      root.quaternion.copy(this.gaze).multiply(this.spin.setFromAxisAngle(sideways, -0.95)) // the handles stick out of the face
      root.scale.setScalar(0.62 * size)
      return
    }
    rig.bone('R_Hand')?.getWorldPosition(this.grip)
    if (load.tray || load.slate) {
      rig.bone('L_Hand')?.getWorldPosition(this.other)
      this.grip.add(this.other).multiplyScalar(0.5)
    }
    root.position.copy(this.root.worldToLocal(this.grip))
    if (load.slate) {
      root.position.z -= 0.07
      root.rotation.set(0.12, 0, sway * 0.5)
      root.scale.setScalar(1)
      return
    }
    root.position.y += load.tray ? 0.05 : load.item ? -0.05 : -0.12
    if (load.tray) root.position.z -= 0.12
    root.rotation.set(load.tray ? 0 : sway * 0.6, load.item ? Math.PI : 0, load.tray ? 0 : drag)
    root.scale.setScalar(load.peel ? 0.8 : 1.1)
  }
}
