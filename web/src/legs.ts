import type { Rig } from './rig'

export type Side = 'L' | 'R'

export interface Gait {
  /** Parte do ciclo em que o pé fica no chão. */
  planted: number
  /** Altura do pé no meio do passo, em metros. */
  lift: number
}

const ease = (t: number) => t * t * (3 - 2 * t)
export const ramp = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))))

/** Medidas da perna na pose parada, vista de lado. */
function measure(rig: Rig, side: Side) {
  const [hip, knee, ankle] = ['Thigh', 'Calf', 'Foot'].map((b) => rig.rest(`${side}_${b}`))
  return {
    hip: hip.y - ankle.y,
    offset: hip.z - ankle.z,
    thigh: Math.hypot(hip.y - knee.y, hip.z - knee.z),
    calf: Math.hypot(knee.y - ankle.y, knee.z - ankle.z),
    thighRest: Math.atan2(hip.z - knee.z, hip.y - knee.y),
    calfRest: Math.atan2(knee.z - ankle.z, knee.y - ankle.y),
  }
}

/** Pernas que alcançam o ponto do chão onde o pé pisa, para ele não deslizar. */
export class Legs {
  private sides: Record<Side, ReturnType<typeof measure>>

  constructor(private rig: Rig, private gait: Gait) {
    this.sides = { L: measure(rig, 'L'), R: measure(rig, 'R') }
  }

  /** Do quadril ao tornozelo, em metros. */
  get length() {
    return this.sides.L.thigh + this.sides.L.calf
  }

  /** Onde está o pé em um ponto do ciclo: quanto à frente do quadril, a que altura e com que inclinação. */
  private footstep(cycle: number, stride: number) {
    const { planted, lift } = this.gait
    const reach = stride * planted
    const toe = lift * 0.3
    const p = cycle - Math.floor(cycle)
    if (p < planted) {
      const t = p / planted
      const heel = ramp(t, 0.72, 1) // o calcanhar sai antes da ponta
      return { ahead: reach * (0.5 - t), high: heel * toe, pitch: 0.3 * (1 - ramp(t, 0, 0.16)) - heel * 0.55 }
    }
    const t = (p - planted) / (1 - planted)
    return { ahead: reach * (ease(t) - 0.5), high: toe * (1 - t) + Math.sin(Math.PI * t) * lift, pitch: -0.55 + 0.85 * ramp(t, 0.1, 0.8) }
  }

  /**
   * `stride` são os metros até o mesmo pé pousar de novo, `walk` vai de 0 (parado) a 1 (andando),
   * `drop` é quanto o quadril desceu e `tip`, de 0 a 1, solta as pernas durante a queda.
   */
  pose(cycle: number, stride: number, walk: number, drop: number, tip: number) {
    const up = 1 - tip
    for (const [side, lead] of [['L', 0], ['R', 0.5]] as const) {
      const leg = this.sides[side]
      const foot = this.footstep(cycle + lead, stride)
      const ahead = leg.offset + foot.ahead * walk
      const down = leg.hip - drop - foot.high * walk
      const span = Math.min(Math.hypot(ahead, down), (leg.thigh + leg.calf) * 0.999)
      const open = Math.acos((leg.thigh ** 2 + span ** 2 - leg.calf ** 2) / (2 * leg.thigh * span))
      const knee = Math.PI - Math.acos((leg.thigh ** 2 + leg.calf ** 2 - span ** 2) / (2 * leg.thigh * leg.calf))
      const thigh = Math.atan2(ahead, down) + open
      const thighTurn = thigh - leg.thighRest
      const calfTurn = thigh - knee - leg.calfRest - thighTurn
      const kick = side === 'L' ? 1 : 0
      this.rig.turn(`${side}_Thigh`, thighTurn * up - tip * (0.1 + kick * 0.4))
      this.rig.turn(`${side}_Calf`, calfTurn * up - tip * (0.5 + kick * 0.8))
      this.rig.turn(`${side}_Foot`, (foot.pitch * walk - thighTurn - calfTurn) * up - tip * 0.6)
    }
  }
}
