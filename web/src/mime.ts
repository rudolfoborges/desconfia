// How the body makes each gesture of the consultation. The names and the order are in gestures.ts.

/** The arms: how far ahead, how far out, and how bent. */
type Arms = [x: number, z: number, bend: number]
const arms: Arms[] = [[2.35, 0.75, 1.95], [0.5, 0.28, 1.5], [2.75, 0.35, 0.1], [0.6, 0.06, 2], [0.1, 1.5, 0.05], [2.6, 0.4, 0.2]]
/** For how long each one lasts, in seconds. */
const lasts = [1.5, 1.5, 1.1, 1.4, 1.1, 1.5]

export class Mime {
  arms: Arms = arms[0]
  /** How much of the body is in the gesture, from 0 to 1. */
  on = 0
  air = 0
  shake = 0
  spin = 0
  bow = 0
  down = false
  private kind = -1
  private age = 0

  start(kind: number) {
    this.kind = kind
    this.age = 0
    this.arms = arms[kind]
  }

  step(dt: number) {
    this.age += dt
    const { kind, age } = this
    const active = kind >= 0 && age < lasts[kind]
    this.on += ((active ? 1 : 0) - this.on) * Math.min(1, dt * 11)
    const t = active ? age / lasts[kind] : 1
    this.air = active && kind === 2 ? Math.abs(Math.sin(t * Math.PI * 2)) * 0.42 : 0
    this.shake = active && kind === 3 ? Math.sin(age * 55) * 0.035 : 0
    this.spin = active && kind === 4 ? t * t * (3 - 2 * t) * Math.PI * 4 : 0
    this.bow = kind === 1 ? this.on * 0.45 : 0
    this.down = active && kind === 5 && t < 0.8
  }
}
