// The same messages as server/internal/transport/format.go.

export type Kind =
  | 'book' | 'letter' | 'mark' | 'picture' | 'safe' | 'lever' | 'clock' | 'fuse-box' | 'chest' | 'door' | 'hideout' | 'wardrobe' | 'clue'
  | 'fruit-bowl' | 'cauldron' | 'bell' | 'seating' | 'gramophone' | 'piano' | 'tray' | 'set-table' | 'ingredient'
  | 'locket' | 'easel' | 'animal' | 'coffin' | 'bier' | 'stamp' | 'notary'
  | 'candle' | 'ball' | 'album' | 'grimoire' | 'tile' | 'board'
  | 'telephone' | 'plating' | 'lodger' | 'sign' | 'buzzer' | 'ornament' | 'washer' | 'boiler' | 'heater'
  | 'bucket'
  | 'key-rack' | 'camera' | 'pose' | 'till' | 'elevator'
  | 'searchlight' | 'launcher' | 'melon' | 'drain' | 'hole' | 'pump' | 'helm'
  | 'diva' | 'glass-tower' | 'stage-lamp' | 'hatch' | 'prompter' | 'karaoke'
  | 'stash' | 'belt' | 'scanner' | 'crane' | 'chute' | 'radio' | 'hotline'
  | 'torn' | 'map-table' | 'sand' | 'springboard' | 'compass' | 'motor' | 'pipe' | 'tide'
  | 'ram' | 'clutter' | 'bottles' | 'crank' | 'folder' | 'dummy' | 'surgery-lamp'
  | 'vials' | 'vial-chart' | 'hiccups' | 'scan-desk' | 'dish' | 'microscope' | 'airlock' | 'airlock-lever' | 'quarantine-chair'
  | 'consult-desk' | 'consult-file' | 'tube-station' | 'tube-switch' | 'tube-bend' | 'sleeper' | 'night-door' | 'mummy' | 'bandage'
  | 'ticket-machine' | 'ticket-window' | 'jelly' | 'jelly-key' | 'rubber-heart' | 'heart-dummy' | 'laugh-meter'
  | 'prank'

/** A point on the floor. f is the storey: 0 is the ground floor and -1 the cellar. */
export interface Spot {
  x: number
  z: number
  f: number
}

export interface Rect {
  x1: number
  z1: number
  x2: number
  z2: number
}

export interface Floor extends Rect {
  f: number
  name: string
}

/** Goes up from the floor f to the next one, in the direction of dx and dz. */
export interface Stair extends Rect {
  f: number
  dx: number
  dz: number
}

export interface Box extends Rect {
  kind: string
  id?: string
  f: number
  y: number
  h: number
}

export interface Thing extends Spot {
  id: string
  kind: Kind
  label: string
  y: number
}

export interface House {
  floors: Floor[]
  stairs: Stair[]
  boxes: Box[]
  objects: Thing[]
}

export interface Puzzle {
  id: string
  label: string
  goal: string
  clues: string
}

/** A part of the crime: who, where or how. */
export interface Question {
  id: string
  label: string
  options: string[]
}

export interface Clue {
  id: string
  label: string
  puzzle: string
  question: string
}

/** The house. The same one works for many plots. */
export interface Scenario {
  id: string
  name: string
}

/** The mystery of the match: it changes from one to the next, without changing the house. */
export interface Plot {
  id: string
  name: string
  /** The puzzle that lights the cellar and the attic; empty if they already have light. */
  light: string
  /** Where the letter that confirms a clue is. */
  letter: string
  puzzles: Puzzle[]
  questions: Question[]
  clues: Clue[]
  /** What this plot puts in the house, besides what belongs to it. */
  objects: Thing[]
}

export interface ClueState {
  id: string
  /** It has already shown up in the house. */
  out: boolean
  /** Who got it; 0 for nobody. */
  owner: number
  /** Everybody may read it. */
  open: boolean
  /** Empty for whoever may not read it. */
  text: string
  /** What the saboteur may say instead. Nobody else gets it. */
  lie?: string
}

/** Something the person has read around the house. It is written down by itself, and only in this notebook. */
export interface Memo {
  id: string
  kind: Kind
  title: string
  text: string
}

/** The notebook of this person: what was read, what is known about each clue and how the vote is going. */
export interface Notebook {
  t: 'notebook'
  clues: ClueState[]
  voting: boolean
  letter: boolean
  voted: number[]
  tied: string[]
  mine: number[] | null
  memos: Memo[]
}

export interface PuzzleState {
  id: string
  done: boolean
  open: boolean
  found: number
  total: number
}

export interface Progress {
  t: 'progress'
  puzzles: PuzzleState[]
  doors: string[]
  /** The ingredients already in the soup, in order. */
  pot?: string[]
  /** The ones that somebody left out of place. */
  strewn?: (Spot & { id: string })[]
}

export interface PlayerState extends Spot {
  id: number
  name: string
  character: string
  chose: boolean
  on: boolean
  yaw: number
  run: boolean
  fall: boolean
  hide: string
  closet: string
  /** Has a banana peel in the hand. */
  peel: boolean
  soup: Soup
  /** Goes around with the bell, that rings at each step. */
  bell: boolean
  /** The ingredient in the hands. */
  item?: string
  /** Carries the tray of the toast. */
  tray?: boolean
  /** How much the tray sways, from 0 to 1. At 1, everything falls. */
  sway?: number
  /** Is at one end of the coffin. */
  load?: boolean
  /** Only what everybody can see. A server from before the live score does not send it. */
  score?: number
  /** Won the last match. */
  crown?: boolean
  /** Goes around under the ghost sheet. */
  sheet?: boolean
  /** What this person has, in the hospital: a key of `illnesses` (outbreak.ts). */
  ill?: string
  /** What a puzzle did to the body, for a while: 'flat' is thin as paper. */
  shape?: string
  /** What the vials did to the body, until the opposite one: a sign for the head, the height and the girth. */
  build?: string
  /** Left the wardrobe of the hospital in one of its gowns. */
  gown?: boolean
  /** After a match: still at the ranking, and not in the lobby. */
  reading?: boolean
}

/** The effect of the soup; empty for whoever did not drink it. */
export type Soup = '' | 'thin' | 'head' | 'hiccup'

export interface PeelState extends Spot {
  who: number
}

export interface KillerState extends Spot {
  yaw: number
  fall: boolean
  /** Fallen or celebrating: he sees nobody. */
  blind: boolean
  /** Standing still, sniffing a hiding place. */
  sniff: boolean
  /** Seasick: he only thinks of the bucket. */
  sick?: boolean
  /** Nobody deserved the crown, so he wears it. */
  crown?: boolean
  /** He catches it too. */
  ill?: string
}

export interface State {
  t: 's'
  phase: 'lobby' | 'playing' | 'over'
  left: number
  total: number
  paused: boolean
  dark: boolean
  /** Seconds until the killer comes in; 0 outside of the countdown. */
  coming: number
  /** The hiding places of this blackout. */
  hides: string[]
  lever: number
  hands: number
  /** Who is turning the gramophone. */
  disc?: number
  /** Who picks the place and starts the match. */
  host?: number
  players: PlayerState[]
  peels: PeelState[]
  killer: KillerState | null
  meeting: MeetingState | null
  /** The wave, while the ship whistles or leans. */
  sea?: SeaState
  things?: ThingState[]
  /** What the impostor left around the house: the keys of `pranks` in the scenery. */
  pranks?: string[]
}

/** A piece that moves or changes its look during the match. What `n` means depends on the piece: lit, open, how many hands. */
export interface ThingState extends Spot {
  id: string
  yaw: number
  n: number
}

/** `side` is where the floor pushes: 1 to +z, -1 to -z. `left` counts what is left of the whistle or of the slope. */
export interface SeaState {
  side: number
  left: number
  tilting: boolean
}

/** The meeting of the bell. `voted` tells who has already voted, and not for whom. */
export interface MeetingState {
  left: number
  voted: number[]
}

/** The end of the meeting. `who` is 0 when nobody got the bell. */
export interface Tally {
  t: 'tally'
  who: number
  votes: { from: number; to: number }[]
  /** It was the impostor, and `clues` are the ones they had opened. */
  caught?: boolean
  clues?: string[]
  /** What the butler says about it: `hint-<line>`. */
  line?: string
}

/** The errand of the impostor. Nobody else gets it. */
export interface Task extends Spot {
  t: 'task'
  /** Empty between two errands. */
  prank: string
  y: number
  left: number
  held: number
  busy: boolean
  /** The time waits: the lights are out, or the impostor is locked up. */
  still: boolean
  /** How many clues may be opened. */
  rights: number
}

export interface Rank {
  id: number
  name: string
  character: string
  score: number
  title: string
  /** The points nobody knew about until the end, already in `score`. */
  kept?: { id: string; points: number }[]
  crown?: boolean
  /** How many this person has won in the room. */
  crowns?: number
}

export interface End {
  t: 'end'
  won: boolean
  left: number
  solved: number
  total: number
  answer: string
  /** The truth next to what the group answered; empty if there was no time. */
  crime: { label: string; truth: string; said: string }[]
  ranking: Rank[]
  /** 0 if the match ended without a saboteur. */
  saboteur: number
  /** Who was the saboteur until the match went on without one. */
  fallen?: number
  /** The killer took the crown. Absent in rooms from before the crown. */
  king?: boolean
}

/** What a fuse box shows. `key` is the one that the other box has to pull, or -1. */
export interface Wires {
  t: 'wires'
  step: number
  total: number
  alone: boolean
  yours: boolean
  key: number
}

export interface GameEvent {
  t: 'ev'
  k:
    | 'prank' | 'news' | 'bell-place'
    | 'dark' | 'light' | 'cue' | 'enter' | 'trip' | 'say' | 'caught' | 'freed' | 'opened' | 'allLocked' | 'bang' | 'point'
    | 'buzz' | 'solved' | 'help' | 'door' | 'lever' | 'twang' | 'tick' | 'cuckoo' | 'switch' | 'shock' | 'sneeze' | 'clue' | 'shared' | 'tie'
    | 'peel' | 'drop' | 'slip' | 'soup' | 'hic' | 'heard' | 'sniff' | 'laughed' | 'meet'
    | 'riot' | 'key' | 'tray' | 'crash' | 'take' | 'burp' | 'plop' | 'tidy'
    | 'boo' | 'cornered' | 'yap' | 'grab' | 'thud' | 'denied' | 'stamp' | 'lit' | 'puff' | 'ghost' | 'offended' | 'misstep' | 'step' | 'letter' | 'cackle'
    | 'complaint' | 'knock' | 'wrong-room' | 'sign' | 'alarm' | 'splash' | 'pair' | 'hiss' | 'whistle' | 'snore' | 'awake' | 'blurry' | 'snap' | 'till'
    | 'horn' | 'wave' | 'seasick' | 'bucket'
    | 'outbreak' | 'infected' | 'healed' | 'achoo' | 'blown' | 'doze'
    | 'call' | 'lift' | 'ding' | 'overweight' | 'doorstop'
    | 'beam' | 'toss' | 'gripe' | 'rescued' | 'plunk' | 'bonk' | 'squash' | 'thump' | 'burst' | 'plug' | 'jet' | 'skim' | 'wreck'
    | 'mic' | 'scream' | 'glass' | 'shatter' | 'collapse' | 'dazzle' | 'scorch' | 'verse' | 'sour' | 'booed'
    | 'stash' | 'cheese' | 'peg' | 'gag' | 'seized' | 'outrage' | 'smuggled' | 'claw' | 'chute' | 'slip-wheel'
    | 'radio' | 'ringing' | 'stamped' | 'hangup' | 'unanswered' | 'busted'
    | 'lay' | 'wrong-map' | 'gull' | 'sink' | 'misread' | 'part' | 'zap' | 'pulled' | 'heave' | 'aground'
    | 'ram-on' | 'clutter' | 'clutter-back' | 'ram-over' | 'ram-crash' | 'ram-weak' | 'ram-hit' | 'ram-landed'
    | 'bottle-wrong' | 'bottle-right' | 'footprints' | 'rolling' | 'shaped' | 'file-wrong' | 'file-right'
    | 'grabbed' | 'jolt' | 'extracted' | 'tremor'
    | 'sipped' | 'vials-checked' | 'hic-on' | 'hic-jump' | 'hic-caught' | 'hic-scared' | 'dish' | 'blended' | 'blend-wrong' | 'blend-right'
    | 'airlock-run' | 'airlock-turn' | 'airlock-alarm' | 'chair'
    | 'mime' | 'consult-right' | 'consult-wrong' | 'tube-sent' | 'tube-flip' | 'tube-pop' | 'tube-in'
    | 'night-door' | 'sleeper-bump' | 'sleeper-awake' | 'sleeper-out' | 'bandage' | 'bandage-off' | 'bandage-under' | 'bandage-tight' | 'bandage-back'
    | 'ticket' | 'ticket-open' | 'ticket-beat' | 'ticket-right' | 'ticket-bones' | 'ticket-row' | 'ticket-wrong' | 'ticket-shush'
    | 'jelly-on' | 'jelly-jump' | 'jelly-land' | 'jelly-stuck' | 'jelly-key'
    | 'heart-take' | 'heart-throw' | 'heart-catch' | 'heart-bonk' | 'heart-loose' | 'heart-in' | 'laugh-mark' | 'laugh-grave'
  who?: number
  id?: string
  text?: string
  f?: number
  x?: number
  y?: number
  z?: number
  turn?: number
}

/** The panels of the puzzles in toys.ts. */
export type Toy =
  | 'locket' | 'easel' | 'ball' | 'album' | 'grimoire' | 'board' | 'telephone' | 'plating' | 'washer' | 'boiler' | 'key-rack' | 'camera' | 'till' | 'elevator' | 'helm'
  | 'karaoke' | 'prompter' | 'scanner' | 'hotline'
  | 'map-table' | 'springboard' | 'compass' | 'tide'
  | 'bottles' | 'crank' | 'dummy'
  | 'vials' | 'vial-chart' | 'microscope'
  | 'consult-desk' | 'consult-file'

/** Who is handling the open panel and who is watching. `by` is 0 when it closed; `idle` tells that the turn can be taken. */
export interface Audience {
  t: 'audience'
  by: number
  who: number[] | null
  idle?: boolean
}

/** What the open panel shows now, only for whoever is in it. What the numbers mean depends on the panel: see toys.ts. */
export interface Show {
  t: 'show'
  k: string
  nums?: number[]
  names?: string[]
  text?: string
}

/** The rocks ahead, only for who is on the open deck: x, z and radius. `sail` and `side` say how fast they come, in meters per second. */
export interface Lookout {
  t: 'lookout'
  rocks: [number, number, number][]
  sail: number
  side: number
}

/** The places on the bill, and how many stories of each one somebody here has already played. */
export interface Venues {
  t: 'venues'
  /** Empty until the host picks one. */
  pick: string
  /** There will be an impostor, if enough people play. A server from before the switch does not send it. */
  impostor?: boolean
  list: { id: string; played: number; total: number }[]
}

export interface Welcome extends Spot {
  t: 'welcome'
  you: number
  max: number
  /** Where this person is. In the lobby, the house of the next match does not exist yet. */
  phase: State['phase']
  scenario: Scenario
  plot: Plot
  house: House
  finds: Thing[] | null
  progress: Progress
  end?: End
}

export type Incoming =
  | State
  | End
  | GameEvent
  | Welcome
  | Venues
  | Progress
  | Notebook
  | Wires
  | { t: 'start'; round: number; scenario: string; house: House; plot: Plot; finds: Thing[] }
  | ({ t: 'fix' } & Spot)
  | Tally
  /** `over` says that the match goes on without a saboteur, and then `saboteur` tells who had been one. */
  | { t: 'role'; saboteur: boolean; over?: boolean }
  | Task
  /** The ghost sheet is with this person for so many blackouts; 0 without it. */
  | { t: 'sheet'; left: number }
  /** The ticket in the hand of this person, and of nobody else; 0 without one. */
  | { t: 'ticket'; n: number }
  | { t: 'read'; title: string; text: string; lie?: string }
  | { t: 'open'; k: 'safe' | 'clock' | 'fuse-box' | 'chest' | 'letter' | 'bell' | 'seating' | 'gramophone' | 'piano' | Toy; size?: number; names?: string[]; by?: number; next?: boolean }
  | Audience
  | { t: 'draft'; code: string }
  /** The paint on the walls of a floor: four corners for each piece, with x, y and z. */
  | { t: 'paint'; f: number; pieces: number[][] }
  | Show
  | Lookout
  | { t: 'tune'; notes: string[] }
  /** How strong the cheese smells to this person, from 0 to 4; -1 is a closed nose. */
  | { t: 'smell'; level: number }
  /** A piece of the map, only for who picked it up: the drawing on each edge, by its place in torn.ts, or -1. */
  | { t: 'torn'; title: string; text: string; left: number; right: number }
  /** How many quarters of a turn the directions are off for this person. */
  | { t: 'spin'; turn: number }
  | { t: 'note'; id: string; who?: string }
  | { t: 'signal'; from: number; data: string }
  /** The report about this person was written down. */
  | { t: 'reported'; who: number }
  | { t: 'full' }
  | { t: 'gone' }
  | { t: 'moved' }
