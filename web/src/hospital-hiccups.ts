import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part } from './models'
import type { Plan } from './plan'
import { ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { PlayerState, Spot, ThingState } from './types'

// The hiccups and the X-ray that does not accept them. The rules are in hiccups.go, and the numbers are the same.

const [SIGHT, ANGLE, GONE, WINDOW] = [12, (110 / 2) * (Math.PI / 180), 3, 1.6]
const [CLOSE, AROUND] = [2, 9] // meters: the reach of a hand, and how far it still matters

/** The patient has this spot in sight: the same as watched(), in hiccups.go. */
export function watched(q: PlayerState, me: Spot, plan: Plan) {
  const [dx, dz] = [me.x - q.x, me.z - q.z]
  const far = Math.hypot(dx, dz)
  if (q.f !== me.f || far > SIGHT || q.closet || q.hide || !q.on) return false
  const turn = Math.atan2(-dx, -dz) - q.yaw
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= ANGLE && (far < 0.01 || plan.sight(q, dx / far, dz / far, far) >= far - 0.02)
}

/** How this person is doing at sneaking up on the patient. It only helps: who decides is the server. */
export class Sneak {
  private seen = 0
  private gone = 0
  private who = 0
  /** The patient is looking this way. */
  get spotted() {
    return this.seen > 0
  }

  /** Undefined when there is nobody to scare, or the patient is too far to matter. */
  update(dt: number, patient: PlayerState | undefined, me: Spot, plan: Plan): { name: string; level: number; ready: boolean } | undefined {
    if (!patient) return void (this.who = this.seen = 0)
    if (patient.id !== this.who) [this.who, this.seen, this.gone] = [patient.id, 0, 0]
    if (watched(patient, me, plan)) {
      this.seen += dt
      if (this.seen > WINDOW) this.gone = 0
    } else {
      this.seen = 0
      this.gone = Math.min(GONE, this.gone + dt)
    }
    const far = Math.hypot(patient.x - me.x, patient.z - me.z)
    if (patient.f !== me.f || far > AROUND) return
    if (this.seen && this.gone >= GONE) return { name: far < CLOSE ? 'Agora! Dê o susto!' : `Corra até ${patient.name}!`, level: 1 - this.seen / WINDOW, ready: true }
    if (this.seen) return { name: `${patient.name} está vendo você`, level: 0, ready: false }
    return { name: this.gone >= GONE ? `${patient.name} não faz ideia` : 'Fora da vista', level: this.gone / GONE, ready: false }
  }
}

export const patientOf = (pieces: Map<string, ThingState>) => pieces.get('hiccups')?.n ?? 0

/** Drawn by the hiccup itself, on the patient: a small cloud of "hic" over the head. */
export function hiccupMark(g: THREE.Group): Prop {
  const body = moving(g, 0, 2.6, 0)
  const signs = [0, 1].map((i) => {
    const s = lettering('hic!', 0.42, 0.2, { back: '#eab13c', front: '#20141f' })
    s.rotation.y = i * Math.PI
    s.position.z = i ? -0.012 : 0.012
    body.add(s)
    return s
  })
  body.add(part(box(0.44, 0.22, 0.02), ink()))
  let [bounce, was] = [0, 0]
  return {
    turn: 0,
    y: 0,
    roams: true,
    quick: true,
    gadget: {
      startle: () => (bounce = 1),
      update({ dt, time, things }) {
        const t = things.get('hiccups')
        g.visible = !!t
        if (!t) return
        if (t.n !== was) [was, bounce] = [t.n, 1]
        bounce = Math.max(0, bounce - dt * 2.2)
        body.rotation.y = time * 1.4
        body.position.y = 2.6 + Math.sin(bounce * Math.PI) * 0.35
        body.scale.setScalar(0.8 + Math.sin(bounce * Math.PI) * 0.7)
        signs[0].visible = true
      },
    },
  }
}

/** The screen of the X-ray: a blur while somebody jumps, and bones when nobody does. */
export function scanDesk(g: THREE.Group): Prop {
  g.add(part(box(0.06, 0.5, 0.72), iron(), [0, 0.42, 0]), part(box(0.05, 0.2, 0.1), iron(), [0, 0.1, 0]), part(box(0.02, 0.42, 0.62), paint(0x12303a, 0.5), [-0.03, 0.42, 0]))
  const film = moving(g, -0.045, 0.42, 0)
  const bones = () => paint(0xbfe6f5, 1)
  film.add(part(box(0.01, 0.3, 0.025), bones(), [0, -0.03, 0]), part(ball(0.05), bones(), [0, 0.15, 0]))
  for (let i = 0; i < 4; i++) film.add(part(box(0.01, 0.016, 0.2 - Math.abs(i - 1) * 0.03), bones(), [0, 0.06 - i * 0.045, 0]))
  const ghost = film.clone()
  g.add(ghost)
  const button = moving(g, -0.08, 0.04, 0.2)
  button.add(part(ball(0.05), paint(0xff3b30, 1.2)))
  let calm = 0
  return {
    turn: 0,
    gadget: {
      update({ dt, time, things, done }) {
        const still = done.has('hiccups') || !things.has('hiccups') && !!things.get('scan-desk')?.n
        calm = ease(calm, still ? 1 : 0, dt * 3)
        const shake = 1 - calm
        film.position.set(-0.045, 0.42 + Math.sin(time * 31) * 0.03 * shake, Math.sin(time * 23) * 0.06 * shake)
        ghost.visible = shake > 0.1
        ghost.position.set(-0.044, 0.42 - Math.sin(time * 27) * 0.04 * shake, -Math.sin(time * 19) * 0.08 * shake)
        button.scale.setScalar(still && !done.has('hiccups') ? 1.2 + Math.sin(time * 7) * 0.25 : 1)
      },
    },
  }
}
