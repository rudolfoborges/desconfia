import type { Group, Vector3 } from 'three'
import type { MusicName } from './audio'
import type { Serving } from './carried'
import { cruise } from './cruise'
import { hospital } from './hospital'
import type { Gadget } from './gadgets'
import { hotel } from './hotel'
import type { Dusk } from './gloom'
import type { HouseView } from './house'
import { mansion } from './mansion'
import type { Prank } from './mischief'
import type { PanelText } from './toys'
import type { Kind, Rect, Thing, Toy } from './types'
import type { Swell } from './wave'

/** What is seen from inside a wardrobe or a hiding place. */
export interface Nook {
  yaw: number
  /** The height of the eyes from the floor. */
  y?: number
  /** How far the eyes go ahead in the direction of the look. */
  ahead?: number
  /** The room of the hiding place: a key of `rooms`. A wardrobe has none. */
  room?: string
}

/** The name of a room on the map, and where to write it. */
export interface Place {
  f: number
  x: number
  z: number
  name: string
}

/** The drawings of a plot. */
export interface PlotLook {
  /** The line that opens the match: `hint-<start>` in lines.json. */
  start: string
  /** Where the letter that confirms a clue comes from, and what has to happen before the vote. */
  letter: { from: string; after: string }
  /** Who answers in the crystal ball: the voice in lines.json. Without it, the ghost. */
  oracle?: string
  /** The noise of the animal that runs away. */
  pet?: string
  /** One for each clue of the crime, facing +z and centered at its point. */
  clues: Record<string, (g: Group) => void>
  /** What only exists in this plot, with the base on the floor or on the furniture, by the kind of the object. */
  props: Partial<Record<Kind, (g: Group, o: Thing) => Prop>>
  /** What is written in the panel of each puzzle. */
  panels?: Partial<Record<Toy, PanelText>>
  /** What the action button says, when what the house says does not fit. */
  verbs?: Partial<Record<Kind, string>>
  /** Who wakes up when the bell rings, just before the number. Without it, the best man of the wedding. */
  sleeper?: string
  /** What swings on the tray of this plot, and the name of what is carried by two. Both with the article. */
  carry?: { tray?: { name: string; serving: Serving }; load?: string }
  /** Where the floor leans to the side the group is on. The view leans with it. */
  crooked?: Rect & { f: number }
}

/** A piece of a plot in its place. `turn` is where it faces; without it, the back is to the closest wall. */
export interface Prop {
  turn?: number
  /** The height of the base, from the floor; without it, the one of the furniture below. */
  y?: number
  gadget?: Gadget
  /** Goes around the house: to where the server says that the piece with the same id is. */
  roams?: boolean
  /** Goes fast, and has to be right where the server says. */
  quick?: boolean
}

/** The look of a place: finishes, decorations, lights and points of view. */
export interface Scenery {
  /** The place in the middle of a sentence: "na mansão". */
  inside: string
  /** What is in the cauldron of the kitchen. */
  soup: string
  music: MusicName
  /** Darker, with shadows and a floor that reflects (gloom.ts). */
  gloomy?: Dusk
  /** Diseases go from one to another here (outbreak.ts). */
  catching?: boolean
  dress(view: HouseView): void
  /** Only for a place that sails: moves what is around it, at every frame. */
  sail?(dt: number, swell: Swell, eye: Vector3): void
  /** Lets go of what it still holds, when the group leaves. */
  strike?(): void
  nooks: Record<string, Nook>
  /** The name of each room with a hiding place. The voice that announces it is the line `place-<key>` in lines.json. */
  rooms: Record<string, string>
  /** The names on the big map. A floor with a single room does not need one, because it already has the name of the floor. */
  places: Place[]
  /** What each plot puts in the house, by its id. */
  plots: Record<string, PlotLook>
  /** The panels of the house, and not of a plot. */
  panels?: Partial<Record<Toy, PanelText>>
  /** The noise of each way in of the killer, for whoever plays without sound. */
  noises: Record<string, string>
  /** What the impostor may be up to here, by the ids of the `pranks` of the scenario, on the server. */
  pranks: Record<string, Prank>
  /** The scene of the party at the end, on the ground floor. */
  lobby: { camera: [number, number, number]; look: [number, number, number]; seats: [x: number, z: number][] }
}

/** The places, by the same id as server/internal/game/scenario.go. */
export const sceneries: Record<string, Scenery> = { mansion: mansion, hotel, cruise, hospital }
