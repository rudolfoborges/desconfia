import type { Group, Vector3 } from 'three'
import type { MusicName } from './audio'
import type { Serving } from './carried'
import { cruise } from './cruise'
import { hospital } from './hospital'
import type { Gadget } from './gadgets'
import { hotel } from './hotel'
import type { HouseView } from './house'
import { mansion } from './mansion'
import type { PanelText } from './toys'
import type { Kind, Rect, Thing, Toy } from './types'
import type { Swell } from './wave'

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
  /** Quem responde na bola: a voz dele em lines.json. Sem isso, o fantasma. */
  oracle?: string
  /** O barulho do bicho que foge. */
  pet?: string
  /** Uma por pista do crime, de frente para +z e centrada no ponto dela. */
  clues: Record<string, (g: Group) => void>
  /** O que só existe neste enredo, com a base no chão ou no tampo, pelo tipo do objeto. */
  props: Partial<Record<Kind, (g: Group, o: Thing) => Prop>>
  /** O que se lê no painel de cada enigma. */
  panels?: Partial<Record<Toy, PanelText>>
  /** O que dizer no botão de ação, quando o que a casa já diz não serve. */
  verbs?: Partial<Record<Kind, string>>
  /** Who wakes up when the bell rings, just before the number. Without it, the best man of the wedding. */
  sleeper?: string
  /** O que balança na bandeja deste enredo, e o nome do que se leva em dupla. Os dois com o artigo. */
  carry?: { tray?: { name: string; serving: Serving }; load?: string }
  /** Where the floor leans to the side the group is on. The view leans with it. */
  crooked?: Rect & { f: number }
}

/** Uma peça de enredo no lugar. `turn` é para onde ela vira; sem isso, fica de costas para a parede mais perto. */
export interface Prop {
  turn?: number
  /** A altura da base, contada do piso; sem isso, a do móvel embaixo dela. */
  y?: number
  gadget?: Gadget
  /** Anda pela casa: vai para onde o servidor disser que está a peça de mesmo id. */
  roams?: boolean
  /** Goes fast, and has to be right where the server says. */
  quick?: boolean
}

/** A cara de um cenário: acabamento, enfeites, luzes e pontos de vista. */
export interface Scenery {
  /** O lugar no meio de uma frase: "na mansão". */
  inside: string
  /** O que tem no caldeirão da cozinha. */
  soup: string
  music: MusicName
  /** Darker, with shadows and a wet floor (gloom.ts). */
  gloomy?: boolean
  /** Diseases go from one to another here (outbreak.ts). */
  catching?: boolean
  dress(view: HouseView): void
  /** Only for a place that sails: moves what is around it, at every frame. */
  sail?(dt: number, swell: Swell, eye: Vector3): void
  /** Lets go of what it still holds, when the group leaves. */
  strike?(): void
  nooks: Record<string, Nook>
  /** O nome de cada cômodo com esconderijo. A voz que anuncia cada um é a fala `lugar-<chave>` de lines.json. */
  rooms: Record<string, string>
  /** Os nomes no mapa grande. Andar de um cômodo só não precisa, porque já tem o nome do andar. */
  places: Place[]
  /** O que cada enredo põe na casa, pelo id dele. */
  plots: Record<string, PlotLook>
  /** Os painéis que são da casa, e não de um enredo. */
  panels?: Partial<Record<Toy, PanelText>>
  /** O barulho de cada entrada do assassino, para quem joga sem som. */
  noises: Record<string, string>
  /** A cena da sala de espera e da festa do fim, no térreo. */
  lobby: { camera: [number, number, number]; look: [number, number, number]; seats: [x: number, z: number][] }
}

/** Os cenários, pelo mesmo id de server/internal/game/scenario.go. */
export const sceneries: Record<string, Scenery> = { mansao: mansion, hotel, cruise, hospital }
