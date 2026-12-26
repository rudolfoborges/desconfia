import type { Group } from 'three'
import type { HouseView } from './house'
import { mansion } from './mansion'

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

/** A cara de um cenário: acabamento, enfeites, luzes e pontos de vista. */
export interface Scenery {
  dress(view: HouseView): void
  nooks: Record<string, Nook>
  /** O nome de cada cômodo com esconderijo. A voz que anuncia cada um é a fala `lugar-<chave>` de lines.json. */
  rooms: Record<string, string>
  /** Os nomes no mapa grande. Andar de um cômodo só não precisa, porque já tem o nome do andar. */
  places: Place[]
  /** O desenho de cada pista do crime, de frente para +z e centrado no ponto dela. */
  clues: Record<string, (g: Group) => void>
  /** O barulho de cada entrada do assassino, para quem joga sem som. */
  noises: Record<string, string>
  /** A cena da sala de espera e da festa do fim, no térreo. */
  lobby: { camera: [number, number, number]; look: [number, number, number]; seats: [x: number, z: number][] }
}

/** Os cenários, pelo mesmo id de server/internal/game/scenario.go. */
export const sceneries: Record<string, Scenery> = { mansao: mansion }
