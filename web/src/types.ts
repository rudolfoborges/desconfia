// Espelha as mensagens de server/internal/transport/format.go.

export type Kind =
  | 'livro' | 'carta' | 'marca' | 'quadro' | 'cofre' | 'alavanca' | 'relogio' | 'disjuntor' | 'arca' | 'porta' | 'esconderijo' | 'armario' | 'pista'
  | 'fruteira' | 'caldeirao' | 'sino' | 'lugares' | 'gramofone' | 'piano' | 'bandeja' | 'mesa-posta' | 'ingrediente'
  | 'medalhao' | 'cavalete' | 'bicho' | 'caixao' | 'velorio' | 'carimbo' | 'tabeliao'
  | 'vela' | 'bola' | 'album' | 'grimorio' | 'ladrilho' | 'tabuleiro'
  | 'telefone' | 'montagem' | 'hospede' | 'plaquinha' | 'campainha' | 'enfeite' | 'lavadora' | 'caldeira' | 'aquecedor'
  | 'bucket'
  | 'quadro-chaves' | 'camera' | 'posicao' | 'caixa' | 'elevador'
  | 'searchlight' | 'launcher' | 'melon' | 'drain' | 'hole' | 'pump' | 'helm'
  | 'diva' | 'glass-tower' | 'stage-lamp' | 'hatch' | 'prompter' | 'karaoke'
  | 'stash' | 'belt' | 'scanner' | 'crane' | 'chute' | 'radio' | 'hotline'
  | 'torn' | 'map-table' | 'sand' | 'springboard' | 'compass' | 'motor' | 'pipe' | 'tide'
  | 'ram' | 'clutter' | 'bottles' | 'crank' | 'folder' | 'dummy' | 'surgery-lamp'
  | 'vials' | 'vial-chart' | 'hiccups' | 'scan-desk' | 'dish' | 'microscope' | 'airlock' | 'airlock-lever' | 'quarantine-chair'
  | 'consult-desk' | 'consult-file' | 'tube-station' | 'tube-switch' | 'tube-bend' | 'sleeper' | 'night-door' | 'mummy' | 'bandage'
  | 'ticket-machine' | 'ticket-window' | 'jelly' | 'jelly-key' | 'rubber-heart' | 'heart-dummy' | 'laugh-meter'

/** Um ponto no piso. f é o andar: 0 é o térreo e -1 é o porão. */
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

/** Sobe do andar f para o de cima, na direção de dx e dz. */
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

/** Uma parte do crime: quem, onde ou como. */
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

/** A casa. A mesma serve para vários enredos. */
export interface Scenario {
  id: string
  name: string
}

/** O mistério da partida: muda de uma para a outra, sem trocar de casa. */
export interface Plot {
  id: string
  name: string
  /** O enigma que acende o porão e o sótão; vazio se eles já começam acesos. */
  light: string
  /** Onde fica a carta que confirma uma pista. */
  letter: string
  puzzles: Puzzle[]
  questions: Question[]
  clues: Clue[]
  /** O que este enredo põe na casa, além do que é dela. */
  objects: Thing[]
}

export interface ClueState {
  id: string
  /** Já apareceu na casa. */
  out: boolean
  /** Quem pegou; 0 se ninguém. */
  owner: number
  /** Todos podem ler. */
  open: boolean
  /** Vazio para quem não pode ler. */
  text: string
  /** O que o sabotador pode dizer no lugar. Só ele recebe. */
  lie?: string
}

/** Algo que a pessoa leu pela casa. Fica anotado sozinho, e só no caderno dela. */
export interface Memo {
  id: string
  kind: Kind
  title: string
  text: string
}

/** O caderno desta pessoa: o que ela leu, o que se sabe de cada pista e como anda a votação. */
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
  /** Os ingredientes que já foram para a sopa, na ordem. */
  pot?: string[]
  /** Os que alguém largou fora do lugar. */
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
  /** Está com uma casca de banana na mão. */
  peel: boolean
  soup: Soup
  /** Anda com o sino, que toca a cada passo. */
  bell: boolean
  /** O ingrediente que está levando. */
  item?: string
  /** Leva a bandeja do brinde. */
  tray?: boolean
  /** Quanto a bandeja balança, de 0 a 1. Em 1, tudo cai. */
  sway?: number
  /** Está em uma das pontas do caixão. */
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

/** O efeito da sopa do caldeirão; vazio para quem não bebeu. */
export type Soup = '' | 'fina' | 'cabeca' | 'soluco'

/** Uma casca de banana no chão. */
export interface PeelState extends Spot {
  who: number
}

export interface KillerState extends Spot {
  yaw: number
  fall: boolean
  /** Caído ou comemorando: não enxerga ninguém. */
  blind: boolean
  /** Parado, cheirando um esconderijo. */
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
  /** Segundos até o assassino entrar; 0 fora da contagem. */
  coming: number
  /** Esconderijos que valem neste apagão. */
  hides: string[]
  lever: number
  hands: number
  /** Quem está girando o gramofone. */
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
}

/** Uma peça que se mexe ou muda de cara durante a partida. O sentido de `n` depende da peça: acesa, aberta, quantas mãos. */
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

/** A reunião do sino. voted diz quem já votou, e não em quem. */
export interface MeetingState {
  left: number
  voted: number[]
}

/** O fim da reunião. who é 0 quando ninguém ficou com o sino. */
export interface Tally {
  t: 'tally'
  who: number
  votes: { from: number; to: number }[]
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
  /** A verdade ao lado do que o grupo respondeu; vazio se não deu tempo. */
  crime: { label: string; truth: string; said: string }[]
  ranking: Rank[]
  /** 0 se a partida não tinha sabotador. */
  saboteur: number
  /** The killer took the crown. Absent in rooms from before the crown. */
  king?: boolean
}

/** O que um quadro de luz mostra. key é a chave que o outro quadro precisa puxar, ou -1. */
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

/** Os painéis dos enigmas novos, em toys.ts. */
export type Toy =
  | 'medalhao' | 'cavalete' | 'bola' | 'album' | 'grimorio' | 'tabuleiro' | 'telefone' | 'montagem' | 'lavadora' | 'caldeira' | 'quadro-chaves' | 'camera' | 'caixa' | 'elevador' | 'helm'
  | 'karaoke' | 'prompter' | 'scanner' | 'hotline'
  | 'map-table' | 'springboard' | 'compass' | 'tide'
  | 'bottles' | 'crank' | 'dummy'
  | 'vials' | 'vial-chart' | 'microscope'
  | 'consult-desk' | 'consult-file'

/** Quem mexe no painel aberto e quem assiste. by é 0 quando ele fechou; idle diz que dá para pegar a vez. */
export interface Audience {
  t: 'audience'
  by: number
  who: number[] | null
  idle?: boolean
}

/** O que o painel aberto mostra agora, só para quem está nele. O sentido dos números depende do painel: veja toys.ts. */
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
  | { t: 'role'; saboteur: boolean }
  /** The ghost sheet is with this person for so many blackouts; 0 without it. */
  | { t: 'sheet'; left: number }
  /** The ticket in the hand of this person, and of nobody else; 0 without one. */
  | { t: 'ticket'; n: number }
  | { t: 'read'; title: string; text: string; lie?: string }
  | { t: 'open'; k: 'cofre' | 'relogio' | 'disjuntor' | 'arca' | 'carta' | 'sino' | 'lugares' | 'gramofone' | 'piano' | Toy; size?: number; names?: string[]; by?: number; next?: boolean }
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
  | { t: 'full' }
  | { t: 'gone' }
  | { t: 'moved' }
