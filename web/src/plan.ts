import type { Box, House, Spot, Stair } from './types'

/** Distância entre um piso e o de cima, em metros. */
export const STORY = 3.4

/** A planta do jeito que as pernas entendem: onde dá para pisar, em que andar e em que altura. Espelha server/internal/game/house.go. */
export class Plan {
  private doors = new Set<string>()

  constructor(readonly house: House) {}

  open(doors: string[]) {
    this.doors = new Set(doors)
  }

  isOpen(door: string) {
    return this.doors.has(door)
  }

  private solid(b: Box, f: number) {
    return b.f === f && b.y === 0 && !(b.id && this.doors.has(b.id))
  }

  private stairAt(p: Spot): Stair | undefined {
    return this.house.stairs.find((s) => (p.f === s.f || p.f === s.f + 1) && p.x > s.x1 && p.x < s.x2 && p.z > s.z1 && p.z < s.z2)
  }

  /** Altura do chão no mundo. Na escada, vira uma rampa. */
  height(p: Spot) {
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
    return a.f === b.f && !this.house.boxes.some((w) => (w.kind === 'parede' || w.kind === 'porta') && this.solid(w, a.f) && hits(a, b, w))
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
