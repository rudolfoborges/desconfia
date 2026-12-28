import type { Input } from './input'
import type { Plan } from './plan'
import type { Spot } from './types'

// What each disease of the hospital does to whoever has it, on the side of who plays.
// When it comes and who catches it is up to the server, in server/internal/game/outbreak.go.

export interface Look {
  name: string
  /** Next to the name of the patient, in the list of people. */
  short: string
  /** The colour of the germ. */
  tint: number
}

export const illnesses: Record<string, Look> = {
  sneeze: { name: 'Espirro-foguete', short: 'espirrando', tint: 0xffd23c },
  jelly: { name: 'Perna de gelatina', short: 'perna mole', tint: 0xff4a4a },
  echo: { name: 'Eco de papagaio', short: 'com eco', tint: 0x3f8cff },
  drowsy: { name: 'Sonolência', short: 'com sono', tint: 0xefe9f7 },
  // Two at the same time: see blend.go. The colour is what comes out of mixing the two.
  'jelly+sneeze': { name: 'Gelatina a jato', short: 'a jato', tint: 0xff8a1f },
  'sneeze+echo': { name: 'Espirro com plateia', short: 'com plateia', tint: 0x3fc24b },
  'jelly+echo': { name: 'Gelatina falante', short: 'falante', tint: 0xa24dff },
  'jelly+sneeze+echo': { name: 'Pacote completo', short: 'com tudo', tint: 0x8a5230 },
}

/** Whether a disease is, or is made of, this simple one. */
export const carries = (kind: string | undefined, simple: string) => !!kind && kind.split('+').includes(simple)

/** Meters per second to the sides. With the running speed on top, it stays below what the server accepts. */
const SWAY = 1.5
const LEAN = 0.075 // radians
/** The kick of the sneeze takes this long, and carries a person a bit less than the sneezePush of the server. */
const KICK = 0.4
const FORCE = 6.6
/** Seconds until the eyes shut, and how much the view has to turn, in radians, to open them. */
const YAWN = 8
const SHAKE = 2.4

export class Ailment {
  kind = ''
  /** From 0, eyes open, to 1, shut. */
  lids = 0
  private clock = 0
  private tired = 0
  private shaken = 0
  private before = { yaw: 0, pitch: 0 }
  private kick = { x: 0, z: 0, left: 0 }

  /** The nose went off: the body goes the other way. */
  sneeze(yaw: number) {
    this.kick = { x: Math.sin(yaw), z: Math.cos(yaw), left: KICK }
  }

  /** `awake` keeps the eyes open: a panel in front of the person, or a match that is not running. */
  update(dt: number, kind: string, { yaw, pitch }: Input, awake: boolean) {
    if (kind !== this.kind) {
      this.kind = kind
      this.tired = this.shaken = this.clock = 0
    }
    this.clock += dt
    this.kick.left = Math.max(0, this.kick.left - dt)
    const turned = Math.abs(yaw - this.before.yaw) + Math.abs(pitch - this.before.pitch)
    this.before = { yaw, pitch }
    if (kind !== 'drowsy' || awake) this.tired = 0
    else if (this.tired < 1) {
      this.tired = Math.min(1, this.tired + dt / YAWN)
      this.shaken = 0
    } else {
      this.shaken = Math.max(0, this.shaken + Math.min(turned, 0.5) - dt * 0.6)
      if (this.shaken > SHAKE) this.tired = 0
    }
    // Before they shut, the eyes blink slower and slower.
    const heavy = Math.max(0, this.tired - 0.45) / 0.55
    const goal = this.tired >= 1 ? 1 - (this.shaken / SHAKE) * 0.45 : heavy * (0.3 + 0.4 * Math.max(0, Math.sin(this.clock * 2.2)))
    this.lids += (goal - this.lids) * Math.min(1, dt * (goal > this.lids ? 4 : 11))
  }

  /** Where the legs go by themselves. */
  carry(dt: number, me: Spot, yaw: number, moving: boolean, body: number, plan: Plan): Spot {
    let [dx, dz] = [0, 0]
    if (this.kick.left > 0) {
      const push = FORCE * (this.kick.left / KICK) ** 2 * dt
      dx = this.kick.x * push
      dz = this.kick.z * push
    } else if (carries(this.kind, 'jelly') && moving) {
      const side = Math.sin(this.clock * 2.3) * SWAY * dt
      dx = Math.cos(yaw) * side
      dz = -Math.sin(yaw) * side
    }
    return dx || dz ? plan.slide({ x: me.x + dx, z: me.z + dz, f: me.f }, body) : me
  }

  /** How much the head goes to the side and down. `steady` is for who gets sick. */
  tilt(steady: boolean): { roll: number; nod: number } {
    const jolt = (this.kick.left / KICK) ** 2
    const nod = jolt * (steady ? -0.12 : -0.45) - (steady ? 0 : this.lids * 0.12)
    return { roll: carries(this.kind, 'jelly') && !steady ? Math.sin(this.clock * 2.3 + 0.5) * LEAN : 0, nod }
  }
}
