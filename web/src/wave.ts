import type { Plan } from './plan'
import type { SeaState, Spot } from './types'

// The wave, on the side of who plays: how much the ship leans and where the floor pushes this person.
// When it comes is up to the server, in server/internal/game/wave.go.

/** Meters per second. The same number as waveDrift, which the server accepts on top of walking and running. */
const DRIFT = 2.5
/** How close a wall has to be for someone standing still to hold on to it. */
const REACH = 0.3
/** How long someone can run downhill before falling. */
const RUNAWAY = 0.45
const LEAN = 0.085 // radians
const KEY = 'desconfia:steady-view'

export class Swell {
  /** How much the ship leans, from -1 to 1. Positive goes down to +z. */
  slope = 0
  /** Keeps the view straight, for who gets sick. The push stays the same for everyone. */
  steady: boolean
  private clock = 0
  private running = 0
  /** One fall per wave is funny. The second one is a punishment. */
  private fallen = false

  constructor() {
    const saved = localStorage.getItem(KEY)
    this.steady = saved ? saved === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  toggle() {
    this.steady = !this.steady
    localStorage.setItem(KEY, this.steady ? '1' : '0')
  }

  /** The ship leans a bit to the other side while it whistles, like someone winding up. */
  update(dt: number, sea?: SeaState) {
    this.clock += dt
    const goal = !sea ? 0 : sea.tilting ? (sea.left > 0.5 ? sea.side : 0) : sea.side * -0.25
    this.slope += (goal - this.slope) * Math.min(1, dt * 3)
  }

  /** The lean of the view, in radians around x. At rest, the ship breathes. */
  get angle() {
    return this.steady ? 0 : LEAN * (this.slope + Math.sin(this.clock * 0.7) * 0.07)
  }

  /** Where the floor takes this person. `stride` is what they walked in this frame. */
  push(dt: number, sea: SeaState | undefined, me: Spot, body: number, plan: Plan, stride: { z: number; moving: boolean; run: boolean }): { at: Spot; fell: boolean } {
    // The last instant is lost on the way to the server, which would refuse it.
    if (!sea?.tilting || sea.left < 0.15) {
      this.running = 0
      this.fallen = false
      return { at: me, fell: false }
    }
    const downhill = stride.moving && stride.run && stride.z * sea.side > 0.6 * 4 * dt
    this.running = downhill ? this.running + dt : 0
    if (!stride.moving && plan.holds(me, body + REACH)) return { at: me, fell: false }
    const grip = Math.min(1, (4 - sea.left) / 0.4) // the floor takes a moment to win
    const at = plan.slide({ ...me, z: me.z + sea.side * DRIFT * grip * dt }, body)
    const fell = !this.fallen && this.running > RUNAWAY
    if (fell) this.fallen = true
    return { at, fell }
  }
}
