import { hold, isTouch } from './input'
import { canShare, share as send } from './app'
import { image } from './assets'
import { characterOf, characters } from './characters'
import { button, el } from './dom'
import { bellCard, MeetingBar, type Paper, roleCard, tallyCard } from './meeting'
import { HouseMap, type Hunter } from './map'
import { discCard, pianoCard, seatsCard, type DiscCard, type PianoCard, type SeatsCard } from './dinner'
import { letterCard, lieNote, memoList, NotebookPanel, type CaseView } from './notebook'
import { crownIcon, rankingList } from './ranking'
import { gestureIcon, gestures } from './gestures'
import { GroupCard } from './group'
import { bracelets, type Crossing } from './hospital-airlock'
import { illnesses } from './outbreak'
import type { Place } from './scenarios'
import { tornNames, tornPiece } from './torn'
import { toyCards, type PanelText, type ToyCard } from './toys'
import type { End, House, Kind, MeetingState, PlayerState, Puzzle, PuzzleState, Show, Tally, Thing, ThingState, Toy, Venues, Wires } from './types'
import { plays, roomIn } from './net'
import { venues } from './venues'

/** What the killer mumbles while the house loads. */
const excuses = [
  'Peraí! Perdi a chave da minha própria casa.',
  'Estou passando o casaco. Assassino amassado ninguém respeita.',
  'Quem deixou esse tapete aqui? Ah. Fui eu.',
  'Não entrem ainda! Estou ensaiando a minha entrada.',
  'Alguém viu o meu lampião? Está muito escuro para procurar.',
]
const welcome = 'Podem entrar. Limpem os pés.'

/** The controls of each kind of device. */
function controls() {
  const rows = isTouch
    ? [['Polegar esquerdo', 'anda; passe do círculo para correr'], ['Polegar direito', 'olha em volta'], ['Botão grande', 'faz a ação; segure para a alavanca'], ['Largar', 'aparece quando você tem algo na mão'], ['Caderno', 'mostra as pistas e a votação'], ['Mapa', 'toque nele para ver a casa inteira, e para bloquear ou denunciar alguém']]
    : [['W A S D', 'anda; Shift corre'], ['Mouse', 'olha em volta'], ['E ou clique', 'faz a ação; segure para a alavanca'], ['Q', 'aponta para o grupo'], ['B', 'larga o que está na mão'], ['L', 'veste o lençol, se você ganhar um'], ['C', 'abre o caderno de pistas e a votação'], ['1 a 4', 'mostra o que fazer em cada enigma'], ['M', 'abre o mapa da casa'], ['G', 'abre o grupo, para bloquear ou denunciar alguém'], ['V', 'liga e desliga a sua voz'], ['N', 'liga e desliga a música']]
  const list = el('dl', 'controls')
  for (const [key, what] of rows) list.append(el('dt', '', key), el('dd', '', what))
  list.append(el('dt', 'at-sea', isTouch ? 'Ondinhas' : 'O'), el('dd', 'at-sea', 'deixa a tela reta, se o balanço enjoar'))
  return list
}

/** The app opens it from inside, and the site drops the end of the address. */
function page(name: string, text: string) {
  const a = el('a', '', text)
  a.href = `/${name}.html`
  return a
}

const soupText = { '': '', thin: 'voz fina', head: 'cabeção', hiccup: 'com soluço' }

type MicStatus = 'off' | 'on' | 'asking' | 'blocked'

const micText: Record<MicStatus, string> = { on: 'Microfone ligado', off: 'Ligar microfone', asking: 'Permita o microfone', blocked: 'Sem microfone' }

const NS = 'http://www.w3.org/2000/svg'

/** A drawing of a single color, in a square of 24 by 24. */
function icon(path: string) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const p = document.createElementNS(NS, 'path')
  p.setAttribute('d', path)
  svg.append(p)
  return svg
}

const share = 'M12 1l5 5-2 2-1.7-1.7V15h-2.6V6.3L9 8 7 6zM4 10h4v2.6H6.6V20h10.8v-7.4H16V10h4v12.6H4z'
const corners = 'M3 9V3h6v3H6v3zm12-6h6v6h-3V6h-3zM6 15v3h3v3H3v-6zm15 0v6h-6v-3h3v-3z'
const padlock = 'M6 10V8a6 6 0 0 1 12 0v2h2v12H4V10zm3 0h6V8a3 3 0 0 0-6 0z'
const tick = 'M3 13l4-4 4 4L19 4l3 4-11 12z'
const speaker = 'M2 9v6h4l6 5V4L6 9zM14.5 8a5 5 0 0 1 0 8v-2.4a3 3 0 0 0 0-3.2zM14.5 3.5a9 9 0 0 1 0 17v-2.4a6.7 6.7 0 0 0 0-12.2z'
const note = 'M8 4l13-3v14.5a3.6 3.6 0 1 1-2.6-3.5V6.7L10.6 8.5V19A3.6 3.6 0 1 1 8 15.5z'
const waves = 'M1 7c3.5-4 7-4 11 0s7.5 4 11 0v3.5c-3.5 4-7 4-11 0s-7.5-4-11 0zm0 8c3.5-4 7-4 11 0s7.5 4 11 0v3.5c-3.5 4-7 4-11 0s-7.5-4-11 0z'
const slash = 'M2.2 4.4l2-2L22 20l-2 2z'
const dots = 'M2 9h5v5H2zm7.5 0h5v5h-5zM17 9h5v5h-5z'
const eye = 'M12 5C6.5 5 2.6 9 1 12c1.6 3 5.5 7 11 7s9.4-4 11-7c-1.6-3-5.5-7-11-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z'

/** The ghost sheet from the inside, stretched over the screen. The holes were cut in a hurry, and they meet in the middle, where the aim is. */
const holes = `<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
<path class="cloth" fill-rule="evenodd" d="M-12-12h224v124h-224zM22 46L30 22 48 11 74 10 92 20 100 27 109 19 128 10 154 12 171 24 180 47 173 71 156 85 130 88 110 79 100 71 89 80 68 88 45 85 29 70z"/>
<path class="fold" d="M-12 8L30 22 22 46-12 38zM29 70L45 85 34 112H8zM68 88L89 80 100 71 104 112H74zM130 88L156 85 172 112H140zM173 71L180 47 212 60V96zM154 12L171 24 212 2V-12H160zM74 10L92 20 100 27 96-12H70z"/>
<path class="hem" d="M22 46L30 22 48 11 74 10 92 20 100 27 109 19 128 10 154 12 171 24 180 47 173 71 156 85 130 88 110 79 100 71 89 80 68 88 45 85 29 70z"/>
</svg>`

/** The panels that show the answer: whoever watches one of them may not carry it out. */
const answers = new Set(['locket', 'grimoire', 'telephone', 'gramophone', 'prompter'])
const arrow = 'M12 1l9 11h-5.5v11h-7V12H3z'

/** The keys of the fuse box: color and shape, to be described out loud. */
const wireKeys = [
  { name: 'Vermelha, com triângulo', tint: '#e0533d', path: 'M12 2l11 20H1z' },
  { name: 'Amarela, com lua', tint: '#eab13c', path: 'M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2z' },
  { name: 'Verde, com quadrado', tint: '#4fc4ac', path: 'M3 3h18v18H3z' },
  { name: 'Azul, com raio', tint: '#8c9dff', path: 'M14 1L3 14h7l-2 9 12-14h-8z' },
]

const symbolNames = ['Dentadura', 'Abacaxi', 'Pato', 'Meia furada', 'Bigode', 'Coroa', 'Caveira', 'Guarda-chuva']

/** A line of the list of who is in the match. */
type Mate = PlayerState & { talking: boolean; place: string }

/** A hiding place of this blackout, seen from where the person is. */
export interface Shelter {
  id: string
  room: string
  spot: string
  /** What is left to get there: meters or a stair. */
  way: string
  /** Where to turn, in radians clockwise; 0 is straight ahead. */
  turn: number
  /** Who is already inside. */
  taken: string
}

export interface UiActions {
  /** The view turns, by a drag in px. */
  look(dx: number, dy: number): void
  create(name: string): void
  join(name: string, code: string): void
  start(): void
  character(id: string): void
  /** Where the next match is. Only the host is listened to. */
  choose(id: string): void
  /** The host wants a match with or without an impostor. */
  impostor(on: boolean): void
  /** From the ranking to the lobby. */
  back(): void
  /** Turns everything on or off, even the people. */
  sound(): void
  /** Turns only the music on or off. */
  music(): void
  /** Lets the view lean with the ship, or not. */
  steady(): void
  mic(): void
  /** Asks for the full screen. */
  fill(): void
  press(): void
  release(): void
  point(): void
  /** Drops what is in the hand. */
  drop(): void
  /** Puts the ghost sheet on. */
  sheet(): void
  code(code: string): void
  /** The drawings of the chest, one digit for each. */
  symbols(code: string): void
  pull(key: number): void
  /** One digit for each chair, from the door to the piano. */
  seats(code: string): void
  /** Presses a key of the piano. */
  key(key: number): void
  /** Plays the sound of an animal of the record, only for whoever is there. */
  beast(name: string): void
  turn(minutes: number): void
  ring(): void
  notebook(): void
  /** Opens or closes the map of the whole house. */
  map(): void
  /** The panel to block or report somebody. */
  group(): void
  block(id: number, on: boolean): void
  report(id: number, reason: string): void
  vote(code: string): void
  /** The clue that the letter of the chest will show to everybody. */
  letter(id: string): void
  /** Rings the bell and calls everybody to the hall. */
  gather(): void
  accuse(id: number): void
  /** An action of the panel of a puzzle, already as the server wants it. */
  /** One of the gestures of the consultation. */
  mime(gesture: number): void
  toy(message: Record<string, unknown>): void
  /** The panel closed: gives the control back to the player. */
  closed(kind: string): void
  tap(): void
}

export class Ui {
  private screen = el('div', 'screen')
  private hud = el('div', 'hud')
  private panel = el('div', 'overlay')
  /** The strip that tells who is handling the panel and who is watching. */
  private strip = el('div', 'strip-tag')
  private mirror?: (code: string) => void
  /** Somebody else is handling the open panel, and this person only watches. */
  watching = false
  private feed = el('div', 'feed')
  private alertBox = el('div', 'alert')
  private offline = el('div', 'offline', 'Sem conexão. Tentando voltar ao seu lugar…')
  private clock = el('div', 'clock')
  private chips = el('div', 'chips')
  private goal = el('p', 'goal')
  private errand = el('div', 'errand')
  private errandArrow = icon(arrow)
  private impostor?: HTMLButtonElement
  private micButton = button('', 'sound', () => {
    this.actions.mic()
    this.micButton.blur()
  })
  private puzzles: { info: Puzzle; now: PuzzleState }[] = []
  private picked = ''
  private urgent = ''
  private wiresCard?: { dots: HTMLElement; status: HTMLElement; ask: HTMLElement; keys: HTMLElement }
  private lastWires?: Wires
  private caseChip = button('', 'chip crime', () => {
    this.actions.notebook()
    this.caseChip.blur()
  })
  private book: NotebookPanel
  private case?: CaseView
  private chestSlots?: { clear(): void; card: HTMLElement }
  private seatsPanel?: SeatsCard
  private discPanel?: DiscCard
  private pianoPanel?: PianoCard
  private toyPanel?: ToyCard
  private groupPanel?: GroupCard
  /** How the person left the guests, to not do everything again at each visit. */
  private seating: number[] = []
  private mates = el('ul', 'mates')
  private caption = el('p', 'caption')
  private prompt = el('div', 'prompt')
  private act = el('button', 'act')
  private pointer = el('button', 'pointer', 'Apontar')
  private toss = el('button', 'toss')
  /** The ghost sheet this person is keeping. */
  private linen = el('button', 'linen')
  /** What is seen from under it: two holes. */
  private veil = el('div', 'veil')
  /** The eyes that shut by themselves. */
  private lids = el('div', 'lids', el('i'), el('i'))
  /** What this person has, and how to get rid of it. */
  private illness = el('div', 'illness')
  private crossing = el('div', 'crossing')
  private ticket = el('div', 'ticket')
  private mimes = el('div', 'mimes')
  private cotton = el('div', 'cotton')
  private illnessKey = ''
  /** The points this person has just made or lost. */
  private gain = el('div', 'gain')
  private meterName = el('span')
  /** The wave: where the floor pushes, and what to do about it. */
  private swellArrow = icon(arrow)
  private swellText = el('b')
  private swell = el('div', 'swell', this.swellArrow as unknown as HTMLElement, this.swellText)
  private steady = button('', 'sound steady-switch', () => {
    this.actions.steady()
    this.steady.blur()
  })
  private meter = el('div', 'noise', this.meterName, el('i', '', el('b')))
  private cross = el('div', 'cross')
  private slats = el('div', 'slats')
  /** The green air around the cheese. */
  private stench = el('div', 'stench')
  private count = el('div', 'count')
  private shelters = el('ul', 'shelters')
  private arrows: SVGElement[] = []
  private sheltersKey = ''
  private loader?: { box: HTMLElement; bar: HTMLElement; text: HTMLElement; timer: number }
  /** What the killer says over the invitation. */
  private bubble = el('p', 'bubble', welcome)
  /** The ones of the match and the ones of the lobby, that is made again each time. */
  private audioButtons: { sound: HTMLButtonElement; music: HTMLButtonElement }[] = []
  private lobbyList?: HTMLElement
  private lobbyStart?: HTMLButtonElement
  private cast?: { buttons: Map<string, HTMLButtonElement>; trait: HTMLElement }
  private bill?: { cards: Map<string, HTMLButtonElement>; note: HTMLElement }
  /** The place somebody who is not the host is reading about. */
  private peeked = ''
  private clockFace?: { hour: SVGElement; minute: SVGElement; status: HTMLElement }
  private captionTimer = 0
  private alertTimer = 0
  private matesKey = ''
  private map: HouseMap
  private meeting: MeetingBar
  stick = el('div', 'stick')
  knob = el('div', 'knob')
  panelKind: '' | 'read' | 'safe' | 'clock' | 'fuse-box' | 'chest' | 'notebook' | 'letter' | 'end' | 'paper' | 'bell' | 'countdown' | 'map' | 'group' | 'seating' | 'gramophone' | 'piano' | Toy = ''

  constructor(root: HTMLElement, private actions: UiActions, private audio: { readonly muted: boolean; readonly noMusic: boolean }) {
    this.book = new NotebookPanel({ ...this.caseActions, close: () => this.closePanel() })
    this.meeting = new MeetingBar((id) => {
      actions.tap()
      actions.accuse(id)
    })
    this.map = new HouseMap(() => {
      actions.tap()
      actions.map()
      this.map.corner.blur()
    })
    this.stick.append(this.knob)
    this.act.type = this.pointer.type = this.toss.type = this.linen.type = 'button'
    if (isTouch) for (const b of [this.toss, this.linen]) b.classList.add('round')
    this.veil.innerHTML = holes
    this.act.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      actions.press()
      hold(this.act, e)
    })
    // Aiming and holding take the same thumb: dragging it on the button turns the view.
    let thumb: { id: number; x: number; y: number } | undefined
    this.act.addEventListener('pointerdown', (e) => (thumb = e.pointerType === 'mouse' ? undefined : { id: e.pointerId, x: e.clientX, y: e.clientY }))
    this.act.addEventListener('pointermove', (e) => {
      if (thumb?.id !== e.pointerId) return
      actions.look(e.clientX - thumb.x, e.clientY - thumb.y)
      thumb.x = e.clientX
      thumb.y = e.clientY
    })
    for (const type of ['pointerup', 'pointercancel'] as const) this.act.addEventListener(type, () => {
      thumb = undefined
      actions.release()
    })
    this.pointer.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      actions.point()
    })
    this.toss.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      actions.drop()
    })
    this.linen.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      actions.sheet()
    })
    for (const b of [this.act, this.pointer, this.toss, this.linen]) b.addEventListener('contextmenu', (e) => e.preventDefault())

    const left = el('div', 'hud-left', el('div', 'top', this.clock, this.caseChip), this.chips, this.illness, this.crossing, this.ticket, this.errand, this.goal)
    const right = el('div', 'hud-right', el('div', 'switches', this.micButton, this.steady, ...this.audioPair('sound')), el('div', 'whereabouts', this.mates, this.map.corner))
    this.setMic('off')
    this.mimes.setAttribute('role', 'group')
    this.mimes.setAttribute('aria-label', 'Gestos')
    gestures.forEach(({ name }, i) => {
      const b = el('button', 'mime', gestureIcon(i), isTouch ? '' : el('kbd', '', String(i + 1)))
      b.type = 'button'
      b.title = name
      b.setAttribute('aria-label', name)
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        actions.mime(i)
      })
      b.addEventListener('contextmenu', (e) => e.preventDefault())
      this.mimes.append(b)
    })
    this.hud.append(this.mimes, this.cotton, this.lids, this.veil, this.stench, this.slats, left, right, el('div', 'panic', this.count, this.shelters), this.cross, this.swell, this.prompt, this.meter, this.toss, this.linen, this.caption, this.meeting.box)
    if (isTouch) this.hud.append(this.stick, this.act, this.pointer)
    this.caption.setAttribute('aria-live', 'polite')
    this.feed.setAttribute('aria-live', 'polite')

    const turn = el('div', 'turn', el('div', 'turn-card',
      el('h2', '', 'Vire o aparelho'),
      el('p', '', 'A casa cabe melhor na tela deitada.'),
      button('Jogar em pé mesmo', 'quiet', () => turn.remove())))
    // It is in the corner of any screen while the game does not take the whole device.
    const fill = button('', 'fill', () => {
      this.actions.fill()
      fill.blur()
    })
    fill.append(icon(corners))
    fill.append(isTouch ? el('span', '', 'Tela cheia') : el('kbd', '', 'F'))
    fill.title = 'Tela cheia'
    root.style.setProperty('--fill', isTouch ? '46px' : '76px')
    fill.setAttribute('aria-label', 'Tela cheia')
    for (const type of ['click', 'keydown'] as const) this.panel.addEventListener(type, this.guard, true)
    root.append(this.screen, this.hud, this.panel, this.gain, this.feed, this.alertBox, this.offline, fill, this.install)
    if (isTouch) root.append(turn)
  }

  /** How much of the left of the screen the panel of the lobby covers. */
  covered() {
    if (document.body.dataset.screen !== 'lobby' || innerWidth < innerHeight) return 0
    return (this.screen.firstElementChild as HTMLElement).offsetWidth * 0.86
  }

  /** The button of the music and the one of everything. The `blur` keeps the space bar, which is the action in the game, from pressing them. */
  private audioPair(look: string) {
    const music = button('', `${look} music-switch`, () => {
      this.actions.music()
      music.blur()
    })
    const sound = button('', `${look} sound-switch`, () => {
      this.actions.sound()
      this.paintSound()
      sound.blur()
    })
    this.audioButtons = [...this.audioButtons.slice(0, 1), { sound, music }]
    this.paintSound()
    return [music, sound]
  }

  paintSound() {
    const { muted, noMusic } = this.audio
    document.body.toggleAttribute('data-muted', muted)
    for (const { sound, music } of this.audioButtons) {
      sound.textContent = muted ? 'Ligar som' : 'Desligar som'
      const text = noMusic ? 'Ligar música' : 'Desligar música'
      music.replaceChildren(icon(note), el('span', '', text))
      music.setAttribute('aria-label', text)
      music.title = text
      if (noMusic) music.firstElementChild!.append(icon(slash).firstElementChild!)
    }
  }

  setMic(status: MicStatus) {
    for (const b of [this.micButton, this.lobbyMic]) {
      if (!b) continue
      b.textContent = micText[status]
      b.classList.toggle('live', status === 'on')
    }
  }

  /** The button that keeps the view straight. It only shows on a ship. */
  setSteady(on: boolean) {
    const text = on ? 'Deixar a tela balançar (O)' : 'Deixar a tela reta (O)'
    this.steady.replaceChildren(icon(waves))
    if (on) this.steady.firstElementChild!.append(icon(slash).firstElementChild!)
    this.steady.title = text
    this.steady.setAttribute('aria-label', text)
  }

  /** `turn` points the arrow to where the floor pushes, from where the person looks. */
  setSwell(wave?: { tilting: boolean; turn: number }) {
    this.swell.classList.toggle('on', !!wave)
    if (!wave) return
    this.swell.classList.toggle('now', wave.tilting)
    const text = wave.tilting ? 'Segure-se!' : 'Onda! Encoste em algo.'
    if (this.swellText.textContent !== text) this.swellText.textContent = text
    this.swellArrow.style.transform = `rotate(${wave.turn}rad)`
  }

  /** How to play without the browser bar on an iPhone. `code` is the room the person will have to type again. */
  showInstall(code: string) {
    const step = (...parts: (string | Node)[]) => {
      const li = el('li')
      li.append(...parts)
      return li
    }
    const steps = el('ol', 'install-steps',
      step('Toque em ', el('b', '', 'Compartilhar'), icon(share), '. No iPhone novo, ele fica nos três pontinhos.'),
      step('Escolha ', el('b', '', 'Adicionar à Tela de Início'), '. Pode estar dentro de Ver Mais.'),
      step('Abra o jogo pelo ícone novo', ...(code ? [' e entre com o código ', el('b', '', code)] : []), '.'))
    this.install.replaceChildren(el('div', 'install-card', el('h2', '', 'Tela cheia no iPhone'), el('p', '', 'O iPhone não deixa a página esconder a barra do navegador. Pelo ícone, ela some.'), steps, button('Entendi', 'primary', () => this.install.classList.remove('on'))))
    this.install.classList.add('on')
  }

  setFull(on: boolean) {
    document.body.toggleAttribute('data-windowed', !on)
  }

  private install = el('div', 'install')
  private lobbyMic?: HTMLButtonElement

  home(code: string) {
    document.body.dataset.screen = 'home'
    const saved = localStorage.getItem('desconfia:name') ?? ''
    const name = el('input')
    name.maxLength = 14
    name.value = saved
    name.setAttribute('autocomplete', 'nickname')
    name.placeholder = 'Como te chamam?'
    const field = el('label', 'field', el('span', '', 'Seu apelido'), name)
    const error = el('p', 'error')
    error.setAttribute('role', 'alert')
    const ready = () => {
      const value = name.value.trim()
      if (!value) {
        error.textContent = 'Escreva um apelido para o grupo saber quem é você.'
        name.focus()
        return ''
      }
      localStorage.setItem('desconfia:name', value)
      return value
    }
    const form = el('form', 'start', field)
    form.noValidate = true
    if (code) {
      const go = el('button', 'primary', `Entrar na sala ${code}`)
      form.append(go)
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        const n = ready()
        if (n) this.actions.join(n, code)
      })
    } else {
      const room = el('input', 'code')
      room.placeholder = 'Código ou link'
      room.setAttribute('aria-label', 'Código ou link da sala')
      // Whoever opened the game by its icon has the invitation in another app, and pastes it here.
      room.addEventListener('input', () => {
        room.value = roomIn(room.value) || room.value
      })
      room.autocapitalize = 'characters'
      room.autocomplete = 'off'
      room.spellcheck = false
      const create = el('button', 'primary', 'Criar sala')
      const enter = button('Entrar', 'quiet', () => {
        const n = ready()
        const c = roomIn(room.value)
        if (n && !c) error.textContent = 'O código da sala tem 5 letras. O link do convite também serve.'
        else if (n) this.actions.join(n, c)
      })
      form.append(create, el('div', 'or join', el('span', '', 'Já tem uma sala?'), room, enter))
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        if (document.activeElement === room && room.value) {
          enter.click()
          return
        }
        const n = ready()
        if (n) this.actions.create(n)
      })
    }
    form.append(error)
    this.homeError = error
    this.invitation(
      el('div', 'pitch', el('h1', 'title', '(Des)Confia'), el('p', 'lead', 'Alguém morre à ', el('span', '', 'meia-noite.'), ' Dá para evitar, se vocês pararem de rir.')),
      form,
      el('p', 'small terms', 'Ao entrar, você diz que tem 13 anos ou mais e aceita os ', page('terms', 'termos de uso'), ' e a ', page('privacy', 'política de privacidade'), '.'),
      el('div', 'foot', el('p', 'small', 'A conversa é pelo jogo mesmo: ele vai pedir o microfone. Use fone de ouvido.')))
  }

  /** The paper invitation in the middle of the hall, with the killer peeking over it. */
  private invitation(...content: HTMLElement[]) {
    const peeker = el('img', 'peeker')
    peeker.src = '/img/peek.webp'
    peeker.alt = ''
    peeker.draggable = false
    this.screen.replaceChildren(el('div', 'home', el('div', 'sheet', el('div', 'invitation', ...content), peeker, this.bubble)))
  }

  private homeError?: HTMLElement
  showHomeError(text: string) {
    if (this.homeError) this.homeError.textContent = text
    this.busy(false)
  }

  /** After the click, the screen holds the person until the house is ready. */
  busy(on: boolean) {
    this.screen.classList.toggle('busy', on)
    for (const b of this.screen.querySelectorAll<HTMLButtonElement>('.start button')) b.disabled = on
    const go = this.screen.querySelector<HTMLButtonElement>('.start .primary')
    if (!go) return
    go.dataset.label ??= go.textContent!
    go.textContent = on ? (this.loader ? 'Só falta carregar…' : 'Entrando…') : go.dataset.label
  }

  /** `part` goes from 0 to 1. */
  loading(part: number) {
    if (!this.loader) {
      const [bar, text] = [el('i'), el('p', 'loading-text')]
      const track = el('div', 'loading-bar', bar)
      const box = el('div', 'loading', track, text)
      track.setAttribute('role', 'progressbar')
      track.setAttribute('aria-label', 'Carregando a casa')
      let turn = Math.floor(Math.random() * excuses.length)
      const next = () => (this.bubble.textContent = excuses[turn++ % excuses.length])
      next()
      this.loader = { box, bar, text, timer: window.setInterval(next, 4000) }
      this.screen.querySelector('.foot')!.append(box)
    }
    const percent = Math.floor(part * 100)
    this.loader.bar.style.transform = `scaleX(${part})`
    this.loader.bar.parentElement!.setAttribute('aria-valuenow', String(percent))
    this.loader.text.textContent = `Arrumando a casa: ${percent}%`
  }

  /** Waits for the person to ask to try again. */
  loadingFailed() {
    return new Promise<void>((resolve) => {
      this.loading(0)
      this.loader!.text.replaceChildren('A conexão caiu no meio da arrumação. ', button('Tentar de novo', 'quiet', () => resolve()))
    })
  }

  loaded() {
    clearInterval(this.loader?.timer)
    this.loader?.box.remove()
    this.bubble.textContent = welcome
    this.loader = undefined
    if (this.screen.classList.contains('busy')) this.busy(true)
  }

  lobby(code: string, max: number) {
    this.caption.textContent = '' // of the match that ended
    document.body.dataset.screen = 'lobby'
    this.closePanel(false)
    const link = `${location.origin}/s/${code}`
    const shown = el('output', 'link', link.replace(/^https?:\/\//, ''))
    const copy = button('Convidar', 'quiet', async () => {
      try {
        if (isTouch && canShare()) {
          await send({ title: '(Des)Confia', text: 'Vem jogar comigo. Alguém morre à meia-noite:', url: link })
          return
        }
        await navigator.clipboard.writeText(link)
        copy.textContent = 'Link copiado'
        setTimeout(() => (copy.textContent = 'Convidar'), 2000)
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
        // Without https the browser does not let it copy: it selects the link, to copy by hand.
        shown.classList.add('by-hand')
        getSelection()?.selectAllChildren(shown)
        copy.textContent = 'Copie o link ao lado'
      }
    })
    this.lobbyList = el('ul', 'people')
    const trait = el('p', 'trait')
    trait.setAttribute('aria-live', 'polite')
    const buttons = new Map(characters.map((c) => {
      const face = el('img')
      face.src = image(`face-${c.id}`).src
      face.alt = c.label
      face.draggable = false
      const b = button('', 'face', () => {
        this.actions.tap()
        this.actions.character(c.id)
      })
      b.append(face)
      b.style.setProperty('--tint', c.tint)
      return [c.id, b]
    }))
    this.cast = { buttons, trait }
    const cast = el('div', 'cast', ...buttons.values())
    cast.setAttribute('role', 'group')
    cast.setAttribute('aria-label', 'Escolha o seu personagem')
    const cards = new Map(Object.entries(venues).map(([id, { name }]) => {
      const img = el('img')
      img.src = image(`cover-${id}`).src
      img.alt = ''
      img.draggable = false
      const b = button('', 'venue', () => this.touchVenue(id))
      b.append(img, el('b', '', name), el('span', 'stories'))
      return [id, b]
    }))
    const note = el('p', 'trait')
    note.setAttribute('aria-live', 'polite')
    this.bill = { cards, note }
    this.peeked = ''
    const bill = el('div', 'venues', ...cards.values())
    bill.setAttribute('role', 'group')
    bill.setAttribute('aria-label', 'Onde jogar')
    // Open for whoever has never played on this device, if it does not cover the board.
    const how = el('div', `how ${innerHeight < 560 || Object.keys(plays()).length ? '' : 'on'}`, controls())
    const learn = button('Como se joga', 'quiet', () => learn.setAttribute('aria-expanded', String(how.classList.toggle('on'))))
    learn.setAttribute('aria-expanded', String(how.classList.contains('on')))
    how.append(learn)
    this.lobbyStart = button('', 'primary', () => this.actions.start())
    this.lobbyMic = button(this.micButton.textContent!, `quiet ${this.micButton.classList.contains('live') ? 'live' : ''}`, () => this.actions.mic())
    this.impostor = button('', 'quiet trust', () => {
      this.actions.tap()
      this.actions.impostor(this.impostor!.getAttribute('aria-pressed') !== 'true')
    })
    this.impostor.append(icon('M3 13l4-4 4 4L19 4l3 4-11 12z'), el('span'))
    this.impostor.hidden = true
    this.screen.replaceChildren(el('div', 'lobby',
      el('div', 'invite', el('h2', '', `Sala ${code}`), this.impostor, shown, copy),
      el('div', 'pick', bill, note),
      el('div', 'pick', cast, trait),
      this.lobbyList,
      el('div', 'go', this.lobbyStart, this.lobbyMic, ...this.audioPair('quiet')),
      el('p', 'small', `Cabem até ${max} pessoas. Quanto mais gente, mais desconfiança.`)), how)
  }

  updateLobby(players: PlayerState[], you: number, host: number | undefined, bill: Venues) {
    if (!this.lobbyList || !this.lobbyStart) return
    // Only the host picks and starts. The others argue, and read whom they are waiting for.
    const boss = players.find((p) => p.id === host)
    const mine = boss?.id === you
    const enough = players.filter((p) => p.on).length >= 2
    this.lobbyStart.disabled = !mine || !enough || !bill.pick
    this.lobbyStart.textContent = !mine ? `Esperando ${boss?.name ?? 'alguém'}` : !bill.pick ? 'Escolha o lugar' : enough ? 'Começar partida' : 'Falta mais uma pessoa'
    this.paintImpostor(bill.impostor, mine)
    const key = host + players.map((p) => `${p.id}${p.on}${p.name}${p.character}${p.chose}${p.crown}${p.reading}`).join() + JSON.stringify(bill) + this.peeked
    if (this.lobbyList.dataset.key !== key) {
      this.paintCast(players, you)
      this.paintBill(bill, mine ? '' : (boss?.name ?? 'Alguém'))
      this.lobbyList.dataset.key = key
      this.lobbyList.replaceChildren(...players.map((p) => {
        const li = el('li', p.on ? '' : 'away', p.name, p.crown && crownIcon(), p.id === you && el('small', '', 'você'), p.id === host && el('small', '', 'escolhe e começa'), !p.on ? el('small', '', 'caiu') : p.reading && el('small', '', 'lendo o ranking'))
        if (p.id !== you) {
          const more = button('', 'more', () => {
            this.actions.tap()
            this.actions.group()
          })
          more.append(icon(dots))
          more.title = `Bloquear ou denunciar ${p.name}`
          more.setAttribute('aria-label', more.title)
          li.append(more)
        }
        li.style.setProperty('--tint', characterOf(p.character).tint)
        return li
      }))
    }
  }

  /** Everybody sees if there may be an impostor, and only the host changes it. */
  private paintImpostor(on: boolean | undefined, mine: boolean) {
    const b = this.impostor!
    b.hidden = on === undefined
    b.disabled = !mine
    b.setAttribute('aria-pressed', String(!!on))
    b.title = mine ? 'A partir de 3 pessoas, uma delas pode ser o impostor' : 'Quem criou a sala liga ou desliga'
    b.lastElementChild!.textContent = on ? 'Com impostor' : 'Sem impostor'
  }

  /** On the card or on the photo. For the host it is the choice; for the others, a look. */
  touchVenue(id: string) {
    this.actions.tap()
    this.peeked = id
    this.actions.choose(id)
  }

  /** `boss` is empty for the host. */
  private paintBill({ pick, list }: Venues, boss: string) {
    const { cards, note } = this.bill!
    // A new choice is news for everybody, also for who was reading about another place.
    if (!boss || (pick && cards.get(pick)?.getAttribute('aria-pressed') !== 'true')) this.peeked = ''
    for (const [id, b] of cards) {
      const it = list.find((v) => v.id === id)
      b.hidden = !it
      if (!it) continue
      const played = it.played ? `${it.played} de ${it.total} histórias já jogadas` : `${it.total} histórias novas`
      b.setAttribute('aria-pressed', String(id === pick))
      b.setAttribute('aria-label', `${venues[id].name}, ${played}`)
      b.title = played
      b.classList.toggle('peeked', id === this.peeked)
      b.lastElementChild!.replaceChildren(...Array.from({ length: it.total }, (_, i) => el('i', i < it.played ? 'used' : '')))
    }
    const shown = list.find((v) => v.id === (this.peeked || pick))
    if (!shown || !venues[shown.id]) {
      note.replaceChildren(boss ? `${boss} escolhe onde jogar. Dê o seu palpite!` : 'Escolha onde jogar. O resto do grupo só dá palpite.')
      return
    }
    const { name, pitch } = venues[shown.id]
    const left = shown.total - shown.played
    const news = !left ? 'Já jogaram tudo, mas o culpado muda.' : !shown.played ? '' : left === 1 ? 'Falta 1 história nova.' : `Faltam ${left} histórias novas.`
    note.replaceChildren(el('strong', '', `${name}. `), `${pitch} ${news}`, boss && shown.id !== pick ? ` Quem escolhe é ${boss}.` : '')
  }

  private paintCast(players: PlayerState[], you: number) {
    for (const [id, b] of this.cast!.buttons) {
      const owner = players.find((p) => p.character === id)
      b.disabled = !!owner && owner.id !== you && owner.chose // whoever got it in the draw gives it up
      b.setAttribute('aria-pressed', String(owner?.id === you))
      b.title = b.disabled ? `${characterOf(id).label}: já é de ${owner!.name}` : characterOf(id).label
    }
    const mine = characterOf(players.find((p) => p.id === you)?.character)
    this.cast!.trait.replaceChildren(el('strong', '', `${mine.label}. `), mine.trait)
  }

  game() {
    document.body.dataset.screen = 'game'
    this.screen.replaceChildren()
    this.lobbyList = undefined
    this.closePanel(false)
  }

  updateHud(s: { left: number; paused: boolean; urgent: string; players: Mate[]; you: number; hunter?: Hunter; isOpen: (door: string) => boolean; closet: boolean; hidden: boolean }) {
    // Under the sheet, a person is gone for everybody else.
    const gone = (p: Mate) => !!p.sheet && p.id !== s.you
    // Each minute on the clock is a real minute, and the last one shows the seconds.
    const left = Math.max(0, Math.ceil(s.left))
    const two = (n: number) => String(n).padStart(2, '0')
    const time = left > 60 ? `23:${two(60 - Math.ceil(left / 60))}` : left ? `23:59:${two(60 - left)}` : '00:00'
    if (this.clock.textContent !== time) this.clock.textContent = time
    this.clock.classList.toggle('late', left <= 60)
    const urgent = s.paused ? 'Relógio parado: falta gente na sala.' : s.urgent
    if (urgent !== this.urgent) {
      this.urgent = urgent
      this.paintGoal()
    }
    this.slats.classList.toggle('on', s.closet)
    this.hud.classList.toggle('hiding', s.hidden)
    this.map.update(s.players.filter((p) => !gone(p)), s.you, s.hunter, s.isOpen, this.panelKind === 'map')
    const key = s.players.map((p) => `${p.id}${p.on}${p.talking}${p.place}${!!p.closet}${p.soup}${p.bell}${p.name}${p.score}${p.crown}${p.sheet}${p.ill}${p.gown}`).join()
    if (key !== this.matesKey) {
      this.matesKey = key
      this.micButton.classList.toggle('talking', !!s.players.find((p) => p.id === s.you)?.talking)
      const [self, others] = [s.players.filter((p) => p.id === s.you), s.players.filter((p) => p.id !== s.you)]
      this.mates.replaceChildren(...[...self, ...others].map((p) => {
        const note = !p.on && p.sheet ? 'caiu' : gone(p) ? 'sumiu' : [!p.on && 'caiu', p.closet && 'no armário', p.sheet && 'de lençol', p.gown && 'de avental', p.place, soupText[p.soup], p.ill && illnesses[p.ill]?.short, p.bell && 'com o sino'].filter(Boolean).join(', ')
        const li = el('li', `${p.talking ? 'talking' : ''} ${p.closet ? 'jailed' : ''}`, icon(speaker), p.id === s.you ? 'Você' : p.name, p.crown && crownIcon(), note && el('small', '', note), p.score !== undefined && el('b', p.score < 0 ? 'minus' : '', `${p.score}`.replace('-', '−')))
        li.style.setProperty('--tint', characterOf(p.character).tint)
        return li
      }))
    }
  }

  private get caseActions() {
    const { vote, letter, tap } = this.actions
    return { vote, letter, tap }
  }

  /** A new match: the notebook loses the crossed out lines of the last one. */
  newCase() {
    this.book.reset()
    this.seating = []
  }

  /** What is known about the crime. It changes the button of the notebook, the goal and the panel that is open. */
  updateCase(view: CaseView) {
    this.case = view
    const { clues, voting } = view.book
    const loose = clues.some((c) => c.out && !c.owner)
    this.caseChip.className = `chip crime ${voting ? 'call' : loose ? 'loose' : ''}`
    this.caseChip.setAttribute('aria-label', voting ? 'Responder no caderno' : 'Abrir o caderno de pistas')
    this.caseChip.replaceChildren(voting ? 'Responder' : 'Caderno', el('small', '', `${clues.filter((c) => c.owner).length}/${clues.length}`), isTouch ? '' : el('kbd', '', 'C'))
    if (this.panelKind === 'notebook') this.book.update(view)
    this.paintGoal()
  }

  notebook() {
    if (this.case) this.openPanel('notebook', this.book.open(this.case))
  }

  letter() {
    if (this.case) this.openPanel('letter', letterCard(this.case, { ...this.caseActions, close: () => this.closePanel() }))
  }

  setHouse(house: House, places: Place[]) {
    this.map.setHouse(house, places)
  }

  atlas() {
    this.openPanel('map', this.map.card(button('Bloquear ou denunciar', 'quiet', () => this.actions.group()), this.closeButton('Fechar')))
  }

  /** Who is in the room, to block or to report. */
  group(players: PlayerState[], you: number) {
    const { block, report, tap } = this.actions
    this.groupPanel = new GroupCard({ block, report, tap }, this.closeButton('Fechar'))
    this.groupPanel.update(players, you)
    this.openPanel('group', this.groupPanel.card)
  }

  updateGroup(players: PlayerState[], you: number) {
    this.groupPanel?.update(players, you)
  }

  reported(id: number) {
    this.groupPanel?.reported(id)
  }

  /** How many puzzles there are, which ones are done and what is missing in each one. */
  updatePuzzles(list: Puzzle[], now: PuzzleState[]) {
    this.puzzles = list.map((info) => ({ info, now: now.find((n) => n.id === info.id)! })).filter((p) => p.now)
    const current = this.puzzles.find((p) => p.info.id === this.picked)
    if (!current || current.now.done || !current.now.open) this.picked = this.puzzles.find((p) => p.now.open && !p.now.done)?.info.id ?? ''
    const missing = this.puzzles.filter((p) => !p.now.done).length
    this.chips.replaceChildren(
      el('p', 'missing', !missing ? 'Falta a resposta' : missing === 1 ? 'Falta 1 enigma' : `Faltam ${missing} de ${this.puzzles.length} enigmas`),
      ...this.puzzles.map(({ info, now }, i) => {
        const mark = now.done ? icon(tick) : !now.open ? icon(padlock) : now.total ? el('small', '', `${now.found}/${now.total}`) : null
        const b = button('', `chip ${now.done ? 'done' : now.open ? 'open' : 'shut'}`, () => {
          this.pickPuzzle(i)
          b.blur()
        })
        b.append(info.label, ...(mark ? [mark] : []))
        b.setAttribute('aria-label', `${info.label}: ${now.done ? 'resolvido' : now.open ? 'aberto' : 'trancado'}`)
        return b
      }),
    )
    this.paintGoal()
  }

  pickPuzzle(index: number) {
    if (this.hud.classList.contains('gathered')) return this.meeting.pick(index)
    const p = this.puzzles[index]
    if (!p) return
    this.picked = p.info.id
    this.paintGoal()
  }

  private paintGoal() {
    this.puzzles.forEach((p, i) => this.chips.querySelectorAll('.chip')[i]?.classList.toggle('picked', p.info.id === this.picked))
    const p = this.puzzles.find((p) => p.info.id === this.picked)
    this.goal.classList.toggle('urgent', !!this.urgent)
    const book = this.case?.book
    const loose = this.puzzles.filter(({ info }) => this.case?.clues.some((c) => c.puzzle === info.id && book!.clues.some((s) => s.id === c.id && s.out && !s.owner)))
    const left = loose.length ? el('strong', '', ` Pista sem dono: ${loose.map((p) => p.info.label).join(', ')}.`) : ''
    if (book?.voting && !this.urgent && (!p || p.now.done)) {
      this.goal.replaceChildren(book.letter ? '' : `A carta ${this.case!.letter.from} confirma uma pista. `, 'Respondam no caderno quem, onde e como.', left)
      return
    }
    if (this.urgent || !p) {
      this.goal.textContent = this.urgent
      return
    }
    const { info, now } = p
    if (now.done) this.goal.textContent = `${info.label}: resolvido!`
    else if (!now.open) this.goal.textContent = `${info.label}: trancado. Resolvam os outros primeiro.`
    else this.goal.replaceChildren(info.goal, now.total ? el('strong', '', ` ${now.found} de ${now.total} ${info.clues}.`) : '', left)
  }

  /** Seconds until the killer comes in; 0 hides the counter. */
  countdown(seconds: number) {
    const text = seconds ? String(seconds) : ''
    if (this.count.dataset.text === text) return
    this.count.dataset.text = text
    this.count.classList.toggle('last', seconds <= 3)
    this.count.replaceChildren(...(text ? [el('span', '', 'Ele chega em'), el('b', '', text)] : []))
    document.body.toggleAttribute('data-counting', !!text)
  }

  /** Where there is still room to hide, with an arrow for each place. An empty list hides everything. */
  updateShelters(list: Shelter[]) {
    const key = list.map((s) => `${s.id}${s.way}${s.taken}`).join()
    if (key !== this.sheltersKey) {
      this.sheltersKey = key
      this.arrows = list.map(() => icon(arrow))
      this.shelters.replaceChildren(...list.map((s, i) => {
        const li = el('li', s.taken ? 'taken' : '')
        li.append(this.arrows[i], el('b', '', s.room), el('small', '', s.taken ? `${s.taken} chegou antes` : `${s.spot}, ${s.way}`))
        return li
      }))
      this.hud.classList.toggle('hunted', !!list.length)
    }
    list.forEach((s, i) => (this.arrows[i].style.transform = `rotate(${s.turn}rad)`))
  }

  /** The errand of the impostor takes the place of the goal. Nobody else ever sees it. */
  setErrand(e?: { task: string; where: string; turn: number }) {
    const key = e ? `${e.task}${e.where}` : ''
    if (this.errand.dataset.key !== key) {
      this.errand.dataset.key = key
      this.errand.classList.toggle('on', !!e)
      if (e) this.errand.replaceChildren(el('small', '', 'Sua tarefa. Só você vê.'), el('ul', 'shelters', el('li', '', this.errandArrow as unknown as HTMLElement, el('b', '', e.task), el('small', '', e.where))))
    }
    if (e) this.errandArrow.style.transform = `rotate(${e.turn}rad)`
  }

  /** What the person may drop, already with the article: "a casca". Empty hides the button. */
  setHeld(what: string) {
    if (this.toss.dataset.what === what) return
    this.toss.dataset.what = what
    this.toss.classList.toggle('on', !!what)
    this.toss.replaceChildren(...(isTouch ? ['Largar', el('br'), what.length > 10 ? 'isto' : what] : [el('kbd', '', 'B'), `Largar ${what}`]))
  }

  /** The sheet in the closet of this person, for `left` more blackouts. It only goes on in the dark. */
  setLinen(left: number, dark: boolean) {
    const key = `${left}${dark}`
    if (this.linen.dataset.key === key) return
    this.linen.dataset.key = key
    this.linen.classList.toggle('on', left > 0)
    this.linen.classList.toggle('ready', dark)
    const wait = left > 1 ? `vale por ${left} apagões` : 'só no próximo apagão'
    this.linen.setAttribute('aria-label', dark ? 'Vestir o lençol' : `Lençol: ${wait}`)
    this.linen.replaceChildren(...(isTouch ? [dark ? 'Vestir' : 'Lençol', el('br'), el('small', '', dark ? 'o lençol' : left > 1 ? `${left} apagões` : 'só mais 1')] : [el('kbd', '', 'L'), dark ? 'Vestir o lençol' : 'Lençol', !dark && el('small', '', wait)].filter(Boolean) as (string | Node)[]))
  }

  /** `sway` is how much the cloth moves with the steps, from -1 to 1. */
  setVeil(on: boolean, sway = 0) {
    this.veil.classList.toggle('on', on)
    if (on) this.veil.style.transform = `translate(${(sway * 0.9).toFixed(2)}%, ${(Math.abs(sway) * 0.8).toFixed(2)}%)`
  }

  /** The gestures, for who is in front of the patient. */
  setMimes(on: boolean) {
    this.mimes.classList.toggle('on', on)
  }

  /** What is in the ears shows at the sides of the eyes. */
  setCotton(on: boolean) {
    this.cotton.classList.toggle('on', on)
  }

  /** The ticket of the queue: only whoever holds it sees the number. */
  setTicket(t?: { n: number; stage: number; last: number; wait: number }) {
    const now = !t ? '' : t.stage === 2 ? (t.last ? `Chamada agora: ${t.last}` : 'O guichê abriu. Psiu!') : t.wait ? `Abre em ${t.wait} s` : ''
    const key = t ? `${t.n}:${now}` : ''
    if (this.ticket.dataset.key === key) return
    this.ticket.dataset.key = key
    this.ticket.classList.toggle('on', !!t)
    if (t) this.ticket.replaceChildren(el('small', '', 'Sua senha é segredo'), el('b', '', String(t.n)), el('span', '', now))
  }

  /** Who is on each side of the airlock, and how long is left. It only shows while the crossing is on. */
  setCrossing(c?: Crossing) {
    const key = c ? JSON.stringify(c) : ''
    if (this.crossing.dataset.key === key) return
    this.crossing.dataset.key = key
    this.crossing.classList.toggle('on', !!c)
    if (!c) return
    const side = (east: boolean) => {
      const list = el('ul')
      list.setAttribute('aria-label', east ? 'Do outro lado' : 'Deste lado')
      for (const p of c.list.filter((p) => p.east === east)) {
        const { name, tint, shape } = bracelets[p.pair]
        const li = el('li', p.own ? 'own' : '', el('span', '', p.name))
        const mark = el('i', '', shape)
        mark.style.setProperty('--tint', `#${tint.toString(16).padStart(6, '0')}`)
        if (name) mark.setAttribute('aria-label', `pulseira ${name}`)
        li.prepend(mark)
        list.append(li)
      }
      return list
    }
    const middle = el('div', c.left < 15 ? 'late' : '', el('b', '', `${Math.floor(c.left / 60)}:${String(c.left % 60).padStart(2, '0')}`), el('small', '', `cabem ${c.room}`), el('span', 'door', c.busy ? 'trocando' : c.east ? 'porta direita' : 'porta esquerda'))
    this.crossing.replaceChildren(side(false), middle, side(true))
  }

  /** `lids` is how much the eyes are shut, from 0 to 1. `burst` is what a wrong blend left, which nobody can pass on. */
  setIll(kind = '', lids = 0, burst = false) {
    this.lids.style.setProperty('--shut', lids.toFixed(3))
    this.lids.classList.toggle('on', lids > 0.01)
    const asleep = lids > 0.6
    const key = kind && `${kind}${asleep}${burst}`
    if (key === this.illnessKey) return
    this.illnessKey = key
    const look = illnesses[kind]
    this.illness.classList.toggle('on', !!look)
    this.illness.classList.toggle('now', asleep)
    if (!look) return
    this.illness.style.setProperty('--tint', `#${look.tint.toString(16).padStart(6, '0')}`)
    this.illness.replaceChildren(el('i'), el('b', '', look.name), el('small', '', asleep ? 'Balance a cabeça!' : burst ? 'Passa sozinha, já, já' : 'Encoste em alguém para passar'))
  }

  /** Points in the middle of the screen, for who made them. */
  score(points: number) {
    const n = el('b', points < 0 ? 'minus' : '', `${points < 0 ? '−' : '+'}${Math.abs(points)}`)
    n.addEventListener('animationend', () => n.remove())
    this.gain.append(n)
  }

  /** A bar that must not fill up: the noise of whoever is hidden or the sway of the tray. undefined hides it. */
  setMeter(name: string, level?: number) {
    this.meter.classList.toggle('on', level !== undefined)
    this.meter.classList.remove('amount')
    if (level === undefined) return
    if (this.meterName.textContent !== name) this.meterName.textContent = name
    this.meter.classList.toggle('loud', level >= 1)
    this.meter.style.setProperty('--level', String(Math.min(1, level * 0.7)))
  }

  /** A bar that only tells how much, from 0 to 1: the strength of a throw, the water in the hold. */
  setGauge(name: string, level: number) {
    this.setMeter(name, 0)
    this.meter.classList.add('amount')
    this.meter.style.setProperty('--level', String(level))
  }

  /** How much the air around this person smells, from 0 to 1. */
  setStench(level: number) {
    const value = String(level)
    if (this.stench.dataset.level === value) return
    this.stench.dataset.level = value
    this.stench.style.opacity = value
  }

  /** `refused` is the reason why the action is not for this person, and what the button would be. */
  setAction(text: string, refused = '') {
    const shown = refused ? `!${text}` : text
    if (this.prompt.dataset.text !== shown) {
      this.prompt.dataset.text = shown
      this.prompt.replaceChildren(...(text ? [isTouch || refused ? '' : el('kbd', '', 'E'), text] : []))
    }
    const label = refused || text.split(' ').slice(0, 1).join('') || 'Ação'
    if (this.act.textContent !== label) this.act.textContent = label
    this.act.classList.toggle('ready', !!text && !refused)
    this.act.classList.toggle('refused', !!refused)
    this.cross.classList.toggle('ready', !!text && !refused)
  }

  say(text: string, time = 3200) {
    this.caption.textContent = text
    clearTimeout(this.captionTimer)
    this.captionTimer = window.setTimeout(() => (this.caption.textContent = ''), time)
  }

  toast(text: string) {
    const t = el('p', '', text)
    this.feed.append(t)
    while (this.feed.children.length > 3) this.feed.firstChild!.remove()
    setTimeout(() => t.remove(), 4600)
  }

  alert(text: string) {
    this.alertBox.textContent = text
    this.alertBox.classList.toggle('long', text.length > 120)
    this.alertBox.classList.add('on')
    clearTimeout(this.alertTimer)
    this.alertTimer = window.setTimeout(() => this.alertBox.classList.remove('on'), 3200)
  }

  dazzle() {
    const glare = el('div', 'glare')
    document.body.append(glare)
    glare.animate([{ opacity: 1 }, { opacity: 0.9, offset: 0.35 }, { opacity: 0 }], { duration: 2200 }).onfinish = () => glare.remove()
  }

  setOnline(on: boolean) {
    this.offline.classList.toggle('on', !on)
  }

  message(heading: string, text: string) {
    document.body.dataset.screen = 'home'
    this.closePanel(false)
    this.invitation(el('div', 'pitch', el('h2', '', heading), el('p', 'lead', text)), el('div', 'start', button('Voltar ao início', 'primary', () => (location.href = '/'))))
    this.bubble.textContent = 'Já vão? Eu nem comecei.'
  }

  private openPanel(kind: Ui['panelKind'], card: HTMLElement, mirror?: (code: string) => void) {
    this.panelKind = kind
    this.mirror = mirror
    this.panel.replaceChildren(card, this.strip)
    this.watch('')
    this.panel.classList.add('on')
    card.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
  }

  /** Who is handling the open panel and who is watching. `by` is empty when it is this person. */
  watch(by: string, who: string[] = [], idle = false) {
    this.watching = !!by
    this.panel.classList.toggle('watching', this.watching)
    this.strip.hidden = !by && !who.length
    const text = by
      ? `${by} está mexendo. ${answers.has(this.panelKind) ? 'Ajude a descrever: quem espia não executa.' : 'Você assiste e dá palpite.'}`
      : `${new Intl.ListFormat('pt-BR').format(who)} ${who.length > 1 ? 'estão' : 'está'} assistindo.`
    this.strip.replaceChildren(icon(eye), el('span', '', text), idle ? button('Pegar a vez', 'free', () => this.actions.toy({ t: 'take' })) : '')
  }

  /** What the person who is handling it has chosen so far. */
  copy(code: string) {
    if (this.watching) this.mirror?.(code)
  }

  /** Shows the audience what is already chosen. */
  private draft = (code: string) => {
    if (!this.watching) this.actions.toy({ t: 'draft', code })
  }

  /** Whoever watches may only close the panel and use what is free for everybody. */
  private guard = (e: Event) => {
    if (!this.watching) return
    // The focus is on the button to leave, and a number typed there would get to the panel.
    const typing = e instanceof KeyboardEvent && /^(\d|Backspace)$/.test(e.key)
    if (!typing && ((e.target as Element).closest('.quiet, .free') || (e instanceof KeyboardEvent && !/^(Enter| )$/.test(e.key)))) return
    e.stopPropagation()
    e.preventDefault()
  }

  closePanel(tell = true) {
    if (!this.panelKind) return
    const kind = this.panelKind
    this.panelKind = ''
    this.discPanel?.stop()
    this.toyPanel?.stop?.()
    this.groupPanel?.stop()
    this.clockFace = this.wiresCard = this.chestSlots = this.seatsPanel = this.discPanel = this.pianoPanel = this.toyPanel = this.groupPanel = undefined
    this.mirror = undefined
    this.watching = false
    this.panel.classList.remove('on', 'watching')
    this.panel.replaceChildren()
    if (tell) this.actions.closed(kind)
  }

  /** The panel of a puzzle of toys.ts, with the name and the explanation that the plot gives to it. */
  toy(kind: Toy, size: number, names: string[], words: PanelText, objects: Thing[]) {
    this.toyPanel = toyCards[kind]({
      words, objects,
      side: (kinds, ...rest) => this.crib(words.title, words.text, kinds, ...rest, this.closeButton(words.leave)),
      tap: this.actions.tap,
      send: this.actions.toy,
      draft: this.draft,
    }, size, names)
    this.openPanel(kind, this.toyPanel.card, this.toyPanel.mirror)
  }

  showToy(m: Show) {
    this.toyPanel?.show?.(m)
  }

  tickToy(dt: number, things: ThingState[], players: PlayerState[]) {
    this.toyPanel?.tick?.(dt, things, players)
  }

  joltToy(kind: string, dx?: number, dy?: number) {
    this.toyPanel?.jolt?.(kind, dx, dy)
  }

  /** Wrong: shakes the panel that is open. */
  shakeToy() {
    this.toyPanel?.card.animate([{ transform: 'none' }, { transform: 'translateX(-14px) rotate(-1.5deg)' }, { transform: 'translateX(12px) rotate(1deg)' }, { transform: 'none' }], { duration: 240, iterations: 2 })
  }

  private closeButton(text: string) {
    const b = button(text, 'quiet', () => this.closePanel())
    b.dataset.focus = ''
    return b
  }

  /** One side of the panel: what to do in it, and what the person has already read that may help. */
  private crib(heading: string, hint: string, kinds: Kind[], ...rest: HTMLElement[]) {
    const memos = (this.case?.book.memos ?? []).filter((m) => kinds.includes(m.kind))
    return el('div', 'crib', el('h2', '', heading), el('p', '', hint), memos.length ? memoList(memos) : '', ...rest)
  }

  /** The secret role of this person. */
  role(saboteur: boolean) {
    this.openPanel('paper', roleCard(saboteur, this.closeButton('Entendi')))
  }

  bell() {
    this.openPanel('bell', bellCard(() => {
      this.closePanel()
      this.actions.gather()
    }, this.closeButton('Deixar quieto')))
  }

  /** The meeting that is going on, or null outside of it. */
  updateMeeting(m: MeetingState | null, players: PlayerState[], you: number) {
    this.hud.classList.toggle('gathered', !!m)
    this.meeting.update(m, players, you)
  }

  tally(t: Tally, papers: Paper[], name: (id: number) => string, you: number) {
    const card = tallyCard(t, papers, name, you, this.closeButton('Continuar'))
    this.openPanel('countdown', card)
    setTimeout(() => card.isConnected && this.closePanel(), t.caught ? 20000 : 12000) // the killer does not wait for anybody to read
  }

  read(heading: string, text: string, lie = '') {
    this.openPanel('read', el('div', 'card paper', el('h2', '', heading), ...text.split('\n\n').map((p) => el('p', '', p)), lie && lieNote(lie), el('div', 'noted', this.closeButton('Fechar'), el('small', '', 'Anotado no seu caderno.'))))
  }

  /** A piece of the map in the hand: what is on each edge, to tell the others. */
  torn(heading: string, left: number, right: number) {
    this.openPanel('read', el('div', 'card paper torn-card', el('h2', '', heading), tornPiece(left, right) as unknown as HTMLElement, tornNames(left, right), el('div', 'noted', this.closeButton('Guardar na mão'), el('small', '', 'Anotado no seu caderno. Só você viu este pedaço.'))))
  }

  safe() {
    let typed = ''
    const slots = el('div', 'slots')
    slots.setAttribute('aria-live', 'polite')
    const paint = () => slots.replaceChildren(...[0, 1, 2, 3].map((i) => el('span', '', typed[i] ?? '')))
    const type = (d: string) => {
      this.actions.tap()
      typed = d === '<' ? typed.slice(0, -1) : (typed + d).slice(0, 4)
      paint()
      this.draft(typed)
      if (typed.length === 4) {
        const code = typed
        setTimeout(() => {
          this.actions.code(code)
          typed = ''
          paint()
          this.draft(typed)
        }, 220)
      }
    }
    paint()
    const keys = el('div', 'keys', ...'1234567890'.split('').map((d) => button(d, '', () => type(d))))
    const erase = button('Apagar', 'wide', () => type('<'))
    keys.append(erase)
    const card = el('div', 'card safe', this.crib('Cofre da biblioteca', 'Quatro números, na ordem do poema do quadro.', ['picture', 'book'], this.closeButton('Sair do cofre')), el('div', 'pad', slots, keys))
    card.addEventListener('keydown', (e) => {
      if (/^\d$/.test(e.key)) type(e.key)
      if (e.key === 'Backspace') type('<')
    })
    this.openPanel('safe', card, (code) => {
      typed = code.slice(0, 4)
      paint()
    })
  }

  /** One of the two fuse boxes. What it shows comes in updateWires. */
  wires() {
    const [dots, status, ask] = [el('div', 'dots'), el('p', 'status'), el('div', 'ask')]
    status.setAttribute('aria-live', 'polite')
    const keys = el('div', 'wire-keys', ...wireKeys.map((k, i) => {
      const b = button('', 'wire', () => {
        this.actions.tap()
        this.actions.pull(i)
      })
      b.append(icon(k.path))
      b.style.setProperty('--tint', k.tint)
      b.setAttribute('aria-label', k.name)
      b.title = k.name
      return b
    }))
    this.wiresCard = { dots, status, ask, keys }
    this.openPanel('fuse-box', el('div', 'card wires', el('div', 'wires-text', el('h2', '', 'Quadro de luz'), dots, status, this.closeButton('Largar o quadro')), el('div', 'wires-side', ask, keys)))
    if (this.lastWires) this.updateWires(this.lastWires)
  }

  updateWires(w: Wires) {
    this.lastWires = w
    if (!this.wiresCard) return
    const { dots, status, ask, keys } = this.wiresCard
    dots.replaceChildren(...Array.from({ length: w.total }, (_, i) => el('i', i < w.step ? 'on' : '')))
    dots.setAttribute('aria-label', `${w.step} de ${w.total} chaves certas`)
    status.textContent = w.alone
      ? 'Este quadro não faz nada sozinho. Falta alguém no outro, do outro lado do porão.'
      : w.yours
        ? 'É a sua vez! O outro quadro está mostrando qual chave você puxa. Pergunte.'
        : 'Vez do outro quadro. Diga qual chave a pessoa tem que puxar:'
    status.classList.toggle('ok', !w.alone)
    const k = wireKeys[w.key]
    ask.replaceChildren(...(k ? [icon(k.path), el('strong', '', k.name)] : []))
    ask.style.setProperty('--tint', k?.tint ?? 'transparent')
    ask.hidden = !k
    keys.classList.toggle('mine', !w.alone && w.yours)
    for (const b of keys.querySelectorAll('button')) b.disabled = w.alone || !w.yours
  }

  /** The chest asks for the drawings in the order of the scribbles. */
  chest(size: number) {
    let typed = ''
    const slots = el('div', 'slots pictures')
    slots.setAttribute('aria-live', 'polite')
    const drawing = (i: number) => {
      const img = el('img')
      img.src = image(`symbol-${i}`).src
      img.alt = symbolNames[i]
      img.draggable = false
      return img
    }
    const paint = () => slots.replaceChildren(...Array.from({ length: size }, (_, i) => el('span', '', typed[i] ? drawing(Number(typed[i])) : String(i + 1))))
    const type = (d: string) => {
      if (typed.length === size) return
      this.actions.tap()
      typed += d
      paint()
      this.draft(typed)
      if (typed.length === size) setTimeout(() => this.actions.symbols(typed), 350)
    }
    const clear = () => {
      typed = ''
      paint()
      this.draft(typed)
    }
    paint()
    const keys = el('div', 'symbols', ...symbolNames.map((name, i) => {
      const b = button('', '', () => type(String(i)))
      b.append(drawing(i))
      b.title = name
      return b
    }))
    const card = el('div', 'card chest',
      this.crib('A arca do sótão', `${size} desenhos, na ordem dos rabiscos das paredes.`, ['mark'],
        el('div', 'turns', button('Apagar', '', clear), this.closeButton('Sair da arca'))), el('div', 'pad', slots, keys))
    this.chestSlots = { clear, card }
    this.openPanel('chest', card, (code) => {
      typed = code.slice(0, size)
      paint()
    })
  }

  /** The chest sneezed: shakes the panel and clears the drawings. */
  shakeOff() {
    this.chestSlots?.clear()
    this.chestSlots?.card.animate([{ transform: 'none' }, { transform: 'translateX(-14px) rotate(-1.5deg)' }, { transform: 'translateX(12px) rotate(1deg)' }, { transform: 'none' }], { duration: 260, iterations: 2 })
  }

  /** The seating plan of the general. */
  seats(names: string[]) {
    if (this.seating.length !== names.length) this.seating = names.map((_, i) => i)
    this.seatsPanel = seatsCard(names, this.seating, {
      side: (heading, text) => this.crib(heading, text, ['letter'], this.closeButton('Sair da mesa')),
      tap: this.actions.tap,
      serve: this.actions.seats,
      draft: this.draft,
    })
    this.openPanel('seating', this.seatsPanel.card, this.seatsPanel.mirror)
    this.draft(`${this.seating.join('')},-1`) // the table opens as the person left it
  }

  /** The guests had a fight. */
  riot() {
    this.seatsPanel?.riot()
  }

  disc() {
    this.discPanel = discCard(this.closeButton('Largar a manivela'), this.actions.beast, this.audio.muted)
    this.openPanel('gramophone', this.discPanel.card)
  }

  /** The song that only this person hears. */
  tune(notes: string[]) {
    this.discPanel?.play(notes)
  }

  piano(size: number) {
    let presses = 0
    this.pianoPanel = pianoCard(size, this.closeButton('Sair do piano'), (key) => {
      this.actions.key(key)
      this.draft(`${key},${++presses}`) // the count lets the same key be worth twice
    })
    this.openPanel('piano', this.pianoPanel.card, this.pianoPanel.mirror)
  }

  /** Somebody pressed a key, and an animal came out. */
  heardKey(beast: string) {
    this.pianoPanel?.echo(beast)
  }

  /** Who is at the gramophone, or empty. */
  updatePiano(holder: string) {
    this.pianoPanel?.update(holder)
  }

  turnClock() {
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('viewBox', '-100 -100 200 200')
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-label', 'Mostrador do relógio')
    const line = (cls: string, y1: number, y2: number, turn = 0) => {
      const l = document.createElementNS(NS, 'line')
      l.setAttribute('class', cls)
      l.setAttribute('y1', String(y1))
      l.setAttribute('y2', String(y2))
      if (turn) l.setAttribute('transform', `rotate(${turn})`)
      svg.append(l)
      return l
    }
    const face = document.createElementNS(NS, 'circle')
    face.setAttribute('r', '96')
    svg.append(face)
    for (let i = 0; i < 12; i++) line(i % 3 ? 'mark' : 'mark big', -88, i % 3 ? -80 : -74, i * 30)
    for (const [text, x, y] of [['12', 0, -56], ['3', 60, 1], ['6', 0, 60], ['9', -60, 1]] as const) {
      const t = document.createElementNS(NS, 'text')
      t.setAttribute('x', String(x))
      t.setAttribute('y', String(y))
      t.textContent = text
      svg.append(t)
    }
    const hour = line('hand hour', 8, -44)
    const minute = line('hand minute', 12, -70)
    const status = el('p', 'status')
    status.setAttribute('aria-live', 'polite')
    this.clockFace = { hour, minute, status }
    const turn = (label: string, minutes: number) => button(label, '', () => this.actions.turn(minutes))
    this.openPanel('clock', el('div', 'card dial', this.crib('O relógio parado', 'Ponham a hora em que ele parou.', ['letter'], this.closeButton('Sair do relógio')), svg, el('div', 'dial-side',
      status,
      el('div', 'turns', turn('− 1 hora', -60), turn('+ 1 hora', 60), turn('− 5 min', -5), turn('+ 5 min', 5)),
      button('É esta hora', 'primary', () => this.actions.ring()))))
  }

  updateClock(hands: number, holder: string) {
    if (!this.clockFace) return
    this.clockFace.hour.setAttribute('transform', `rotate(${hands / 2})`)
    this.clockFace.minute.setAttribute('transform', `rotate(${(hands % 60) * 6})`)
    const text = holder ? `${holder} está segurando a alavanca. Rápido!` : 'Travado. Alguém precisa segurar a alavanca, do outro lado do hall.'
    if (this.clockFace.status.textContent !== text) this.clockFace.status.textContent = text
    this.clockFace.status.classList.toggle('ok', !!holder)
  }

  /** `still` opens the ranking as it ended, for who comes back later. */
  end(e: End, you: number, plot: string, { still = false, fell = () => {}, done = () => {} } = {}) {
    const answered = e.crime.some((c) => c.said)
    const mine = e.saboteur === you
    const culprit = e.ranking.find((r) => r.id === (e.saboteur || e.fallen))
    const title = mine ? (e.won ? 'Salvaram a vítima. Que fracasso!' : 'Deu certo! Ouviu o grito?')
      : e.won ? 'Vocês salvaram a vítima!' : answered ? 'Resposta errada. Ouviram o grito?' : 'Meia-noite. Ouviram o grito?'
    const reveal = mine ? 'Você era o impostor, e agora todo mundo sabe.'
      : e.fallen ? `${e.fallen === you ? 'Você foi impostor' : `${culprit?.name ?? 'Alguém que saiu'} foi impostor`} só até a metade.`
        : culprit ? `O impostor era ${culprit.name}.` : 'O impostor fugiu antes do fim.'
    // Who the saboteur was is the last thing to be told, with the last points.
    const guilty = (e.saboteur || e.fallen || 0) > 0 && el('p', 'reveal', reveal)
    const nobody = e.king && el('p', 'small', 'Ninguém mereceu a coroa. O assassino ficou com ela.')
    for (const p of [guilty, nobody]) if (p) p.classList.add('untold')
    // Only after everything is told, or a hurried finger would miss who the saboteur was.
    const back = button('Voltar para o saguão', 'primary', () => this.actions.back())
    back.disabled = true
    const list = rankingList(e, you, {
      still,
      fell,
      done: () => {
        back.disabled = false
        back.dataset.focus = ''
        if (back.isConnected) back.focus({ preventScroll: true })
        for (const p of [guilty, nobody]) if (p) p.classList.remove('untold')
        done()
      },
    })
    this.openPanel('end', el('div', `card end ${e.won ? 'won' : 'lost'}`,
      el('div', 'end-text',
        el('h2', '', title),
        el('p', 'small', plot),
        guilty,
        el('dl', 'verdict', ...e.crime.flatMap((c) => [
          el('dt', '', c.label),
          el('dd', '', el('strong', '', c.truth), answered && c.said !== c.truth && el('s', '', c.said)),
        ])),
        el('p', '', e.won
          ? `Ainda sobraram ${duration(e.left)}. O assassino pediu para não contar a ninguém.`
          : answered ? 'Era uma chance só. A vítima mandou lembranças.'
            : `Vocês resolveram ${e.solved} de ${e.total} enigmas. ${e.answer}`),
        back),
      el('div', '', el('h3', '', 'Ranking da partida'), list, nobody)))
  }
}

function duration(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const parts = []
  if (m) parts.push(`${m} ${m === 1 ? 'minuto' : 'minutos'}`)
  if (s || !m) parts.push(`${s} ${s === 1 ? 'segundo' : 'segundos'}`)
  return parts.join(' e ')
}
