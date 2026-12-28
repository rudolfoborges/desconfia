import * as THREE from 'three'
import { ball, paint, part } from './models'
import { illnesses } from './outbreak'
import { scene } from './stage'

const SIZE = 0.075
const LEAP = 0.55 // seconds from one person to the next

/** Somebody the germ can go around: where the head is. */
export interface Host {
  x: number
  y: number
  z: number
  /** The turn is wider and lower for who carries it, so that it passes in front of the eyes. */
  own: boolean
  kind: string
}

/** One germ, with fur, as many eyes as it has parents, and no shame. A meter wide. */
export function germBody(tint: number, eyes: number) {
  const g = new THREE.Group()
  const skin = paint(tint, 0.55)
  g.add(part(ball(1, 1), skin))
  for (let i = 0; i < 14; i++) {
    // Spread evenly around the ball, except on the face.
    const y = 1 - ((i + 0.5) / 14) * 2
    const a = i * 2.4
    const r = Math.sqrt(1 - y * y)
    const dir = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
    if (dir.z > 0.62) continue
    const hair = part(new THREE.ConeGeometry(0.2, 0.62, 4), skin, dir.clone().multiplyScalar(1.15).toArray())
    hair.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, dir)
    g.add(hair)
  }
  for (let i = 0; i < eyes; i++) {
    const s = i - (eyes - 1) / 2
    const size = eyes > 2 ? 0.28 : 0.36
    const y = 0.22 + (eyes > 2 ? 0.16 - Math.abs(s) * 0.14 : 0)
    g.add(part(ball(size, 1), paint(0xffffff, 0.6), [s * (eyes > 2 ? 0.52 : 0.76), y, 0.82 - Math.abs(s) * 0.12]), part(ball(size * 0.47), paint(0x20141f), [s * (eyes > 2 ? 0.5 : 0.68), y - 0.02, 0.82 - Math.abs(s) * 0.12 + size * 0.83]))
  }
  g.add(part(new THREE.TorusGeometry(0.26, 0.07, 4, 8, Math.PI), paint(0x20141f), [0, -0.12, 0.92], [0, 0, Math.PI]))
  return g
}

function build(tint: number, eyes: number) {
  const g = germBody(tint, eyes)
  g.scale.setScalar(SIZE)
  g.visible = false
  scene.add(g)
  return g
}

/** The germs that go around the heads of the patients. 0 is the killer. */
export class Germs {
  /** The first one of each kind is there from the start; the others are copies, for when many people have the same thing. */
  private bodies = new Map<string, THREE.Group[]>()
  private from?: { at: THREE.Vector3; left: number; who: number }
  private seats = new Map<number, THREE.Vector3>()
  private clock = 0
  private goal = new THREE.Vector3()

  /** Before the first outbreak, so that nothing is built in the middle of the match. */
  prepare() {
    for (const [kind, { tint }] of Object.entries(illnesses)) if (!this.bodies.has(kind)) this.bodies.set(kind, [build(tint, Math.max(2, kind.split('+').length + 1))])
  }

  /** It jumps from one to the other. */
  leap(from: number, to: number) {
    const at = this.seats.get(from)
    if (at) this.from = { at: at.clone(), left: LEAP, who: to }
  }

  /** `hosts` are the patients that can be seen, by who they are. */
  draw(dt: number, hosts: Map<number, Host>, eye: THREE.Vector3) {
    this.clock += dt
    if (this.from) this.from.left -= dt
    if (this.from && this.from.left <= 0) this.from = undefined
    const used = new Map<string, number>()
    for (const g of [...this.bodies.values()].flat()) g.visible = false
    this.seats.clear()
    for (const [who, h] of hosts) {
      const pool = this.bodies.get(h.kind)
      if (!pool) continue
      const n = used.get(h.kind) ?? 0
      used.set(h.kind, n + 1)
      if (!pool[n]) {
        pool[n] = pool[0].clone()
        scene.add(pool[n])
      }
      const g = pool[n]
      const turn = this.clock * (h.own ? 1.15 : 2.6)
      const wide = h.own ? 0.6 : 0.42
      this.goal.set(h.x + Math.sin(turn) * wide, h.y + Math.sin(this.clock * 5) * 0.06 + (h.own ? 0.02 : 0.12), h.z + Math.cos(turn) * wide)
      if (this.from?.who === who) {
        const t = 1 - this.from.left / LEAP
        this.goal.lerpVectors(this.from.at, this.goal, t).y += Math.sin(t * Math.PI) * 0.5
      }
      g.position.copy(this.goal)
      g.lookAt(eye)
      g.rotateZ(Math.sin(this.clock * 7) * 0.25)
      const beat = 1 + Math.sin(this.clock * 9) * 0.1
      const size = SIZE * (h.own ? 0.62 : 1)
      g.scale.set(size * beat, size / beat, size * beat)
      g.visible = true
      this.seats.set(who, this.goal.clone())
    }
  }
}
