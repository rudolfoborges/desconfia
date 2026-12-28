import { shape } from './dom'
import type { PlayerState, Rect, Spot, ThingState } from './types'

// The consultation: the gestures and the complaints they make, two by two. The rules are in consult.go.

type Pieces = Map<string, ThingState>

/** In the order of consult.go. The head goes at `head`, and `d` is the rest of the body in a square of 48. */
export const gestures = [
  { name: 'Mãos na cabeça', head: [24, 13], d: 'M24 20v13M24 33l-6 12M24 33l6 12M24 22L12 18l6-9M24 22l12-4-6-9' },
  { name: 'Mãos na barriga', head: [24, 9], d: 'M24 16v16M24 32l-6 13M24 32l6 13M24 18l-10 6 8 4M24 18l10 6-8 4' },
  { name: 'Pulo', head: [24, 11], d: 'M24 18v11M24 29l-9 1 1 8M24 29l9 1-1 8M24 20L13 9M24 20L35 9M10 45h8M30 45h8' },
  { name: 'Tremedeira', head: [24, 9], d: 'M24 16v16M24 32l-4 13M24 32l4 13M24 19l-7 5 10 2M24 19l7 5-10 2M8 12l4 4-4 4 4 4-4 4M40 12l-4 4 4 4-4 4 4 4' },
  { name: 'Giro', head: [24, 9], d: 'M24 16v15M24 31l-4 10M24 31l4 10M10 21h28M10 37c0 5 28 5 28 0M38 37l-5-3M38 37l1 6' },
  { name: 'Queda', head: [9, 36], d: 'M16 37h16M32 37l10-7M32 37l11 3M21 37l3-10M4 45h40M10 20l3 5M20 15l1 6M31 18l-3 5' },
] as const

/** What the desk calls each pair of gestures, in the order of `complaints`, in consult.go. */
export const complaints = [
  'A cabeça ronca de fome', 'Pipoca na cabeça', 'Cabelo em choque', 'Cabeça de liquidificador', 'Cabeça pesada demais',
  'Engoliu um canguru', 'Engoliu um celular no silencioso', 'Barriga de máquina de lavar', 'Comeu a feijoada inteira',
  'Formiga no pijama', 'Bailarino sem querer', 'Confundiu o chão com a piscina',
  'Dormiu no ventilador', 'Viu a conta do hospital',
  'Saiu do carrossel agora',
]

/** The two gestures of a complaint. */
export function gesturesOf(complaint: number): [number, number] {
  for (let a = 0; a < gestures.length; a++) {
    const row = gestures.length - 1 - a
    if (complaint < row) return [a, a + 1 + complaint]
    complaint -= row
  }
  return [0, 1]
}

export function gestureIcon(n: number) {
  const { head: [cx, cy], d } = gestures[n]
  return shape('svg', { viewBox: '0 0 48 48', class: 'gesture', 'aria-hidden': 'true' }, shape('circle', { cx, cy, r: 6 }), shape('path', { d }))
}

/** Who is in the chair of the doctor, or 0. */
export const patientIn = (pieces: Pieces) => pieces.get('consult-desk')?.n ?? 0

/** From where the patient can see somebody. The same as mimeStage, in consult.go. */
const stage: Rect[] = [{ x1: 8.6, z1: 0, x2: 15, z2: 5.4 }, { x1: 11.4, z1: 5.4, x2: 14.5, z2: 7.95 }]

/** This person can make a gesture now, and somebody is there to see it. */
export function onStage(me: Spot, pieces: Pieces, self: PlayerState) {
  const patient = patientIn(pieces)
  return patient > 0 && patient !== self.id && !self.hide && !self.closet && me.f === 0 && stage.some((a) => me.x > a.x1 && me.x < a.x2 && me.z > a.z1 && me.z < a.z2)
}
