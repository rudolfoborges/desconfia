import type { Group } from 'three'
import type { Gadget } from './gadgets'
import type { HouseView } from './house'
import { mansion } from './mansion'
import type { Kind } from './types'

/** O que se vê de dentro de um armário ou esconderijo. */
export interface Nook {
  yaw: number
  /** Altura dos olhos a partir do piso. */
  y?: number
  /** Quanto os olhos avançam na direção do olhar. */
  ahead?: number
  /** O cômodo do esconderijo: uma chave de `rooms`. Armário não tem. */
  room?: string
}

/** O nome de um cômodo no mapa, e onde escrever. */
export interface Place {
  f: number
  x: number
  z: number
  name: string
}

/** Os desenhos de um enredo. */
export interface PlotLook {
  /** A fala que abre a partida: `dica-<start>` de lines.json. */
  start: string
  /** De onde vem a carta que confirma uma pista, e o que precisa acontecer antes da votação. */
  letter: { from: string; after: string }
  /** Uma por pista do crime, de frente para +z e centrada no ponto dela. */
  clues: Record<string, (g: Group) => void>
  /** O que só existe neste enredo, com a base no chão ou no tampo, pelo tipo do objeto. */
  props: Partial<Record<Kind, (g: Group) => Prop>>
}

/** Uma peça de enredo no lugar. `turn` é para onde ela vira; sem isso, fica de costas para a parede mais perto. */
export interface Prop {
  turn?: number
  /** A altura da base, contada do piso; sem isso, a do ponto. */
  y?: number
  gadget?: Gadget
}

/** A cara de um cenário: acabamento, enfeites, luzes e pontos de vista. */
export interface Scenery {
  dress(view: HouseView): void
  nooks: Record<string, Nook>
  /** O nome de cada cômodo com esconderijo. A voz que anuncia cada um é a fala `lugar-<chave>` de lines.json. */
  rooms: Record<string, string>
  /** Os nomes no mapa grande. Andar de um cômodo só não precisa, porque já tem o nome do andar. */
  places: Place[]
  /** O que cada enredo põe na casa, pelo id dele. */
  plots: Record<string, PlotLook>
  /** O barulho de cada entrada do assassino, para quem joga sem som. */
  noises: Record<string, string>
  /** A cena da sala de espera e da festa do fim, no térreo. */
  lobby: { camera: [number, number, number]; look: [number, number, number]; seats: [x: number, z: number][] }
}

/** Os cenários, pelo mesmo id de server/internal/game/scenario.go. */
export const sceneries: Record<string, Scenery> = { mansao: mansion }
