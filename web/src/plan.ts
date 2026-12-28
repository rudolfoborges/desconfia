import type { Box, House, Rect, Spot, Stair, ThingState } from './types'

/** Distância entre um piso e o de cima, em metros. */
export const STORY = 3.4

/** A planta do jeito que as pernas entendem: onde dá para pisar, em que andar e em que altura. Espelha server/internal/game/house.go. */
export class Plan {
  private doors = new Set<string>()
  /** O poço do elevador, igual em todos os andares; undefined na casa que não tem. */
  readonly shaft?: Rect
  /** Em que andar o elevador está de porta aberta; undefined enquanto ele anda. */
  private landing?: number
  /** Onde a cabine está agora, em andares. Vai quebrado enquanto ela anda. */
  cabin = 0
  private lift?: ThingState
  private shutting = 0

  constructor(readonly house: House) {
    const gate = house.boxes.find((b) => b.kind === 'porta-elevador')
    if (gate) this.shaft = { x1: gate.x1 - 0.3, x2: gate.x2 + 0.3, z1: 0.15, z2: gate.z1 }
  }

  /** Leva a cabine para onde o servidor disse, na mesma velocidade dele. */
  ride(dt: number, lift?: ThingState) {
    if (!lift) return
    if (!this.lift) this.cabin = lift.f
    if (lift.n === 0 && this.lift?.n !== 0) this.shutting = 0.9
    this.lift = lift
    this.landing = lift.n ? lift.f : undefined
    this.shutting = Math.max(0, this.shutting - dt)
    if (this.shutting) return
    const next = lift.n ? lift.f : lift.f + Math.sign(lift.x - lift.f)
    const [lo, hi] = [Math.min(lift.f, next), Math.max(lift.f, next)]
    const step = (dt / 3) * (this.cabin < lo - 0.02 || this.cabin > hi + 0.02 || lift.n ? 2 : 1) // quem ficou para trás corre
    this.cabin += Math.max(-step, Math.min(step, next - this.cabin))
  }

  /** A pessoa está dentro da cabine? */
  aboard(p: Spot) {
    const s = this.shaft
    // A folga no andar cobre o instante em que o servidor já contou o próximo, e a pessoa ainda não.
    return !!s && !!this.lift && Math.abs(p.f - this.cabin) < 1.2 && p.x > s.x1 && p.x < s.x2 && p.z > s.z1 && p.z < s.z2
  }

  /** O andar em que o elevador está parado, de porta aberta. */
  get liftAt() {
    return this.landing
  }

  open(doors: string[]) {
    this.doors = new Set(doors)
  }

  isOpen(door: string) {
    return this.doors.has(door)
  }

  private solid(b: Box, f: number) {
    return b.f === f && b.y === 0 && !(b.id && this.doors.has(b.id)) && !(b.kind === 'porta-elevador' && this.landing === f)
  }

  private stairAt(p: Spot): Stair | undefined {
    return this.house.stairs.find((s) => (p.f === s.f || p.f === s.f + 1) && p.x > s.x1 && p.x < s.x2 && p.z > s.z1 && p.z < s.z2)
  }

  /** Is there something to hold on to: a wall, a piece of furniture or the handrail of a stair? */
  holds(p: Spot, reach: number) {
    return !!this.stairAt(p) || this.house.boxes.some((b) => this.solid(b, p.f) && Math.hypot(p.x - Math.max(b.x1, Math.min(p.x, b.x2)), p.z - Math.max(b.z1, Math.min(p.z, b.z2))) < reach)
  }

  /** Altura do chão no mundo. Na escada, vira uma rampa. */
  height(p: Spot) {
    if (this.aboard(p)) return this.cabin * STORY
    const s = this.stairAt(p)
    return (s ? s.f + Math.min(1, climbed(s, p) + 0.03) : p.f) * STORY // a folga põe o pé em cima do degrau, e não no meio dele
  }

  private settle(p: Spot): Spot {
    const s = this.stairAt(p)
    return s ? { ...p, f: climbed(s, p) >= 0.5 ? s.f + 1 : s.f } : p
  }

  /** Anda até um ponto, escorregando pelo que estiver no caminho. */
  slide(p: Spot, body: number): Spot {
    let { x, z, f } = this.settle(p)
    for (let pass = 0; pass < 3; pass++) {
      for (const b of this.house.boxes) {
        if (!this.solid(b, f)) continue
        const [dx, dz] = [x - Math.max(b.x1, Math.min(x, b.x2)), z - Math.max(b.z1, Math.min(z, b.z2))]
        const d = Math.hypot(dx, dz)
        if (d >= body || d === 0) continue
        x += (dx / d) * (body - d)
        z += (dz / d) * (body - d)
      }
      f = this.settle({ x, z, f }).f
    }
    return { x, z, f }
  }

  /** Para onde andar até um ponto da casa: direto, se for no mesmo andar, ou até a escada que leva para o lado dele. */
  toward(me: Spot, to: Spot): Spot & { climb: number } {
    const climb = Math.sign(to.f - me.f)
    const s = climb && this.house.stairs.find((s) => s.f === (climb > 0 ? me.f : me.f - 1))
    if (!s) return { x: to.x, z: to.z, f: to.f, climb: 0 }
    // Já na escada, segue até a outra ponta dela.
    const top = this.stairAt(me) === s ? climb > 0 : climb < 0
    const end = (d: number, a: number, b: number) => (!d ? (a + b) / 2 : d > 0 === top ? b : a)
    return { x: end(s.dx, s.x1, s.x2), z: end(s.dz, s.z1, s.z2), f: me.f, climb }
  }

  /** Diz se não há parede nem porta fechada entre dois pontos do mesmo andar. */
  clear(a: Spot, b: Spot) {
    return a.f === b.f && !this.house.boxes.some((w) => (w.kind === 'parede' || w.kind === 'porta' || w.kind === 'porta-elevador' || w.kind === 'airlock-door' || w.kind === 'night-door') && this.solid(w, a.f) && hits(a, b, w))
  }

  /** Até onde a vista alcança a partir de um ponto, parando no que é alto. dx e dz têm tamanho 1. */
  sight(p: Spot, dx: number, dz: number, far: number) {
    let near = far
    for (const b of this.house.boxes) {
      if (b.h < 1.5 || !this.solid(b, p.f)) continue
      let [t0, t1] = [0, near]
      for (const [start, delta, lo, hi] of [[p.x, dx, b.x1, b.x2], [p.z, dz, b.z1, b.z2]]) {
        const [u, v] = [(lo - start) / (delta || 1e-9), (hi - start) / (delta || 1e-9)]
        t0 = Math.max(t0, Math.min(u, v))
        t1 = Math.min(t1, Math.max(u, v))
      }
      if (t0 < t1) near = t0
    }
    return near
  }
}

function climbed(s: Stair, p: Spot) {
  if (s.dx) return s.dx > 0 ? (p.x - s.x1) / (s.x2 - s.x1) : (s.x2 - p.x) / (s.x2 - s.x1)
  return s.dz > 0 ? (p.z - s.z1) / (s.z2 - s.z1) : (s.z2 - p.z) / (s.z2 - s.z1)
}

function hits(a: Spot, b: Spot, w: Box) {
  let [t0, t1] = [0, 1]
  for (const [start, delta, lo, hi] of [[a.x, b.x - a.x, w.x1, w.x2], [a.z, b.z - a.z, w.z1, w.z2]]) {
    if (Math.abs(delta) < 1e-9) {
      if (start <= lo || start >= hi) return false
      continue
    }
    const [u, v] = [(lo - start) / delta, (hi - start) / delta]
    t0 = Math.max(t0, Math.min(u, v))
    t1 = Math.min(t1, Math.max(u, v))
  }
  return t0 < t1
}
