import { describe } from './report'
import './storage'
import '@fontsource/rakkas/latin-400.css'
import '@fontsource-variable/bricolage-grotesque'
import './style.css'
import * as THREE from 'three'
import { attend, inApp } from './app'
import { hideNicknames, isBlocked, openList, setBlocked } from './blocked'
import { loadAll } from './assets'
import { Sound } from './audio'
import { colors, contents } from './bags'
import { beating, emptyHands, menu, OwnHands } from './carried'
import { CaseFile } from './casefile'
import { Errand, PrankShow } from './errand'
import { Foyer } from './foyer'
import { FullScreen } from './fullscreen'
import { onStage, patientIn } from './gestures'
import { Germs, type Host } from './germ'
import { tellHospital } from './hospital-events'
import { braceletOf, crossing, pushing } from './hospital-airlock'
import { heartHolder, heartOf, pulse, receiver } from './hospital-heart'
import { patientOf, Sneak } from './hospital-hiccups'
import { bounceAll, liftOf, nextLanding, sideOf } from './hospital-jelly'
import { gas, laughing, MARKS, meterOf } from './hospital-laughter'
import { endOf, holderOf, turnDone } from './hospital-mummy'
import { hospitalPuzzles } from './hospital-puzzles'
import { LYING } from './hospital-ram'
import { doorHandle } from './hospital-sleepwalker'
import { counterOf, IDLE, inLine } from './hospital-ticket'
import { nearestCapsule } from './hospital-tube'
import { HouseView } from './house'
import { Input, isTouch } from './input'
import linesJson from './lines.json'
import { aim } from './cruise-belt'
import { ways } from './cruise-crane'
import { splash } from './cruise-sandpit'
import { LINE as STAGE_LINE } from './cruise-diva'
import { hanging } from './cruise-glasses'
import { sight } from './cruise-helm'
import { silly, surprise } from './cruise-stash'
import { HideMarks, Pointers, shelterName } from './marks'
import { Meter } from './meter'
import { Connection, countPlay, createRoom, roomIn, voiceServers } from './net'
import type { CaseView } from './notebook'
import { People } from './people'
import { GRACE, Offer } from './offer'
import { Ailment, illnesses } from './outbreak'
import { Peels } from './pranks'
import { Plan, STORY } from './plan'
import { Prowler } from './prowler'
import { sceneries, type PlotLook, type Scenery } from './scenarios'
import { Scrawl } from './scrawl'
import { camera, darken, draw, makeRoom, renderer, scene, squeeze, torch, warmUp } from './stage'
import { toyCards } from './toys'
import { statement } from './toys-ship'
import type { GameEvent, House, Incoming, Notebook, PlayerState, Plot, Progress, Spot, State, Tally, Task, Thing, ThingState, Toy, Venues, Welcome } from './types'
import { Ui, type Shelter } from './ui'
import { Voice } from './voice'
import { Swell } from './wave'

const lines = linesJson as Record<string, { text: string }>

const EYE = 1.5
const BODY = 0.32
const WALK = 2.5
const RUN = 4
const REACH = 2
/** Where the rescue and the helm are, and where the water comes in. */
const [DECK, HOLD] = [2, -1]
/** The same number as holeReach, in leak.go. */
const FOOTHOLD = 0.75
/** The same number as jellyPush, in jelly.go, and a bit less, for the way until there. */
const PUSH = 0.42
/** How much the view leans, in radians, with everybody on the same side. */
const CROOKED = 0.12
/** How long the ship leans when the tide pulls it, in seconds. */
const HEAVE = 2.4

// ---------- State ----------

/** The room in the address of the page: the one of the invitation, and then the one the person is in. */
const invited = () => roomIn(location.pathname)

/** The house of the match, with the ranking at the end of it. In the lobby there is none. */
interface World {
  /** The id of the place. */
  id: string
  plan: Plan
  view: HouseView
  look: Scenery
  hides: HideMarks
  pranks: PrankShow
  /** The mystery of this match, and its drawings. */
  plot: Plot
  cast: PlotLook
  /** What is painted on the walls. */
  scrawl: Scrawl
}

let world: World | undefined
/** The lobby, from the first time somebody needs it. */
let foyer: Foyer | undefined
let venues: Venues = { t: 'venues', pick: '', list: [] }
let finds: Thing[] = []
/** The pieces that move or change their look, by id. */
let pieces = new Map<string, ThingState>()
let progress: Progress = { t: 'progress', puzzles: [], doors: [] }
let solved = new Set<string>()
let book: Notebook = { t: 'notebook', clues: [], voting: false, letter: false, voted: [], tied: [], mine: null, memos: [] }
let told = false // the butler has already explained the clues of the crime
let admitted = false // the butler has already talked about the gown
let you = 0
let maxPlayers = 6
let state: State | undefined
let connection: Connection | undefined
let room = ''
let target: Thing | undefined
let holding = false
let heldAt = 0
/** The action button is down. */
let pressing = false
const offer = new Offer<Thing>()
let stumble = 0
/** How long the fall of now takes and, in a slip, where the body slides to. */
let fallFor = 0
let slide: [number, number] | undefined
let heading: [number, number] = [0, 0]
let hop = 0
/** The bandage holds this person to a column for this long. */
let tied = 0
let noiseAt = 0
/** He is sniffing the hiding place of this person. */
let sniffed = false
/** The secret role of this person; undefined when the match has no saboteur. */
let saboteur: boolean | undefined
/** What the impostor has to do now. It stays empty for everybody else. */
const errand = new Errand()
/** For how many blackouts this person still keeps the ghost sheet. */
let linen = 0
/** The number on the ticket of the queue that this person has, or 0. */
let ticket = 0
/** A match started, and the note with the role has not been shown yet. */
let fresh = false
let running = false
let bob = 0
let sentAt = 0
let sent = ''
let nook = ''
let counted = 0
let warned = false
/** The last thing this person touched. */
let used: Thing | undefined
let eyeLevel = 0
let me: Spot = { x: 6, z: 7.6, f: 0 }
/** How strong the cheese smells here, from 0 to 4; -1 with the clothespin on. */
let smell = 0
/** How many quarters of a turn the magnet of the island takes the legs of this person. */
let spun = 0
let spunBefore = false
/** The tide pulls the ship to one side: which one, and how much of it is left. */
const heave = { side: 0, left: 0 }
/** How narrow the world looks: 1 is as always. */
let narrow = 1

const people = new People()
const pointers = new Pointers()
const prowler = new Prowler()
const peels = new Peels()
const hands = new OwnHands()
const sound = new Sound()
const swell = new Swell()
const ailment = new Ailment()
/** What a wrong blend left in people. It goes away by itself, and nobody can pass it on. */
const burst = { kind: '', until: 0 }
const sneak = new Sneak()
const germs = new Germs()
const voice = new Voice(sound, (to, data) => connection?.send({ t: 'signal', to, data }))
voice.shut = isBlocked
describe(() => ({
  room,
  scenario: world?.id ?? '',
  plot: world?.plot.id ?? '',
  phase: state?.phase ?? '',
  people: state?.players.length ?? 0,
  touch: isTouch,
  app: inApp,
  size: `${innerWidth}x${innerHeight}`,
  shapes: renderer.info.memory.geometries,
  minutes: Math.round(performance.now() / 60000),
}))
const input = new Input(renderer.domElement, { press, release, point, drop, sheet: wearSheet, close: () => ui.panelKind !== 'end' && ui.closePanel(), pick: (n) => (acting ? mime(n) : ui.pickPuzzle(n)), mute: toggleMic, music: toggleMusic, notebook: toggleNotebook, map: toggleMap, group: toggleGroup, fill: fillScreen, steady: toggleSteady })
const ui = new Ui(document.querySelector('#ui')!, {
  create: (name) => void enter(name, ''),
  join: (name, code) => void enter(name, code),
  start: () => connection?.send({ t: 'start' }),
  character: (id) => connection?.send({ t: 'character', id }),
  choose: (id) => connection?.send({ t: 'choose', id }),
  impostor: (on) => connection?.send({ t: 'impostor', turn: Number(on) }),
  back: () => connection?.send({ t: 'back' }),
  sound: () => sound.toggle(),
  music: toggleMusic,
  steady: toggleSteady,
  mic: toggleMic,
  fill: fillScreen,
  press,
  release,
  look: (dx, dy) => input.drag(dx, dy),
  point,
  drop,
  sheet: wearSheet,
  code: (code) => connection?.send({ t: 'code', code }),
  symbols: (code) => connection?.send({ t: 'symbols', code }),
  pull: (turn) => connection?.send({ t: 'pull', turn }),
  seats: (code) => connection?.send({ t: 'seats', code }),
  key: (turn) => connection?.send({ t: 'key', turn }),
  beast: (name) => sound.play(`animal-${name}`, 0.9),
  turn: (turn) => connection?.send({ t: 'turn', turn }),
  ring: () => connection?.send({ t: 'ring' }),
  notebook: toggleNotebook,
  map: toggleMap,
  group: toggleGroup,
  block,
  report: (id, reason) => {
    block(id, true)
    connection?.send({ t: 'report', who: id, reason })
  },
  vote: (code) => connection?.send({ t: 'vote', code }),
  letter: (id) => connection?.send({ t: 'letter', id }),
  gather: () => connection?.send({ t: 'gather' }),
  accuse: (id) => connection?.send({ t: 'accuse', turn: id }),
  closed: (kind) => {
    world?.view.putBack()
    if (seated.has(kind)) connection?.send({ t: 'leave' })
    input.setEnabled(playing())
  },
  tap: () => sound.click(),
  toy: (message) => connection?.send(message as { t: string }),
  mime,
}, sound)
input.attachStick(ui.stick, ui.knob)
const folder = new CaseFile()
document.querySelector('#ui')!.append(folder.box)
const full = new FullScreen(() => voice.status === 'asking', (on) => ui.setFull(on))

document.body.toggleAttribute('data-by-icon', full.byIcon)
document.body.toggleAttribute('data-app', inApp)

/** The whole screen for the game, or how to get it where the browser does not let a page ask. */
function fillScreen() {
  if (full.byIcon) ui.showInstall(invited())
  else full.enter()
}

/** Until when the back button leaves the room. */
let leaving = 0

/** The back button of Android closes what is open. With nothing open, it takes two to leave the room, because the gesture is easy to make by accident. */
function goBack() {
  if (ui.panelKind && ui.panelKind !== 'end') ui.closePanel()
  else if (!room) return false
  else if (performance.now() < leaving) location.href = '/'
  else {
    leaving = performance.now() + 4000
    ui.toast('Volte de novo para sair da sala.')
  }
  return true
}

/** The panels of the puzzles: closing one of them gives the turn to whoever was watching. */
const seated = new Set(['safe', 'clock', 'chest', 'seating', 'piano', 'easel', 'plating', 'till', 'fuse-box', 'gramophone', 'locket', 'ball', 'album', 'grimoire', 'board', 'telephone', 'washer', 'boiler', 'key-rack', 'camera', 'helm', 'karaoke', 'prompter', 'scanner', 'hotline', 'map-table', 'springboard', 'compass', 'tide', 'bottles', 'crank', 'dummy', 'vials', 'vial-chart', 'microscope', 'consult-desk', 'consult-file'])
/** What only works with the button down. */
const firm = new Set<Thing['kind']>(['lever', 'launcher', 'pump', 'crane', 'surgery-lamp', 'prank'])
const isFirm = (o?: Thing) => !!o && firm.has(o.kind) && o.id !== 'crane-grab'

const playing = () => state?.phase === 'playing' && !ui.panelKind
const mine = () => state?.players.find((p) => p.id === you)
const nameOf = (id?: number) => (id === you ? 'Você' : state?.players.find((p) => p.id === id)?.name ?? 'Alguém')
/** Everything that can be touched now: from the house, from the plot and from the draw. */
const things = () => (world ? [...world.plan.house.objects, ...world.plot.objects, ...finds, ...errand.things(world.look.pranks)] : [])
const thing = (id?: string) => things().find((o) => o.id === id)
const title = (text: string) => text[0].toUpperCase() + text.slice(1)
const inHand = (id: string) => !!state?.players.some((p) => p.item === id)

/** The same hint may have another version for a plot or for a place: `hint-<id>@<plot>` and `hint-<id>@<place>`. */
const lineOf = (id: string) => [`hint-${id}@${world?.plot.id}`, `hint-${id}@${world?.id}`].find((key) => lines[key]) ?? `hint-${id}`

/** Shows and says a hint of the butler. Names are only in the text, because the voice is already recorded. */
function hint(id: string, { who = '', loud = false, wait = 0 } = {}) {
  const line = lineOf(id)
  // In the middle of a sentence, "Você" is not a capital.
  const text = lines[line].text.replace(/(^|[.!?] )?\{quem\}/, (_, start?: string) => (start === undefined && who === 'Você' ? 'você' : (start ?? '') + who))
  if (loud) ui.alert(text)
  else ui.toast(text)
  if (wait) setTimeout(() => playing() && sound.narrate(line), wait)
  else sound.narrate(line)
}

async function enter(name: string, code: string) {
  sound.start()
  ui.busy(true)
  if (isTouch) full.enter()
  await loaded
  try {
    room = code || (await createRoom())
    voice.ice = await voiceServers()
  } catch (e) {
    ui.showHomeError(e instanceof TypeError ? 'O servidor não respondeu. Confira a conexão e tente de novo.' : (e as Error).message)
    return
  }
  history.replaceState(null, '', `/s/${room}${location.search}`)
  openList(room + location.search)
  connection?.stop()
  connection = new Connection(room, name, receive, (on) => ui.setOnline(on))
  void (navigator as { wakeLock?: { request(t: string): Promise<unknown> } }).wakeLock?.request('screen').catch(() => {})
}

/** Downloads everything while the person types the name. */
async function load() {
  for (;;) {
    try {
      await loadAll((part) => ui.loading(part))
      break
    } catch {
      await ui.loadingFailed()
    }
  }
  await document.fonts.load('600 52px "Bricolage Grotesque Variable"') // the font of the name tags
  prowler.killer.dress()
  ui.loaded()
}

async function toggleMic() {
  const problem = await voice.toggle()
  if (problem) ui.toast(problem)
  ui.setMic(voice.status)
}

/** With everything off, changing only the music would make no difference to the ear. */
function toggleMusic() {
  if (sound.muted) return
  sound.toggleMusic()
  ui.paintSound()
}

/** The view stops leaning with the ship, for who gets sick. */
function toggleSteady() {
  if (!world?.look.sail && !world?.look.catching) return
  swell.toggle()
  ui.setSteady(swell.steady)
}

// ---------- Messages ----------

/** What the server says while a house goes up. It waits for the house. */
let queue: Incoming[] | undefined

function receive(m: Incoming) {
  hideNicknames(m)
  if (queue) queue.push(m)
  else handle(m)
}

/** Puts up another house behind the folder of the case, and only then goes on with what the server says. Whoever comes back to a match is in a hurry. */
async function raise(id: string, house: House, plot: Plot, hurry: boolean, then: () => void) {
  queue = []
  await folder.close()
  try {
    build(id, house, plot)
    if (!hurry) await folder.joke()
    then()
  } finally {
    const waiting = queue
    queue = undefined
    for (const m of waiting) receive(m)
    if (!queue) folder.open()
  }
}

function handle(m: Incoming) {
  switch (m.t) {
    case 'welcome':
      welcome(m)
      break
    case 's':
      onState(m)
      break
    case 'progress':
      onProgress(m)
      break
    case 'notebook':
      onNotebook(m)
      break
    case 'venues':
      venues = m
      if (state?.phase === 'lobby') {
        ui.updateLobby(state.players, you, state.host, venues)
        playLobby()
      }
      break
    case 'start': {
      if (outdated(m.scenario, m.plot)) break
      countPlay(m.plot.id)
      const begin = () => {
        setPlot(m.plot)
        setFinds(m.finds)
        input.yaw = input.pitch = 0
        stumble = hop = tied = 0
        shakeOff()
        sniffed = false
        warned = told = admitted = false
        saboteur = undefined
        errand.set(undefined)
        linen = ticket = 0
        fresh = true
        ui.newCase()
        ui.game()
        hint(world!.cast.start, { loud: true })
      }
      if (world?.id === m.scenario) begin()
      else void raise(m.scenario, m.house, m.plot, false, begin)
      break
    }
    case 'fix':
      me = { x: m.x, z: m.z, f: m.f }
      break
    case 'read':
      takeAndRead(m.title, m.text, m.lie)
      break
    case 'torn':
      sound.play('book-pull', 0.7)
      openPanel(() => ui.torn(m.title, m.left, m.right))
      break
    case 'spin':
      onSpin(m.turn)
      break
    case 'role':
      if (m.over) endImpostor(m.saboteur)
      else saboteur = m.saboteur
      showRole()
      if (world && book.clues.length) ui.updateCase(caseView())
      break
    case 'task':
      onTask(m)
      break
    case 'sheet':
      linen = m.left
      break
    case 'ticket':
      ticket = m.n
      break
    case 'tally':
      onTally(m)
      break
    case 'open':
      if (m.next) {
        // Whoever has already closed the panel does not want the turn: the server passes it on once it knows.
        if (!ui.watching || ui.panelKind !== m.k) break
        ui.watch('')
        hint('your-turn')
        break
      }
      if (m.by && ui.panelKind === m.k) {
        ui.watch(nameOf(m.by))
        ui.toast(`${nameOf(m.by)} pegou a vez.`)
        break
      }
      openPanel(() => {
        if (m.k === 'safe') ui.safe()
        else if (m.k === 'clock') ui.turnClock()
        else if (m.k === 'fuse-box') ui.wires()
        else if (m.k === 'letter') ui.letter()
        else if (m.k === 'bell') ui.bell()
        else if (m.k === 'seating') ui.seats(m.names ?? [])
        else if (m.k === 'gramophone') ui.disc()
        else if (m.k === 'piano') ui.piano(m.size ?? 6)
        else if (m.k in toyCards) openToy(m.k as Toy, m.size ?? 0, m.names ?? [])
        else ui.chest(m.size ?? 4)
        if (m.by) ui.watch(nameOf(m.by))
        if (m.k === 'consult-desk') [input.yaw, input.pitch] = [Math.PI, -0.2] // to whoever is in front of the desk
      })
      break
    case 'audience':
      if (!seated.has(ui.panelKind)) break
      if (m.by) ui.watch(m.by === you ? '' : nameOf(m.by), (m.who ?? []).map(nameOf), m.idle && m.by !== you)
      else if (ui.watching) {
        ui.closePanel(false)
        input.setEnabled(playing()) // without this, the person stays stuck
      }
      break
    case 'draft':
      ui.copy(m.code)
      break
    case 'show':
      ui.showToy(m)
      break
    case 'tune':
      ui.tune(m.notes)
      break
    case 'smell':
      smell = m.level
      break
    case 'lookout':
      sight(m)
      break
    case 'paint':
      world?.scrawl.paint(m.f, m.pieces)
      break
    case 'wires':
      ui.updateWires(m)
      break
    case 'note':
      hint(m.id, { who: m.who })
      break
    case 'ev':
      onEvent(m)
      break
    case 'reported':
      ui.reported(m.who)
      break
    case 'signal':
      void voice.receive(m.from, m.data)
      break
    case 'end': {
      const won = m.won
      input.setEnabled(false)
      ui.setStench(0)
      ui.closePanel(false)
      sound.hush()
      sound.playMusic(null)
      sound.footsteps(0, 0)
      sound.play(won ? 'victory' : 'scream', 0.9)
      const last = m.saboteur ? (won ? 'end-accomplice-failed' : 'end-accomplice') : won ? 'end-saved' : m.crime.some((c) => c.said) ? 'end-wrong' : 'end-lost'
      setTimeout(() => sound.play(last, 0.9), won ? 3800 : 3300)
      people.coronation = false
      setTimeout(() => state?.phase === 'over' && ui.end(m, you, world!.plot.name, {
        fell: () => sound.play('cuckoo', 0.35),
        done: () => {
          people.coronation = true
          if (state?.phase === 'over' && m.ranking.some((r) => r.crown)) sound.play('crown-on', 0.8)
        },
      }), won ? 1600 : 900)
      break
    }
    case 'full':
      ui.message('A sala está cheia', `Cabem ${maxPlayers} pessoas. Peça para alguém criar outra sala.`)
      break
    case 'gone':
      ui.message('Essa sala não existe mais', 'Ela fecha depois de 10 minutos vazia. Crie outra e mande o link de novo.')
      break
    case 'moved':
      input.setEnabled(false)
      voice.stop()
      state = undefined
      sound.still()
      ui.message('Você abriu o jogo em outro lugar', `Esta aba parou para não ter dois de você ${world?.look.inside ?? 'na casa'}.`)
      break
  }
}

/** The server is newer than this page and has a story the page does not know: another page is needed. */
function outdated(scenario: string, plot: Plot) {
  const key = 'desconfia:reloaded'
  if (sceneries[scenario]?.plots[plot.id]) {
    sessionStorage.removeItem(key)
    return false
  }
  connection?.stop()
  if (inApp) ui.message('Saiu uma versão nova do jogo', 'Atualize o aplicativo para continuar.')
  else if (sessionStorage.getItem(key)) ui.message('Saiu uma versão nova do jogo', 'Feche esta aba e abra o link de novo.')
  else {
    sessionStorage.setItem(key, '1')
    location.reload()
  }
  return true
}

/** What only messages turn on. Whoever comes back may have missed the one that turns it off, and the server tells again what is still on. */
function shakeOff() {
  smell = spun = heave.left = 0
  spunBefore = false
}

function welcome(m: Welcome) {
  you = m.you
  maxPlayers = m.max
  voice.meet(you)
  void voice.autoStart().then(() => ui.setMic(voice.status))
  if (m.phase === 'lobby') {
    state = undefined // the next one opens the lobby
    return
  }
  if (outdated(m.scenario.id, m.plot)) return
  const resume = () => {
    if (world!.plot.id !== m.plot.id) setPlot(m.plot)
    setFinds(m.finds ?? [])
    onProgress(m.progress)
    me = { x: m.x, z: m.z, f: m.f }
    state = undefined
    linen = 0
    shakeOff()
    if (m.end) {
      ui.game()
      people.coronation = true
      ui.end(m.end, you, m.plot.name, { still: true })
    }
  }
  if (world?.id === m.scenario.id) resume()
  else void raise(m.scenario.id, m.house, m.plot, true, resume)
}

// ---------- Changing places ----------

/** Leaves only what every place has. Two houses at once are too much for a phone. */
function clearStage() {
  foyer?.root.removeFromParent()
  if (!world) return
  const { view, look, hides, plan, pranks } = world
  hands.draw(0, emptyHands)
  peels.draw([], plan, () => false)
  prowler.draw(0, null, plan, () => false)
  germs.draw(0, new Map(), camera.position)
  hides.strike()
  pranks.strike()
  view.strike()
  look.strike?.()
  world = undefined
  used = target = undefined
  finds = []
  nook = ''
}

function build(id: string, plain: House, plot: Plot) {
  clearStage()
  const look = sceneries[id]
  // The server repeats the pieces of the plot in the house, for the pages from before the plots.
  const house = { ...plain, objects: plain.objects.filter((o) => !plot.objects.some((p) => p.id === o.id)) }
  const view = new HouseView(house, look)
  darken(look.gloomy)
  look.dress(view)
  view.settle()
  scene.add(view.root)
  const plan = new Plan(house)
  view.sight = (a, b) => plan.clear(a, b)
  world = { id, plan, view, look, hides: new HideMarks(plan), pranks: new PrankShow(look.pranks), plot, cast: look.plots[plot.id], scrawl: new Scrawl(view) }
  ui.setHouse(house, look.places)
  document.body.toggleAttribute('data-sails', !!look.sail || !!look.catching)
  ui.setSteady(swell.steady)
  setPlot(plot)
  if (look.catching) germs.prepare()
  warmUp(!!look.gloomy)
}

function openLobby() {
  const first = !foyer
  clearStage()
  darken()
  foyer ??= new Foyer()
  scene.add(foyer.root)
  if (first) warmUp()
  ui.lobby(room, maxPlayers)
}

/** The lobby already plays the music of the place that was picked. */
function playLobby() {
  sound.playMusic(sceneries[venues.pick]?.music ?? 'music-house')
}

// The photos on the board answer to a touch too.
renderer.domElement.addEventListener('click', (e) => {
  if (state?.phase !== 'lobby' || !foyer) return
  const { left, top, width, height } = renderer.domElement.getBoundingClientRect()
  ray.setFromCamera(new THREE.Vector2(((e.clientX - left) / width) * 2 - 1, 1 - ((e.clientY - top) / height) * 2), camera)
  const id = foyer.hit(ray)
  if (id) ui.touchVenue(id)
})

function openToy(kind: Toy, size: number, names: string[]) {
  const { cast, look, plot } = world!
  ui.toy(kind, size, names, cast.panels?.[kind] ?? look.panels![kind]!, plot.objects)
}

function openPanel(open: () => void) {
  release()
  input.setEnabled(false)
  open()
}

/** Changes the mystery without changing the house. */
function setPlot(plot: Plot) {
  world!.plot = plot
  world!.cast = world!.look.plots[plot.id]
  menu.serving = world!.cast.carry?.tray?.serving ?? 'goblets'
  world!.view.setPlot(plot, world!.cast)
  world!.scrawl.paint(0, [])
}

function setFinds(list: Thing[]) {
  finds = list
  world?.view.setFinds(list)
  laid = ''
}

/** The ingredients change places during the match: in the hand of somebody, on the floor or in the soup. */
let laid = ''
function layItems() {
  const { pot = [], strewn = [] } = progress
  const key = JSON.stringify([pot, strewn, state!.players.map((p) => p.item)])
  if (key === laid) return
  laid = key
  for (const o of finds) {
    if (o.kind !== 'ingredient') continue
    const gone = pot.includes(o.id) || inHand(o.id)
    const at = placeOf(o)
    // On a stair, the floor goes up.
    world!.view.moveItem(o.id, gone ? undefined : { ...at, y: world!.plan.height(at) - at.f * STORY })
  }
}

const mobile = new Set<Thing['kind']>(['animal', 'coffin', 'ram', 'clutter', 'hiccups', 'quarantine-chair', 'sleeper', 'bandage', 'rubber-heart'])
/** Where an object is now: in its place or where somebody left it. */
const placeOf = (o: Thing): Thing => {
  if (o.kind === 'night-door') return doorHandle(o, me, world!.plan.house.boxes)
  const piece = mobile.has(o.kind) ? pieces.get(o.id) : undefined
  if (piece) return { ...o, f: piece.f, x: piece.x, z: piece.z }
  const moved = o.kind === 'ingredient' && progress.strewn?.find((s) => s.id === o.id)
  return moved ? { ...o, f: moved.f, x: moved.x, z: moved.z } : o
}

function onProgress(p: Progress) {
  progress = p
  solved = new Set(p.puzzles.filter((z) => z.done).map((z) => z.id))
  world?.plan.open(p.doors)
  if (world) ui.updatePuzzles(world.plot.puzzles, p.puzzles)
}

function caseView(): CaseView {
  const { plot: { questions, clues, puzzles }, cast: { letter } } = world!
  return { questions, clues, puzzles, letter, book, you, players: state?.players ?? [], saboteur, rights: errand.task?.rights }
}

function onNotebook(m: Notebook) {
  for (const id of m.voted) if (id !== you && !book.voted.includes(id)) ui.toast(`${nameOf(id)} já votou.`)
  book = m
  world?.view.showClues(m.clues.filter((c) => c.out && !c.owner).map((c) => c.id))
  if (world) ui.updateCase(caseView())
}

function toggleNotebook() {
  if (ui.panelKind === 'notebook') ui.closePanel()
  else if (playing() && book.clues.length) openPanel(() => ui.notebook())
}

function toggleMap() {
  if (ui.panelKind === 'map') ui.closePanel()
  else if (playing() && !state?.meeting) openPanel(() => ui.atlas())
}

/** The group, in the lobby and in the match. From the map, it takes the place of the map. */
function toggleGroup() {
  if (ui.panelKind === 'group') return ui.closePanel()
  if (ui.panelKind === 'map') ui.closePanel()
  if (state?.phase === 'lobby' && !ui.panelKind) ui.group(state.players, you)
  else if (playing() && !state?.meeting) openPanel(() => ui.group(state!.players, you))
}

/** It is only for this person: the server does not know, and nobody else is told. */
function block(id: number, on: boolean) {
  setBlocked(id, on)
  voice.sort()
}

/** A book or a letter comes to the hand before it opens. */
function takeAndRead(title: string, text: string, lie?: string) {
  const show = () => playing() && openPanel(() => ui.read(title, text, lie))
  if (!used || !world?.view.take(used.id, camera)) {
    sound.click()
    if (used) world?.view.markRead(used.id)
    show()
    return
  }
  sound.play(used.kind === 'letter' ? 'letter-opens' : 'book-pull', 0.7)
  release()
  input.setEnabled(false)
  setTimeout(show, 330)
}

function readClue(id: string) {
  const clue = world?.plot.clues.find((c) => c.id === id)
  const now = book.clues.find((c) => c.id === id)
  if (clue && now?.text) openPanel(() => ui.read(clue.label, now.text, now.lie))
}

/** Whoever has the bell rings at each step, and the whole house hears it. */
const walkedWith = new Map<number, number>()
function ringBells(old: State | undefined, s: State) {
  for (const p of s.players) {
    const was = old?.players.find((q) => q.id === p.id)
    if (!p.bell || p.id === you || !was || was.f !== p.f) continue
    const step = Math.hypot(p.x - was.x, p.z - was.z)
    const total = (walkedWith.get(p.id) ?? 0) + (step < 1.5 ? step : 0)
    walkedWith.set(p.id, total % 0.75)
    if (total >= 0.75) playAt('jingle', p, 0.9)
  }
}

/** The points jump the moment they come, and the sheet makes its noise when it goes on. */
function keepScore(old: State, s: State) {
  for (const p of s.players) {
    const was = old.players.find((q) => q.id === p.id)
    if (!was) continue
    if (p.sheet && !was.sheet) playAt('sheet-on', p, 1.2)
    const points = (p.score ?? 0) - (was.score ?? 0)
    if (!points) continue
    if (p.id === you) ui.score(points)
    else people.pop(p.id, points)
  }
}

/** Shows the note with the role, once in a match. */
function showRole() {
  const role = saboteur
  if (!fresh || role === undefined || !playing()) return
  fresh = false
  openPanel(() => ui.role(role))
  sound.narrateAll([`hint-${world!.cast.start}`, 'hint-saboteur'])
}

/** Everybody gets to the hall looking at the middle of the circle. */
function faceCircle(x: number, z: number) {
  stumble = hop = tied = 0
  slide = undefined
  input.pitch = 0
  input.yaw = Math.atan2(me.x - x, me.z - z)
}

function onTally(m: Tally) {
  sound.play('bell', 0.5)
  if (!m.who) hint('bell-tie')
  else if (m.line) hint(m.line)
  else hint(m.who === you ? 'bell-you' : 'bell-owner')
  // The notebook with the clues of the impostor always comes before.
  const papers = (m.clues ?? []).map((id) => ({ label: world!.plot.clues.find((c) => c.id === id)!.label, text: book.clues.find((c) => c.id === id)?.text ?? '' }))
  openPanel(() => ui.tally(m, papers, nameOf, you))
}

/** Nobody has a secret any more: found out, gone, or too few people to suspect. */
function endImpostor(mine: boolean) {
  const news = saboteur !== undefined
  saboteur = undefined
  errand.set(undefined)
  if (used?.kind === 'prank') holding = false
  dropBell()
  // Who was found out at the bell reads it on the card.
  if (mine && news) setTimeout(() => playing() && ui.toast('Acabou o seu disfarce. Agora você só vence se o grupo vencer.'), 400)
}

function dropBell() {
  finds = finds.filter((o) => o.id !== 'bell')
  world?.view.drop('bell')
}

function onTask(m: Task) {
  const before = errand.task
  errand.set(m)
  const prank = world?.look.pranks[m.prank]
  if (prank && before?.prank !== m.prank) ui.toast(`Tarefa nova, só para você: ${prank.task}.`)
  if (before && m.rights > before.rights) ui.toast('Aprontou! Agora você pode abrir uma pista.')
  if (world && book.clues.length) ui.updateCase(caseView())
}

/** The errand on the screen of the impostor: what, where, and how long is left. */
function errandCard(self: PlayerState) {
  const { task } = errand
  const prank = world!.look.pranks[task?.prank ?? '']
  if (!task || !prank || self.closet || self.hide) return
  const to = world!.plan.toward(me, task)
  const way = to.climb ? (to.climb > 0 ? ', suba a escada' : ', desça a escada') : ''
  return { task: prank.task, where: `${prank.room}${way}, faltam ${Math.ceil(task.left)} s`, turn: input.yaw - Math.atan2(me.x - to.x, me.z - to.z) }
}

/** The room of a spot: the one of the closest hiding place with nothing in between. */
function roomAt(p: Spot) {
  const { plan, look } = world!
  const far = (o: Spot) => Math.hypot(o.x - p.x, o.z - p.z)
  const near = plan.house.objects.filter((o) => o.kind === 'hideout' && o.f === p.f && plan.clear(p, o)).sort((a, b) => far(a) - far(b))[0]
  return near && look.nooks[near.id].room
}

/** Nobody found the bell, and it is time to answer: the butler tells where it is. */
function tellBell(p: Spot) {
  const room = roomAt(p)
  ui.toast(`${lines['hint-bell-place'].text} ${room ? lines[`place-${room}`].text : 'Sigam o sinal amarelo!'}`)
  sound.narrateAll(['hint-bell-place', ...(room ? [`place-${room}`] : [])])
}

function onState(s: State) {
  const before = state
  state = s
  // Each one leaves the ranking in their own time, and is in the lobby from then on.
  if (s.phase === 'over' && !mine()?.reading) s.phase = 'lobby'
  pieces = new Map(s.things?.map((t) => [t.id, t]))
  loosen()
  if (s.phase !== before?.phase) {
    if (s.phase === 'lobby') openLobby()
    if (s.phase === 'playing' && document.body.dataset.screen !== 'game') ui.game()
    // Whoever fell and came back loses the open panel, except for the note, that only shows once.
    if (s.phase === 'playing' && ui.panelKind !== 'paper') ui.closePanel(false)
    if (s.phase === 'lobby') {
      sound.still()
      playLobby()
    }
    if (s.phase !== 'playing') { // the ranking needs the whole screen, and the frames stop drawing these two
      ui.setVeil(false)
      ui.setLinen(0, false)
    }
    input.setEnabled(playing())
  }
  showRole()
  if (s.phase === 'playing') {
    ringBells(before, s)
    if (before?.phase === 'playing') keepScore(before, s)
  }
  if (s.phase === 'lobby') ui.updateLobby(s.players, you, s.host, venues)
  if (s.phase === 'playing') sound.playMusic(s.dark ? 'music-danger' : (world?.look.music ?? null))
  ui.updateGroup(s.players, you)
  people.sync(s.players)
  voice.sync(s.players.filter((p) => p.on && p.id !== you).map((p) => p.id))

  const self = mine()
  if (self?.gown && !admitted && s.phase === 'playing') {
    admitted = true
    setTimeout(() => {
      if (!playing() || !mine()?.gown) return
      ui.toast(lines['hint-gown'].text)
      sound.narrate('hint-gown', false) // after the wardrobe, and never over a warning
    }, 1500)
  }
  const spot = self && s.phase === 'playing' ? self.closet || self.hide : ''
  if (spot !== nook) {
    nook = spot
    if (nook) {
      ui.closePanel(false)
      input.yaw = world!.look.nooks[nook].yaw
      input.pitch = 0
      input.setEnabled(playing())
    }
  }
}

// ---------- Sound in the right place ----------

/** The volume and the side of a sound from a point of the house. Between floors, it comes weaker. */
function from(p: Spot, range = 16) {
  const [dx, dz] = [p.x - camera.position.x, p.z - camera.position.z]
  const d = Math.hypot(dx, dz)
  const side = d < 0.3 ? 0 : (dx * Math.cos(input.yaw) - dz * Math.sin(input.yaw)) / d
  return { volume: Math.max(0.12, 1 - (d + Math.abs(p.f - me.f) * 5) / range), pan: side * 0.7 }
}

function playAt(name: string, p: Spot | undefined, loud = 1) {
  if (!p) return
  const { volume, pan } = from(p)
  sound.play(name, volume * loud, pan)
}

const killerAt = (): Spot => ({ x: prowler.at.x, z: prowler.at.z, f: state?.killer?.f ?? 0 })

function onEvent(e: GameEvent) {
  if (!world) return
  const who = nameOf(e.who)
  const place = thing(e.id)
  const self = e.who === you
  switch (e.k) {
    case 'dark':
      sound.play('thunder', 0.9)
      setTimeout(callShelters, 600) // after the thunder
      break
    case 'prank': {
      const prank = world.look.pranks[e.id!]
      if (!prank) break
      ui.say(prank.noise)
      playAt(prank.sound, { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }, 0.9)
      break
    }
    case 'news': {
      const line = lineOf(e.id!)
      ui.say(lines[line].text, 6500)
      sound.narrate(line)
      break
    }
    case 'bell-place':
      setTimeout(() => state?.phase === 'playing' && finds.some((o) => o.id === 'bell') && tellBell({ x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }), 7000) // after what the butler says about the puzzle
      break
    case 'cue': {
      const spot = { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }
      const { volume, pan } = from(spot, 26)
      sound.play(`arrival-${e.id}`, Math.max(0.4, volume), pan)
      ui.toast(world.look.noises[e.id!])
      break
    }
    case 'enter':
      hint(`entered-${e.id}`)
      break
    case 'light':
      hint('left')
      break
    case 'trip':
      playAt('trip', killerAt(), 1.1)
      break
    case 'say': {
      const line = lines[e.id ?? '']
      if (!line) break
      const { volume, pan } = from(killerAt(), 20)
      sound.play(e.id!, Math.max(0.3, volume), pan)
      prowler.say(line.text)
      ui.say(line.text)
      break
    }
    case 'caught':
      playAt('wardrobe-closes', place, self ? 1.2 : 1)
      if (self) { // if everybody got caught, the wardrobes are already open, and the state never shows the arrest
        ui.closePanel(false)
        input.setEnabled(playing())
      }
      if (self) hint('caught', { loud: true, wait: 1800 }) // the killer celebrates first
      else ui.toast(`${who} foi parar no armário.`)
      break
    case 'freed':
      sound.open()
      ui.toast(self ? `${e.text} soltou você.` : `${e.text === mine()?.name ? 'Você' : e.text} soltou ${who}.`)
      break
    case 'opened':
      sound.open()
      if (self) hint('freed')
      else ui.toast(`O armário de ${who} abriu sozinho.`)
      break
    case 'allLocked':
      sound.play('cuckoo', 0.5)
      hint('all-caught', { loud: true, wait: 1200 })
      break
    case 'bang':
      world.view.startle(e.id ?? '')
      playAt('wardrobe-rattles', place)
      break
    case 'point': {
      const author = state?.players.find((p) => p.id === e.who)
      if (!author) break
      sound.point()
      people.point(author.id)
      pointers.place(author, who, e.text ?? '', new THREE.Vector3(e.x ?? 0, (e.f ?? 0) * STORY + (e.y ?? 0), e.z ?? 0))
      break
    }
    case 'buzz':
      sound.buzz()
      hint('wrong-code', { who, wait: 500 })
      break
    case 'solved':
      onSolved(e.id!)
      break
    case 'help':
      hint(e.id!)
      break
    case 'door':
      if (e.id === 'door-basement' && progress.puzzles.some((p) => p.id === 'ram')) {
        sound.play('door-burst', 1)
        ui.toast(`${self ? 'Você' : who} abriu a porta do subsolo com a cabeça.`)
        break
      }
      playAt('door-creak', place, 1.1)
      ui.toast(self ? 'Você destrancou a porta.' : `${who} destrancou ${place?.label ?? 'uma porta'}.`)
      break
    case 'lever':
      sound.click()
      if (self) hint('hold')
      else ui.toast(`${who} está segurando a alavanca.`)
      break
    case 'twang':
      sound.spring()
      hint('let-go')
      break
    case 'tick':
      sound.tick()
      break
    case 'cuckoo':
      sound.play('cuckoo', 1)
      sound.spring()
      world.view.startle('clock')
      holding = false
      hint('cuckoo', { who, loud: true, wait: 2200 })
      break
    case 'switch':
      sound.click()
      sound.tick()
      break
    case 'shock':
      for (const o of world.plot.objects) if (o.kind === 'fuse-box') world.view.startle(o.id)
      playAt('shock', state?.players.find((p) => p.id === e.who), 1.2)
      if (self) tumble(0.95)
      hint('shock', { who, wait: 900 })
      break
    case 'peel':
      playAt('chomp', state?.players.find((p) => p.id === e.who))
      if (!self) ui.toast(`${who} comeu uma banana.`)
      break
    case 'drop':
      if (self) sound.flop() // the rest of the house does not get to know
      break
    case 'slip':
      playAt('slide', { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }, 1.2)
      if (self) tumble(1.7, heading)
      if (!e.who) ui.toast('O assassino pisou na casca!')
      else ui.toast(self ? 'Alguém largou uma casca aqui.' : `${who} escorregou em uma casca de banana.`)
      break
    case 'soup':
      world.view.startle('cauldron')
      playAt('gulp', state?.players.find((p) => p.id === e.who), 1.1)
      if (!self) ui.toast(`${who} provou a sopa do caldeirão.`)
      break
    case 'outbreak':
      sound.play('pa-chime', 0.5)
      if (!self) ui.toast(`${who} pegou ${illnesses[e.id!].name.toLowerCase()}. Mantenha distância!`)
      break
    case 'infected':
      germs.leap(e.turn ?? 0, e.who ?? 0)
      playAt('plop', e.who ? state?.players.find((p) => p.id === e.who) : killerAt())
      if (!e.who) ui.toast(`${nameOf(e.turn)} passou ${illnesses[e.id!].name.toLowerCase()} para o assassino!`)
      else if (e.turn === you) ui.toast(`Você sarou. Agora é problema de ${who}.`)
      else if (!self) ui.toast(`${who} pegou ${illnesses[e.id!].name.toLowerCase()}.`)
      break
    case 'healed':
      if (self) ui.toast('Você sarou sozinho. O hospital não teve culpa.')
      break
    case 'achoo':
      playAt('sneeze-rocket', { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }, e.who ? 1.1 : 1.4)
      if (!e.who) prowler.killer.sneeze()
      else people.sneeze(e.who)
      if (self) ailment.sneeze(input.yaw)
      break
    case 'blown':
      if (self) {
        const far = Math.hypot(e.x ?? 0, e.z ?? 0) || 1
        tumble(0.9, [(e.x ?? 0) / far, (e.z ?? 0) / far])
        sound.flop()
      }
      break
    case 'doze':
      prowler.killer.doze()
      prowler.say('Zzz…')
      playAt('snore', { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }, 1.2)
      break
    case 'hic':
      playAt('hiccup', state?.players.find((p) => p.id === e.who), 1.2)
      people.hop(e.who!)
      world.view.startle('hiccups')
      if (self) hop = 0.35
      break
    case 'heard':
      if (!self) ui.toast(e.id ? `Ele ouviu ${who} no esconderijo!` : 'Ele ouviu um móvel rindo!')
      break
    case 'sniff':
      playAt('sniffs', killerAt(), 1.3)
      sniffed = self
      if (self) ui.alert('Não ria.')
      break
    case 'laughed':
      ui.toast(self ? 'Você riu na cara dele.' : `${who} riu na cara dele.`)
      break
    case 'meet':
      faceCircle(e.x ?? 0, e.z ?? 0)
      dropBell()
      holding = false
      ui.closePanel()
      sound.play('bell', 1)
      ui.toast(`${who} tocou o sino.`)
      hint('meeting', { wait: 1700 })
      break
    case 'clue': {
      const clue = world.plot.clues.find((c) => c.id === e.id)!
      const asks = world.plot.questions.find((q) => q.id === clue.question)!.label.toLowerCase()
      sound.open()
      if (!self) ui.toast(`${who} pegou uma pista de ${asks}. Perguntem!`)
      break
    }
    case 'shared': {
      const { label } = world.plot.clues.find((c) => c.id === e.id)!
      if (!e.who) {
        ui.toast(`${label}: quem tinha a pista não voltou, e agora todos podem ler no caderno.`)
        break
      }
      sound.open()
      hint('letter-read')
      ui.toast(`Todos podem ler: ${label}.`)
      if (self) {
        ui.closePanel(false)
        readClue(e.id!)
      }
      break
    }
    case 'tie':
      sound.buzz()
      hint('tie', { loud: true, wait: 500 })
      break
    case 'sneeze':
      world.view.startle('chest')
      playAt('atishoo', thing('chest'), 1.2)
      ui.shakeOff()
      hint('wrong-chest', { who, wait: 1500 })
      break
    case 'riot':
      sound.play('plates', self ? 1 : 0.7)
      ui.riot()
      hint('wrong-table', { who, wait: 1200 })
      break
    case 'key':
      world.view.startle('piano')
      ui.heardKey(e.id!)
      playAt(`animal-${e.id}`, thing('piano'), self ? 1 : 0.8)
      break
    case 'tray':
      sound.play('clink', 0.35)
      if (ui.panelKind === 'plating') ui.closePanel()
      if (!self) ui.toast(`${who} pegou ${world.cast.carry?.tray?.name ?? 'a bandeja'}. Quem anda do lado ajuda a segurar.`)
      break
    case 'crash':
      playAt('crystal', { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }, 1.2)
      hint('tray-fell', { who, wait: 1200 })
      break
    case 'take':
      sound.click()
      if (!self) ui.toast(`${who} pegou ${place?.label ?? 'um ingrediente'}.`)
      break
    case 'burp':
      world.view.startle('cauldron')
      playAt('burp', thing('cauldron'), 1.3)
      hint('soup-spat', { who, wait: 1300 })
      break
    case 'plop':
      playAt('plop', thing('cauldron'), 1.2)
      ui.toast(`Era isso mesmo! Entrou na panela: ${place?.label ?? 'um ingrediente'}.`)
      break
    case 'horn':
      sound.horn()
      break
    case 'wave':
      sound.groan()
      sound.play('crystal', 0.25)
      break
    case 'seasick':
      ui.toast('O assassino enjoou e largou a busca!')
      break
    case 'bucket':
      playAt('burp', killerAt(), 1.3)
      ui.toast('Ele achou um balde. Não olhem.')
      break
    case 'tidy':
      hint('tidied')
      break
    default:
      onToyEvent(e, who, self, place)
  }
}

/** What happens in the puzzles of toys.ts. */
function onToyEvent(e: GameEvent, who: string, self: boolean, place?: Thing) {
  const { view, cast } = world!
  const at: Spot = { x: e.x ?? 0, z: e.z ?? 0, f: e.f ?? 0 }
  const by = state?.players.find((p) => p.id === e.who)
  switch (e.k) {
    case 'boo':
      sound.play('boo', self ? 0.8 : 0.5)
      if (ui.panelKind === 'easel') ui.shakeToy()
      ui.toast(`O retrato foi vaiado. Partes certas: ${e.text}.`)
      break
    case 'yap':
      playAt(cast.pet ?? 'bark', at, 1.1)
      break
    case 'cornered':
      playAt(cast.pet ?? 'bark', at, 1.3)
      ui.toast(`${title(thing('animal')?.label ?? 'o bicho')} está encurralado. Peguem!`)
      break
    case 'grab':
      playAt('thud', by, 0.35)
      ui.toast(e.turn === 2 ? 'As duas pontas seguras. Andem juntos, e sem correr.' : self ? 'Falta alguém na outra ponta.' : `${who} segurou uma ponta. Falta a outra.`)
      break
    case 'thud':
      playAt('thud', at, 1.3)
      view.startle('coffin')
      hint(e.id === 'far' ? 'coffin-split' : 'coffin-tumble', { wait: 600 })
      break
    case 'stamp':
      playAt('stamp', place, 1.2)
      view.startle(e.id!)
      ui.toast(self ? 'Carimbado! Agora outra pessoa leva o papel.' : `${who} usou ${place?.label}. O próximo é de outra pessoa.`)
      break
    case 'denied':
      playAt('fire', place, 1.2)
      view.startle(e.id!)
      hint('stamp-denied', { wait: 700 })
      break
    case 'lit':
      playAt('matchstick', place, 1.1)
      break
    case 'puff':
      playAt('blow', at, 0.9)
      break
    case 'ghost':
      playAt(`${cast.oracle ?? 'ghost'}-${e.id}-${e.turn ?? 0}`, thing('ball'), 1.2)
      view.startle('ball')
      break
    case 'offended':
      sound.play('laugh', 0.6)
      ui.showToy({ t: 'show', k: 'offended' })
      hint('ghost-offended', { wait: 900 })
      break
    case 'step':
      sound.rise(e.turn ?? 1)
      view.startle(e.id!)
      break
    case 'misstep':
      sound.buzz()
      hint('wrong-step', { wait: 500 })
      break
    case 'letter':
      sound.tick()
      view.startle('board')
      break
    case 'cackle':
      sound.play('laugh', 0.8)
      ui.toast(`Saiu escrito ${e.text}.`)
      hint('wrong-board', { wait: 1200 })
      break
    case 'complaint':
      sound.buzz()
      if (ui.panelKind === 'plating') ui.shakeToy()
      hint('wrong-order', { wait: 400 })
      break
    case 'knock':
      playAt('knock-knock', place, 1.1)
      break
    case 'wrong-room':
      playAt('knock-knock', place, 1.1)
      hint('wrong-room', { who, wait: 800 })
      break
    case 'sign':
      playAt('sign', place)
      view.startle(e.id!)
      break
    case 'alarm':
      sound.play('alarm', 0.6)
      hint('angry-manager', { wait: 1400 })
      break
    case 'splash':
      sound.play('water', 0.8)
      if (ui.panelKind === 'washer') ui.closePanel()
      for (const o of world!.plot.objects) if (o.kind === 'washer') view.startle(o.id)
      hint('wrong-sock', { wait: 900 })
      break
    case 'pair':
      sound.open()
      if (ui.panelKind === 'washer' && (self || e.text === mine()?.name)) ui.closePanel()
      ui.toast(`${who} e ${e.text === mine()?.name ? 'você' : e.text} acharam um par de meias.`)
      break
    case 'hiss':
      playAt('static', place, 1.1)
      view.startle(e.id!)
      break
    case 'whistle':
      sound.play('steam-whistle', 0.7)
      view.startle('boiler')
      hint('boiler-whistled', { wait: 1300 })
      break
    case 'awake':
      playAt('yawn', place, 1.2)
      view.startle(e.id!)
      ui.toast(`${world!.cast.sleeper ?? 'O padrinho do'} ${e.id!.split('-')[1]} acordou.`)
      break
    case 'snore':
      playAt('snore', place, 1.2)
      hint('slept', { wait: 900 })
      break
    case 'snap':
      sound.play('photo', 0.9)
      view.startle('camera')
      ui.toast(`Foto número ${e.turn} no papel!`)
      break
    case 'blurry':
      sound.play('photo', 0.6)
      view.startle('camera')
      if (ui.panelKind === 'camera') ui.shakeToy()
      ui.toast(`Poses certas: ${e.text}.`)
      hint('shaky-photo', { wait: 700 })
      break
    case 'till':
      playAt('till', thing('till'), 1.1)
      view.startle('till')
      if (ui.panelKind === 'till') ui.shakeToy()
      hint('wrong-bill', { who, wait: 900 })
      break
    case 'call':
      playAt('ding', { ...liftDoor(), f: at.f }, 0.5)
      break
    case 'lift':
      if (ui.panelKind === 'elevator') ui.closePanel()
      playAt('elevator', { ...liftDoor(), f: at.f }, 1.1)
      break
    case 'ding':
      playAt('ding', { ...liftDoor(), f: at.f }, 1)
      break
    case 'overweight':
      sound.buzz()
      if (ui.panelKind === 'elevator') ui.closePanel()
      hint('elevator-weight', { wait: 500 })
      break
    case 'doorstop':
      sound.buzz()
      hint('elevator-doorstop', { who, wait: 500 })
      break
    case 'beam':
      sound.click()
      if (!self) ui.toast(`${who} está no holofote. Falta quem jogue a boia.`)
      break
    case 'toss':
      playAt('buoy-throw', by)
      break
    case 'plunk':
      playAt('buoy-splash', { ...at, f: DECK })
      if (me.f === DECK) ui.toast({ short: 'Faltou força.', long: 'Passou do ponto.', wide: 'Foi para o lado.' }[e.id ?? ''] ?? 'Caiu longe de todo mundo.')
      break
    case 'gripe': {
      if (me.f !== DECK) break
      const line = `gripe-${e.turn}`
      playAt('buoy-bonk', { ...at, f: DECK }, 0.8)
      setTimeout(() => playAt(line, { ...at, f: DECK }, 1.6), 250)
      ui.say(lines[line].text)
      break
    }
    case 'rescued':
      sound.open()
      view.startle('launcher')
      ui.toast(self ? 'Você pescou um boneco!' : `${who} pescou um boneco!`)
      break
    case 'bonk':
      playAt('buoy-bonk', at, 1.2)
      if (self) tumble(0.95)
      if (e.who) ui.toast(self ? 'Uma boia acertou você em cheio.' : `A boia acertou ${who} em cheio.`)
      break
    case 'squash':
      playAt('melon-squash', at, 1.2)
      if (self) tumble(1.7, heading)
      if (world!.plot.id === 'cheese') ui.toast(self ? 'O queijo passou por cima de você. Ele nem se desculpou.' : `O queijo passou por cima de ${who}.`)
      else hint('melon-squash', { who, wait: 1300 })
      break
    case 'thump':
      playAt('melon-thump', at, 0.8)
      break
    case 'burst':
      playAt('hull-burst', at, 1.3)
      hint('leak-burst', { wait: 700 })
      break
    case 'plug':
      playAt('plop', at, 0.7)
      if (self) ui.toast('Tapou! Fique em cima do buraco.')
      break
    case 'jet':
      playAt('water-jet', at, 1.2)
      if (self) tumble(1.2, heading)
      ui.toast(self ? 'Você saiu do buraco e levou um jato.' : `${who} saiu do buraco e levou um jato.`)
      break
    case 'skim':
      sound.play('rocks-pass', 0.7)
      ui.toast('Passou raspando!')
      break
    case 'wreck':
      sound.play('ship-crash', 1)
      view.startle('helm')
      if (ui.panelKind === 'helm') {
        ui.closePanel(false)
        input.setEnabled(playing())
      }
      if (!mine()?.closet && !mine()?.hide) tumble(1.3, [-1, 0]) // the ship stops, and everybody goes on
      hint('helm-crash', { who, wait: 1600 })
      break
    case 'mic':
      playAt('mic-pop', thing('diva'), 1.1)
      ui.toast(`${self ? 'Você' : who} pegou um microfone da diva!${e.turn === progress.puzzles.find((p) => p.id === 'statue')?.total ? '' : ' Ela tem outro.'}`)
      break
    case 'scream':
      playAt('diva-scream', thing('diva'), 1.2)
      view.startle('diva')
      if (self) {
        ui.closePanel(false)
        input.setEnabled(playing())
        tumble(1.1)
      }
      hint('statue-scream', { who, wait: 1300 })
      break
    case 'glass':
      playAt('glass-clink', thing('glass-tower'), 1)
      break
    case 'shatter':
      playAt('glass-break', thing('glass-tower'), 1)
      view.startle('glass-tower')
      ui.toast(self ? 'Longe demais: a taça nem encostou na torre.' : `${who} soltou longe demais.`)
      break
    case 'collapse':
      playAt('crystal', thing('glass-tower'), 1.2)
      hint('glasses-fell', { wait: 1500 })
      break
    case 'dazzle':
      playAt('dazzle', by, 0.9)
      if (self) ui.dazzle()
      hint('mirrors-dazzle', { who, wait: 900 })
      break
    case 'scorch':
      playAt('scorch', by, 1.1)
      if (self) tumble(1.2)
      ui.toast(self ? 'Você ficou tempo demais na frente da luz e saiu fumaça. Por uns segundos, ela passa por cima de você.' : `${who} ficou tempo demais na frente da luz e saiu fumaça.`)
      break
    case 'verse':
      sound.rise((e.turn ?? 0) + 1)
      break
    case 'sour':
      playAt('sour-note', thing('karaoke'), 1.1)
      view.startle('karaoke')
      if (ui.panelKind === 'karaoke') ui.shakeToy()
      break
    case 'booed':
      playAt('boo', thing('karaoke'), 1.2)
      view.startle('karaoke')
      if (ui.panelKind === 'karaoke') {
        ui.closePanel(false)
        input.setEnabled(playing())
      }
      hint('karaoke-booed', { who, wait: 1500 })
      break
    default:
      onCheeseEvent(e, who, self, at, place)
  }
}

/** Closes the phone for who talks and for who listens in. */
function hangUp() {
  if (ui.panelKind !== 'hotline') return
  ui.closePanel(false)
  input.setEnabled(playing())
}

/** What happens in the plot `cheese`. */
function onCheeseEvent(e: GameEvent, who: string, self: boolean, at: Spot, place?: Thing) {
  const { view } = world!
  const by = state?.players.find((p) => p.id === e.who)
  // An inspector and an owner speak near who called them, and everybody else hears it from afar.
  const speak = (line: string, wait: number) => setTimeout(() => {
    if (state?.phase !== 'playing') return
    playAt(line, at, 1.4)
    if (at.f === me.f && from(at).volume > 0.3) ui.say(lines[line].text)
  }, wait)
  switch (e.k) {
    case 'stash':
      Object.assign(surprise, { silly: e.turn ?? 0, cheese: false })
      view.startle(e.id!)
      playAt('box-open', at, 1.2)
      ui.toast(`${self ? 'Caixa errada' : `${who} errou de caixa`}: só havia ${silly[e.turn ?? 0].what}. O queijo trocou de lugar.`)
      break
    case 'cheese':
      surprise.cheese = true
      view.startle(e.id!)
      playAt('box-open', at, 1.2)
      sound.open()
      ui.toast(self ? 'Você achou um queijo!' : `${who} achou um queijo!`)
      break
    case 'peg':
      sound.spring()
      ui.toast(self ? 'O prendedor pulou do seu nariz. Agora é a vez de outra pessoa.' : `O prendedor pulou do nariz de ${who}. Outra pessoa pode pegar.`)
      break
    case 'gag':
      playAt('gag', at, 1.1)
      if (self) {
        tumble(1.1)
        ui.alert('Que fedor! Mais perto você não aguenta.')
      } else ui.toast(`${who} chegou perto demais do queijo.`)
      break
    case 'seized':
      playAt('bag-grab', at, 1.1)
      sound.open()
      ui.toast(`${self ? 'Você' : who} tirou uma mala proibida: ${contents[e.turn ?? 0].name}.`)
      break
    case 'outrage':
      playAt('bag-grab', at, 1.1)
      sound.buzz()
      view.startle('belt')
      ui.toast(`Essa podia embarcar! Quem é dono ${contents[e.turn ?? 0].whose} está reclamando, e a esteira parou.`)
      speak(`owner-${e.turn ?? 0}`, 500)
      break
    case 'smuggled':
      playAt('smuggled', at, 0.8)
      if (me.f === at.f) ui.toast('Passou uma mala proibida. Finjam que não viram.')
      break
    case 'claw':
      playAt('claw', at, 1.1)
      view.startle('crane-grab')
      if (e.turn) ui.toast('A garra pegou o queijo! Devagar até a escotilha.')
      else if (self && !pieces.get('hook')?.n) ui.toast('A garra pegou só ar. A marca vermelha mostra onde ela desce.')
      break
    case 'slip-wheel':
      playAt('cheese-drop', at, 1.3)
      ui.toast(e.who ? `${who} abriu a garra longe da escotilha, e o queijo rolou!` : 'Balançou demais: o queijo escapou da garra e rolou!')
      break
    case 'chute':
      playAt('chute-splash', at, 1.2)
      view.startle('chute')
      ui.toast('Queijo ao mar! Os peixes vão se lembrar de vocês.')
      break
    case 'radio':
      playAt('radio-static', at, 1.1)
      ui.toast(`${who} falou com a alfândega. O fiscal vai ligar de volta: fiquem atentos aos telefones.`)
      break
    case 'ringing': {
      const phone = place?.label.replace(/^o /, '') ?? 'telefone'
      if (self) ui.alert(`É para você! Atenda o ${phone}.`)
      else ui.toast(`O fiscal quer falar com ${who}, no ${phone}. Avisem!`)
      break
    }
    case 'stamped':
      hangUp()
      playAt('stamp', at, 1.2)
      ui.toast(self ? `Você disse: “${statement.text}”. Conte para todos!` : `${who} respondeu ao fiscal. Perguntem o quê!`)
      speak(`inspector-ok-${(e.turn ?? 0) % 4}`, 500)
      break
    case 'hangup':
      hangUp()
      playAt('hang-up', at, 1)
      if (!e.text) ui.toast(self ? 'A ligação caiu. O fiscal vai tentar com outra pessoa.' : `A ligação de ${who} caiu.`)
      break
    case 'unanswered':
      ui.toast(self ? 'Você não atendeu. O fiscal suspirou e ligou para outra pessoa.' : `${who} não atendeu. O fiscal vai ligar para outra pessoa.`)
      speak('inspector-late', 200)
      break
    case 'busted': {
      const [question, first, second] = (e.text ?? '').split('|')
      const low = (id?: number) => (id === you ? 'você' : nameOf(id))
      sound.buzz()
      ui.alert('Contradição!')
      ui.toast(`“${question}” ${nameOf(e.turn)} disse “${first}”, e ${low(e.who)} ${second === '…' ? 'não soube responder' : `disse “${second}”`}.`)
      speak(`inspector-no-${(e.turn ?? 0) % 3}`, 900)
      if (by) people.point(by.id)
      break
    }
    default:
      onIslandEvent(e, who, self, at)
  }
}

/** The pilot speaks on the radio, and the whole ship hears. */
function pilot(line: string, wait: number) {
  setTimeout(() => {
    if (!playing() && !ui.panelKind) return
    sound.narrate(line)
    ui.say(lines[line].text)
  }, wait)
}

/** The magnet of the island turned the legs of this person, or let go of them. */
function onSpin(turn: number) {
  if (turn && turn !== spun) {
    sound.play('magnet-turn', 0.7)
    ui.toast(spunBefore ? 'Virou de novo!' : 'O ímã da ilha virou suas pernas: cada direção leva para outro lado. Quem está na bússola sabe qual.')
    spunBefore = true
  }
  spun = turn
}

/** When this person was last told about sinking: once is enough for a while. */
let sankAt = -Infinity

/** What happens in the plot `island`. */
function onIslandEvent(e: GameEvent, who: string, self: boolean, at: Spot) {
  const { view } = world!
  const table = thing('map-table') ?? at
  switch (e.k) {
    case 'lay':
      playAt('map-lay', table, 1)
      ui.toast(`${self ? 'Você' : who} pôs um pedaço na mesa.`)
      break
    case 'wrong-map':
      if (ui.panelKind === 'map-table') ui.closePanel() // there is nothing left on it, and the joke is outside
      playAt('map-fly', at, 1.3)
      hint(`wrong-island-${e.turn ?? 0}`, { loud: true, wait: 600 })
      break
    case 'gull':
      playAt('gull-steal', at, 1.3)
      if (!self) ui.toast(`Uma gaivota roubou o pedaço de ${who} e largou por aí.`)
      break
    case 'sink':
      Object.assign(splash, { x: at.x, z: at.z, down: !!e.turn, plane: false })
      view.startle('sand')
      playAt(e.turn ? 'sand-sink' : 'sand-smooth', at, 1)
      if (self && performance.now() - sankAt > 15000) {
        sankAt = performance.now()
        ui.toast(e.turn ? 'Você parou, afundou e deixou uma marca.' : 'Você alisou a areia.')
      }
      break
    case 'misread':
      flyOver()
      pilot(`pilot-${e.turn ?? 0}`, 2300)
      if (e.text !== 'crab') break
      setTimeout(() => {
        playAt('crab-grab', by(e.who) ?? at, 1.2)
        if (!self) ui.toast(`Um caranguejo grudou no pé de ${who}.`)
      }, 1200)
      break
    case 'part':
      playAt('part-fit', at, 1.2)
      ui.toast(`${self ? 'Você' : who} encaixou uma peça no motor!`)
      break
    case 'zap':
      playAt('magnet-zap', at, 1.2)
      view.startle(e.id!)
      if (self) tumble(1)
      ui.toast(self ? 'Choque! A peça caiu no chão, e as direções viraram.' : `${who} encostou em um cano: a peça caiu, e as direções viraram.`)
      break
    case 'pulled':
      playAt('magnet-zap', at, 1.1)
      if (!self) ui.toast(`O ímã da ilha puxou de volta a peça de ${who}.`)
      break
    case 'heave':
      Object.assign(heave, { side: Math.sign(e.x ?? 0), left: HEAVE })
      sound.play('hull-heave', 0.9)
      ui.toast(`O navio balançou! Seguidos: ${e.turn ?? 0}.`)
      break
    case 'aground':
      sound.play('hull-settle', 0.9)
      Object.assign(heave, { side: Math.sign(e.x ?? 0), left: HEAVE / 3 })
      ui.toast(e.who ? `${self ? 'Você ficou' : `${who} ficou`} do lado errado, e o navio assentou. De novo!` : 'Pouca gente correu, e o navio assentou de novo.')
      break
    default:
      onHospitalEvent(e, who, self, at)
  }
}

/** What happens in the puzzles of the hospital. */
function onHospitalEvent(e: GameEvent, who: string, self: boolean, at: Spot) {
  if (e.k === 'blend-wrong') Object.assign(burst, { kind: e.id, until: performance.now() + 12_000 })
  tellHospital(e, {
    view: world!.view, who, self, you, at, thing: thing(e.id), near: at.f === me.f && Math.hypot(at.x - me.x, at.z - me.z) < 9, panel: ui.panelKind, nameOf, tumble,
    total: (puzzle) => progress.puzzles.find((p) => p.id === puzzle)?.total ?? 0,
    play: (name, loud) => playAt(name, at, loud),
    hint: (id, wait) => hint(id, { who, wait }),
    toast: (text) => ui.toast(text),
    alert: (text) => ui.alert(text),
    hop: (id) => id && people.hop(id),
    mime: onMime,
    tie(id, end, seconds, self) {
      people.tie(id, end, seconds)
      if (self) tied = seconds
    },
    leave: () => ui.closePanel(),
    shake: () => ui.shakeToy(),
    jolt: (kind, dx, dy) => ui.panelKind === 'dummy' && ui.joltToy(kind, dx, dy),
  })
}

/** This person is in front of the patient now, and the numbers are gestures. */
let acting = false
/** What the last gesture still does to the view: which one, and for how long. */
const gesture = { kind: -1, left: 0 }

function mime(n: number) {
  if (acting) connection?.send({ t: 'mime', turn: n })
}

function onMime(id: number, kind: number, self: boolean) {
  people.mime(id, kind)
  if (!self) return
  Object.assign(gesture, { kind, left: 0.7 })
  if (kind === 2) hop = 0.35
  if (kind === 5) tumble(0.9)
}

const by = (id?: number) => state?.players.find((p) => p.id === id)

/** The plane that reads the sand. */
function flyOver() {
  splash.plane = true
  world!.view.startle('sand')
  sound.play('plane-pass', 0.9)
}

/** The middle of the door of the lift, where its noises come from. */
function liftDoor() {
  const s = world!.plan.shaft ?? { x1: 0, x2: 0, z2: 0 }
  return { x: (s.x1 + s.x2) / 2, z: s.z2 }
}

/** The panels of a puzzle, when they do not have its name. */
const panelsOf: Record<string, string[]> = {
  light: ['fuse-box'], table: ['seating'], orchestra: ['gramophone', 'piano'],
  portrait: ['locket', 'easel'], ghost: ['ball', 'album'], dance: ['grimoire'], service: ['telephone', 'plating'], socks: ['washer'],
  'wake-up': ['key-rack'], photo: ['camera'], bill: ['till'], karaoke: ['prompter'], xray: ['scanner'], customs: ['hotline'],
  map: ['map-table'], sand: ['springboard'], magnet: ['compass'], refloat: ['tide'],
  scrawl: ['bottles'], shelves: ['crank'], surgery: ['dummy'],
  guinea: ['vials', 'vial-chart'], blend: ['microscope'], cotton: ['consult-desk', 'consult-file'],
}

function onSolved(id: string) {
  sound.open()
  holding = false
  if (ui.panelKind === id || panelsOf[id]?.includes(ui.panelKind)) ui.closePanel()
  if (id === 'light') sound.play('light-back', 0.9)
  if (id === 'clock') sound.play('cuckoo', 0.4)
  if (id === 'toast') sound.play('clink', 1)
  if (id === 'orchestra') ['cow', 'rooster', 'donkey'].forEach((b, i) => setTimeout(() => sound.play(`animal-${b}`, 0.5), i * 260)) // the whole orchestra
  if (id === 'sand') {
    flyOver()
    pilot('pilot-ok', 2300)
  }
  if (id === 'refloat') Object.assign(heave, { side: 1, left: HEAVE })
  // The butler waits for the pilot to finish.
  if (id === 'sand') setTimeout(() => state?.phase === 'playing' && hint(`solved-${id}`, { loud: playing() }), 7000)
  else hint(`solved-${id}`, { loud: true, wait: 1100 })
  if (told || !world!.plot.clues.some((c) => c.puzzle === id)) return
  told = true
  setTimeout(() => {
    if (!playing()) return
    ui.toast(lines['hint-clues'].text)
    sound.narrate('hint-clues', false)
  }, 1600)
}

// ---------- Actions ----------

function press() {
  const self = mine()
  if (!playing() || !self || state!.meeting) return
  if (self.closet) connection?.send({ t: 'bang' })
  else if (self.hide) connection?.send({ t: 'unhide' })
  else {
    pressing = true
    const goal = target ?? offer.recall(performance.now(), withinReach)
    if (goal) use(goal)
  }
}

function use(o: Thing) {
  if (refused(o)) return ui.toast(NO_ERRAND)
  report(performance.now()) // the server judges the reach by the last step it knows
  // The glass falls from where this screen shows it.
  if (o.kind === 'glass-tower') connection?.send({ t: 'stack', x: +hanging.toFixed(3) })
  else if (o.kind === 'belt' && aim.bag) connection?.send({ t: 'bag', turn: Number(aim.bag.slice(4)) })
  else if (o.kind === 'laugh-meter' && hospitalPuzzles.laughs(me, solved)) connection?.send({ t: 'laugh' })
  else if (o.kind === 'prank') connection?.send({ t: 'prank' })
  else connection?.send({ t: 'use', id: o.id })
  used = o
  if (isFirm(o)) {
    holding = true
    heldAt = performance.now()
  }
}

const NO_ERRAND = 'Sem tarefa, sem pista. Invente uma desculpa!'
/** The impostor only opens a clue after an errand. */
const refused = (o?: Thing) => o?.kind === 'clue' && !!saboteur && errand.task?.rights === 0

/** An object just passed is still good as long as the server would accept it. */
function withinReach(o: Thing) {
  const at = placeOf(o)
  return at.f === me.f && offered(o) && Math.hypot(at.x - me.x, at.z - me.z) < REACH + 0.15 && world!.plan.clear(me, at)
}

/** The server may end it first: the buoy goes by itself after a while, and nobody pumps from far away. */
function loosen() {
  if (!holding || !used || performance.now() - heldAt < 900) return // the answer takes a while to come
  const piece = pieces.get(used.id)
  if (used.kind === 'launcher' && !(piece && piece.n > 0 && piece.n <= 100)) holding = false
  if (used.kind === 'pump' && !piece?.x) holding = false
  if (used.kind === 'crane' && !piece) holding = false
  if (used.kind === 'prank' && !errand.task?.busy) holding = false
  if (used.kind === 'surgery-lamp' && (!hospitalPuzzles.lampOn(used.id, pieces) || Math.hypot(used.x - me.x, used.z - me.z) > REACH + 0.3)) holding = false
}

function release() {
  const firmly = pressing && isFirm(used)
  pressing = false
  if (holding || firmly) {
    report(performance.now()) // a throw goes where the person is looking now
    connection?.send({ t: 'release' })
  }
  holding = false
}

function drop() {
  const self = mine()
  if (playing() && self && held(self)) connection?.send({ t: 'drop' })
}

/** The server says no with the lights on, and the butler explains. */
function wearSheet() {
  if (playing() && linen) connection?.send({ t: 'sheet' })
}

/** What the person can drop now. */
function held(self: PlayerState) {
  if (self.closet || self.hide || state!.meeting) return ''
  const { carry } = world!.cast
  if (self.load) return carry?.load ?? 'isto'
  return self.peel ? 'a casca' : self.tray ? (carry?.tray?.name ?? 'a bandeja') : self.item ? (thing(self.item)?.label ?? 'isto') : ''
}

const ray = new THREE.Raycaster()

function point() {
  if (!playing() || !world) return
  ray.setFromCamera(new THREE.Vector2(0, 0), camera)
  const hit = ray.intersectObjects(world.view.visible, true)[0]
  if (!hit) return
  connection?.send({ t: 'point', x: hit.point.x, y: hit.point.y - me.f * STORY, z: hit.point.z, label: target?.label ?? '' })
}

const verbs: Record<Thing['kind'], (t: Thing) => string> = {
  book: (t) => (world?.view.wasRead(t.id) ? 'Reler o livro' : 'Ler o livro'),
  letter: (t) => `${world?.view.wasRead(t.id) ? 'Reler' : 'Ler'} ${t.label.replace(/^um /, 'o ').replace(/^uma /, 'a ')}`,
  mark: (t) => (world?.view.wasRead(t.id) ? 'Rever o rabisco' : 'Ver o rabisco'),
  picture: () => 'Ler o quadro',
  safe: () => (solved.has('safe') ? 'Ler o bilhete do cofre' : 'Abrir o cofre'),
  lever: () => 'Segurar a alavanca',
  clock: () => 'Mexer no relógio',
  'fuse-box': () => 'Mexer no quadro de luz',
  chest: () => (!solved.has('chest') ? 'Abrir a arca' : book.letter ? 'Revirar a arca' : 'Ler a carta da arca'),
  clue: (t) => `Pegar ${t.label}`,
  door: (t) => `Abrir ${t.label}`,
  'fruit-bowl': () => 'Comer uma banana',
  cauldron: () => {
    const item = thing(mine()?.item)
    if (item && world!.plot.puzzles.some((p) => p.id === 'soup')) return `Jogar ${item.label} na panela`
    return world!.plot.letter === 'cauldron' && book.voting && !book.letter ? 'Ler a carta do fundo' : `Provar ${world!.look.soup}`
  },
  seating: () => 'Arrumar os lugares',
  gramophone: () => 'Girar o gramofone',
  piano: () => 'Tocar o piano',
  tray: (t) => `Pegar ${t.label}`,
  'set-table': () => `Servir ${world!.cast.carry?.tray?.serving === 'cake' ? 'o bolo' : 'o brinde'}`,
  ingredient: (t) => `Pegar ${t.label}`,
  bell: () => 'Pegar o sino',
  hideout: (t) => `Esconder-se ${t.label}`,
  wardrobe: (t) => `Soltar ${state?.players.find((p) => p.closet === t.id)?.name}`,
  locket: (t) => `Abrir ${t.label}`,
  easel: () => 'Montar o retrato',
  animal: (t) => `Pegar ${t.label}`,
  coffin: (t) => `${mine()?.load ? 'Largar' : 'Segurar'} ${t.label}`,
  stamp: (t) => `Usar ${t.label}`,
  notary: () => 'Registrar o papel',
  candle: () => (pieces.has(target!.id) ? 'Atiçar a vela' : 'Acender a vela'),
  ball: (t) => `Falar com ${t.label}`,
  album: (t) => `Abrir ${t.label}`,
  grimoire: (t) => `Ler ${t.label}`,
  board: () => 'Pôr a mão no ponteiro',
  telephone: () => 'Atender o telefone',
  plating: () => 'Montar a bandeja',
  lodger: (t) => `${mine()?.tray ? 'Servir o' : 'Bater no'} ${t.id.split('-')[1]}`,
  sign: (t) => `${pieces.has(t.id) ? 'Tirar' : 'Pendurar'} a plaquinha`,
  buzzer: () => 'Chamar o gerente',
  washer: () => 'Abrir a máquina',
  boiler: () => 'Olhar o ponteiro',
  heater: (t) => `${pieces.has(t.id) ? 'Fechar' : 'Abrir'} o aquecedor`,
  'key-rack': () => 'Olhar o quadro de chaves',
  camera: () => 'Olhar pela câmera',
  till: () => 'Fechar a conta',
  elevator: (t) => (t.id.startsWith('elevator-car') ? 'Escolher o andar' : 'Chamar o elevador'),
  bier: () => '',
  pose: () => '',
  tile: () => '',
  ornament: () => '',
  bucket: () => '',
  searchlight: () => (onLight() ? 'Largar o holofote' : 'Pegar o holofote'),
  launcher: () => 'Jogar a boia: segure e solte',
  pump: () => 'Bombear: segure o botão',
  helm: () => 'Pegar o leme',
  melon: () => '',
  drain: () => '',
  hole: () => '',
  diva: () => 'Pegar o microfone',
  'glass-tower': () => (pieces.get('glass-last')?.n === you && state!.players.filter((p) => p.on).length > 1 ? 'A próxima taça é de outra pessoa' : 'Soltar a taça'),
  'stage-lamp': () => '',
  hatch: () => '',
  prompter: () => 'Ler a letra',
  karaoke: () => 'Cantar',
  stash: () => 'Abrir a caixa',
  belt: () => {
    const bag = pieces.get(aim.bag)
    return bag ? `Tirar a mala ${colors[bag.n].name}` : 'Ligar a esteira'
  },
  scanner: () => 'Olhar a tela',
  crane: (t) => (t.id in ways ? `Segurar e levar o gancho ${pointing(ways[t.id])}` : pieces.get('hook')?.n ? 'Abrir a garra' : 'Descer a garra'),
  chute: () => '',
  radio: () => 'Chamar a alfândega',
  torn: () => '',
  'map-table': () => 'Montar o mapa',
  sand: () => '',
  springboard: () => 'Subir no trampolim',
  compass: () => 'Ler a bússola',
  motor: () => (mine()?.item && !mine()!.item!.startsWith('torn-') ? 'Encaixar a peça' : 'Olhar o motor'),
  pipe: () => '',
  tide: () => 'Ler a maré',
  ram: () => (hospitalPuzzles.rider(pieces) === you ? 'Descer da maca' : 'Deitar na maca'),
  clutter: (t) => `Empurrar ${t.label}`,
  bottles: () => 'Escolher o remédio',
  crank: () => 'Girar a manivela',
  folder: (t) => `Pegar ${t.label}`,
  dummy: () => 'Operar o boneco',
  'surgery-lamp': (t) => `Segurar ${t.label}`,
  prank: () => 'Segure para aprontar',
  vials: () => 'Provar um frasco',
  'vial-chart': () => 'Preencher a ficha',
  hiccups: () => `Assustar ${nameOf(patientOf(pieces))}`,
  'scan-desk': () => 'Tirar a radiografia',
  dish: (t) => `Pôr o dedo n${t.label}`,
  microscope: () => 'Usar o microscópio',
  airlock: () => 'Começar a travessia',
  'airlock-lever': () => 'Trocar de porta',
  'quarantine-chair': (t) => `${pushing(t.id, you, pieces) ? 'Largar' : 'Empurrar'} ${t.label}`,
  'consult-desk': () => 'Sentar na cadeira',
  'consult-file': () => 'Ler a ficha',
  'tube-station': () => 'Mandar uma cápsula',
  'tube-switch': () => 'Virar a chave',
  'tube-bend': () => '',
  sleeper: () => 'Falar com o paciente',
  'night-door': () => 'Abrir a porta',
  mummy: () => 'Falar com a múmia',
  bandage: (t) => `${holderOf(t.id, pieces) === you ? 'Largar' : 'Pegar'} ${t.label}`,
  'ticket-machine': () => 'Pegar uma senha',
  'ticket-window': () => (ticket ? 'Entregar a senha' : 'Falar no guichê'),
  jelly: () => (sideOf(me) < 0 ? 'Subir na gelatina' : nextLanding(you, sideOf(me)) === undefined ? 'Pular' : 'Impulso!'),
  'jelly-key': () => '',
  'rubber-heart': () => {
    if (heartHolder(pieces) !== you) return 'Pegar o coração'
    const to = receiver(me, input.yaw, you, state!.players, (p) => world!.plan.clear(me, p))
    return to ? `Jogar para ${to.name}` : 'Vire para alguém e jogue'
  },
  'heart-dummy': () => (heartHolder(pieces) === you ? 'Pôr o coração no boneco' : 'Ver o boneco'),
  'laugh-meter': () => (hospitalPuzzles.laughs(me, solved) ? 'Rir' : 'Ligar o gerador'),
  hotline: (t) => `${calls(t.id) === you ? 'Atender' : calls(t.id) ? 'Escutar' : 'Pegar'} ${t.label}`,
}

/** An arrow for where a direction of the ship is, from where the person looks. */
function pointing([x, z]: [number, number]) {
  const [sin, cos] = [Math.sin(input.yaw), Math.cos(input.yaw)]
  const turn = Math.atan2(x * cos - z * sin, -x * sin - z * cos)
  return '↑↗→↘↓↙←↖'[(Math.round(turn / (Math.PI / 4)) + 8) % 8]
}

/** Who the inspector wants on this phone, or 0. */
const calls = (id: string) => pieces.get(id)?.x ?? 0

/** What to do with the button that is down, while the hand is busy. */
const busy: Partial<Record<Thing['kind'], string>> = { launcher: 'Solte para jogar', pump: 'Segure! Você está bombeando.', crane: 'Segure. Solte um pouco antes do ponto.', 'surgery-lamp': 'Segure! Sem você, fica escuro.', prank: 'Segure! E finja que não é nada.' }

/** This person has the searchlight. */
const onLight = () => pieces.get('searchlight')?.n === you

/** The wave does not take who has a hand on a puzzle, or a foot stuck in a hole. */
function braced() {
  if (ui.panelKind || holding || onLight()) return true
  for (const { id, n } of pieces.values()) {
    if (n !== 2 || !id.startsWith('hole-')) continue
    const at = thing(id)
    if (at && at.f === me.f && Math.hypot(at.x - me.x, at.z - me.z) <= FOOTHOLD) return true
  }
  return false
}

/** How strong the throw would be now. The same back and forth as strength(), in rescue.go. */
function strength() {
  const t = ((performance.now() - heldAt) / 1500) % 2
  return Math.min(t, 2 - t)
}

/** The puzzle of each piece: once it is solved, there is nothing else to do with it. */
const puzzleOf: Partial<Record<Thing['kind'], string>> = {
  locket: 'portrait', easel: 'portrait', animal: 'animal', coffin: 'coffin', stamp: 'registry', notary: 'registry', candle: 'candles', ball: 'ghost', album: 'ghost',
  grimoire: 'dance', board: 'board', telephone: 'service', plating: 'service', sign: 'bedrooms', buzzer: 'bedrooms', washer: 'socks', boiler: 'boiler', heater: 'boiler',
  'key-rack': 'wake-up', camera: 'photo', till: 'bill',
  searchlight: 'rescue', launcher: 'rescue', pump: 'leak', helm: 'helm',
  diva: 'statue', 'glass-tower': 'glasses', prompter: 'karaoke', karaoke: 'karaoke',
  'map-table': 'map', springboard: 'sand', compass: 'magnet', motor: 'magnet', tide: 'refloat',
  stash: 'scent', belt: 'xray', scanner: 'xray', crane: 'crane', radio: 'customs', hotline: 'customs',
  ram: 'ram', clutter: 'ram', bottles: 'scrawl', crank: 'shelves', folder: 'shelves', dummy: 'surgery', 'surgery-lamp': 'surgery',
  'vial-chart': 'guinea', hiccups: 'hiccups', 'scan-desk': 'hiccups', dish: 'blend', microscope: 'blend', airlock: 'quarantine', 'airlock-lever': 'quarantine', 'quarantine-chair': 'quarantine',
  'consult-desk': 'cotton', 'consult-file': 'cotton', 'tube-station': 'tube', 'tube-switch': 'tube', sleeper: 'sleepwalker', 'night-door': 'sleepwalker', mummy: 'mummy', bandage: 'mummy',
  'ticket-machine': 'ticket', 'ticket-window': 'ticket', jelly: 'jelly', 'rubber-heart': 'heart', 'heart-dummy': 'heart', 'laugh-meter': 'laughter',
}
const scenic = new Set<Thing['kind']>(['bier', 'pose', 'tile', 'ornament', 'bucket', 'melon', 'drain', 'hole', 'stage-lamp', 'hatch', 'chute', 'sand', 'pipe', 'tube-bend', 'jelly-key'])

const letterReady = (o: Thing) => o.id === world!.plot.letter && book.voting && !book.letter

function verbFor(o: Thing) {
  if ((puzzleOf[o.kind] || o.kind === 'set-table') && letterReady(o)) return `Ler a carta ${world!.cast.letter.from}`
  return world!.cast.verbs?.[o.kind] ?? verbs[o.kind](o)
}

/** Tells if it makes sense to offer this action now. */
function offered(o: Thing) {
  if (scenic.has(o.kind)) return false
  if (o.kind === 'prank') return true
  const puzzle = puzzleOf[o.kind]
  if (o.kind === 'launcher' && !holding && pieces.get(o.id)?.n) return false // somebody has it, or it is at sea
  if (o.kind === 'pump' && !holding && pieces.get(o.id)?.x) return false
  if (o.kind === 'crane' && !holding && pieces.has(o.id)) return false
  if (o.kind === 'belt' && !aim.bag && (pieces.get(o.id)?.n || [...pieces.keys()].some((id) => id.startsWith('bag-')))) return false // nothing within reach
  if (o.kind === 'night-door' && world!.plan.isOpen(o.id)) return false
  if (hospitalPuzzles.offers(o, me, pieces, you, solved, mine()) === false) return false
  if (puzzle) return !solved.has(puzzle) || letterReady(o)
  if (o.kind === 'lodger') return mine()?.tray ? solved.has('service') === false : world!.plot.puzzles.some((p) => p.id === 'wake-up') && !solved.has('wake-up')
  if (o.kind === 'elevator') {
    const { plan } = world!
    return o.id.startsWith('elevator-car') ? plan.aboard(me) && plan.liftAt === me.f : !state?.dark && plan.liftAt !== o.f
  }
  if (o.kind === 'wardrobe') return !!state?.players.some((p) => p.closet === o.id)
  if (o.kind === 'hideout') return !!state?.dark && !mine()?.sheet
  if (o.kind === 'door') return !world!.plan.isOpen(o.id)
  if (o.kind === 'clue') return book.clues.some((c) => c.id === o.id && c.out && !c.owner)
  if (o.kind === 'lever') return !solved.has('clock')
  if (o.kind === 'tray') return !solved.has('toast') && !state?.players.some((p) => p.tray)
  if (o.kind === 'set-table') return !!mine()?.tray || letterReady(o)
  if (o.kind === 'ingredient') return !inHand(o.id) && !progress.pot?.includes(o.id)
  return true
}

/** The bag on the belt that this person looks at, among the ones an arm gets to. The same as bagReach, in xray.go, and a bit less. */
function bagInSight() {
  const at = thing('belt')
  if (!at || at.f !== me.f) return
  let best: ThingState | undefined
  let bestFacing = 0.4
  for (const t of pieces.values()) {
    if (!t.id.startsWith('bag-') || Math.abs(t.x - me.x) > 1.4) continue
    const [dx, dz] = [t.x - me.x, at.z - me.z]
    const facing = -(dx * Math.sin(input.yaw) + dz * Math.cos(input.yaw)) / Math.hypot(dx, dz)
    if (facing > bestFacing) [best, bestFacing] = [t, facing]
  }
  return best
}

/** The object within reach that is closest to the middle of the view. */
function findTarget() {
  if (onLight() && !state!.dark) return thing('searchlight') // with both hands on it, wherever the eyes are
  if (hospitalPuzzles.rider(pieces) === you) return thing('ram') // there is nothing else to do lying down
  if (!state!.dark && hospitalPuzzles.laughs(me, solved)) return thing('laugh-meter') // whoever laughs looks at the others, and not at the machine
  const bag = bagInSight()
  const now = performance.now()
  if (bag) Object.assign(aim, { bag: bag.id, seen: now })
  else if (now - aim.seen > GRACE || !pieces.has(aim.bag)) aim.bag = '' // the belt runs, and a thumb takes a moment to land
  let best: Thing | undefined
  let bestScore = 0.5
  const [fx, fz] = [-Math.sin(input.yaw), -Math.cos(input.yaw)]
  for (const o of things().map(placeOf)) {
    if (o.f !== me.f || !offered(o)) continue
    const [dx, dz] = [o.x - me.x, o.z - me.z]
    const d = Math.hypot(dx, dz)
    if (d > REACH || !world!.plan.clear(me, o)) continue
    // Very close, the angle does not matter anymore.
    const facing = o.kind === 'belt' && bag ? ((bag.x - me.x) * fx + dz * fz) / Math.hypot(bag.x - me.x, dz) : d < 0.5 ? 0.8 : (dx * fx + dz * fz) / d
    let score = facing - d * 0.12 + hospitalPuzzles.eager(o, me, pieces, you, sneak.spotted)
    if (o.kind === 'animal') score += 0.25 // it does not wait
    if (o.kind === 'prank') score += 0.2 // nor does the errand
    if (o.kind === 'hideout') score += state!.hides.includes(o.id) ? 0.3 : -0.2 // in a blackout, an open shelter comes before everything
    if (state!.dark && (o.kind === 'fruit-bowl' || o.kind === 'cauldron')) score -= 0.3 // nobody wants a banana in the middle of the rush
    if (score > bestScore) {
      best = o
      bestScore = score
    }
  }
  return best
}

// ---------- Movement ----------

/** Falls to the floor. In a slip, the body still slides to where it was going. */
function tumble(seconds: number, along?: [number, number]) {
  stumble = fallFor = seconds
  slide = along && [...along]
}

/** The directions as the magnet left them. The same turns as the panel of the compass shows. */
function turned(w: { x: number; y: number; run: boolean }) {
  for (let i = 0; i < spun; i++) w = { x: w.y, y: -w.x, run: w.run }
  return w
}

function walk(dt: number) {
  // In the meeting, the head may turn, but nobody leaves the circle.
  const w = state!.meeting ? { x: 0, y: 0, run: false } : turned(input.walk())
  if (stumble > 0) {
    stumble = Math.max(0, stumble - dt)
    if (slide) {
      const push = 4.2 * (stumble / fallFor) ** 3 * dt
      me = world!.plan.slide({ x: me.x + slide[0] * push, z: me.z + slide[1] * push, f: me.f }, BODY)
    }
  }
  tied = Math.max(0, tied - dt)
  const pace = hospitalPuzzles.pace(pieces, you)
  const speed = stumble > 0 || tied > 0 ? 0 : Math.min(pace, w.run ? RUN : WALK)
  const [sin, cos] = [Math.sin(input.yaw), Math.cos(input.yaw)]
  const dx = (w.x * cos - w.y * sin) * speed * dt
  const dz = (-w.x * sin - w.y * cos) * speed * dt
  const moving = Math.hypot(dx, dz) > 0.0005
  const pushed = swell.push(dt, braced() ? undefined : state!.sea, me, BODY, world!.plan, { z: dz, moving, run: w.run })
  me = pushed.at
  if (pushed.fell && stumble <= 0) {
    tumble(1.5, heading)
    sound.flop()
  }
  if (moving) {
    heading = [dx / Math.hypot(dx, dz), dz / Math.hypot(dx, dz)]
    me = world!.plan.slide({ x: me.x + dx, z: me.z + dz, f: me.f }, BODY)
    const before = Math.floor(bob / Math.PI)
    bob += dt * (w.run ? 11 : 7.5)
    if (Math.floor(bob / Math.PI) !== before) {
      sound.step(w.run)
      if (mine()?.bell) sound.play('jingle', 0.45)
    }
  }

  me = ailment.carry(dt, me, input.yaw, moving && stumble <= 0, BODY, world!.plan)
  me = hospitalPuzzles.step(me, pieces, solved, BODY)

  running = w.run && moving && pace >= RUN
  const now = performance.now()
  if (now - sentAt >= 66) report(now)
}

/** Lying on the gurney, only the head moves. */
function lie() {
  const ram = pieces.get('ram')!
  me = { x: ram.x, z: ram.z, f: ram.f }
  running = false
  const now = performance.now()
  if (now - sentAt >= 66) report(now)
}

/** Tells the server where this person is, if anything changed. */
function report(now: number) {
  const msg = { t: 'move', x: +me.x.toFixed(3), z: +me.z.toFixed(3), yaw: +input.yaw.toFixed(3), run: running, fall: stumble > 0 }
  const key = JSON.stringify(msg)
  if (key === sent && now - sentAt < 1000) return
  sent = key
  sentAt = now
  connection?.send(msg)
}

// ---------- Frame by frame ----------

/** Where the gurney was in the frame before. */
let rolled = 0
/** How far the head is turned to the side in a fall. */
let roll = 0
const leaning = new THREE.Quaternion()
const along = new THREE.Vector3(1, 0, 0) // from the bow to the stern

function placeCamera(dt: number) {
  const self = mine()
  makeRoom(ui.covered())
  hop = Math.max(0, hop - dt)
  const leap = Math.sin((hop / 0.35) * Math.PI) * 0.3 // the hiccup
  let lookUp = 0
  if (state?.phase !== 'playing' || !self) {
    const stand = state?.phase === 'lobby' ? foyer!.stand : world!.look.lobby
    const [x, y, z] = stand.camera
    camera.position.set(x + Math.sin(performance.now() / 5000) * 0.25, y, z)
    camera.lookAt(...stand.look)
    me = { x, z, f: 0 }
    return
  }
  const { plan, look } = world!
  const spot = thing(self.closet || self.hide)
  if (spot) {
    const { yaw, y = 1.5, ahead = 0.12 } = look.nooks[spot.id]
    const range = self.closet ? 0.7 : 1.3
    input.yaw = Math.max(yaw - range, Math.min(yaw + range, input.yaw))
    me = { x: spot.x, z: spot.z, f: spot.f }
    eyeLevel = plan.height(me)
    camera.position.set(spot.x - Math.sin(yaw) * ahead, eyeLevel + y + leap * 0.4, spot.z - Math.cos(yaw) * ahead)
    roll = 0
  } else if (hospitalPuzzles.rider(pieces) === you) {
    // Face down on the gurney, with the door ahead.
    input.yaw = Math.max(Math.PI / 2 - 1.3, Math.min(Math.PI / 2 + 1.3, Math.atan2(Math.sin(input.yaw), Math.cos(input.yaw))))
    world!.view.cart('ram')!.getWorldPosition(camera.position)
    eyeLevel = plan.height(me)
    const speed = Math.min(1, Math.hypot(camera.position.x - rolled, 0) / Math.max(dt, 0.001) / 4)
    rolled = camera.position.x
    camera.position.x -= LYING.ahead
    camera.position.y += LYING.y + (swell.steady ? 0 : Math.sin(performance.now() / 23) * 0.012 * speed)
    roll *= 1 - Math.min(1, dt * 8)
  } else {
    const t = 1 - stumble / fallFor
    // In a slip, the feet go up, the person looks at the ceiling and only then gets up.
    const drop = stumble <= 0 ? 0 : slide ? Math.min(1, t * 7, (1 - t) * 3.2) : Math.sin(t * Math.PI)
    if (slide) lookUp = drop * 0.85
    const height = plan.height(me)
    eyeLevel += (height - eyeLevel) * (Math.abs(height - eyeLevel) > 1.5 ? 1 : Math.min(1, dt * 14))
    const up = inPlot('jelly') ? liftOf(you, me, pieces, dt) : 0
    camera.position.set(me.x, eyeLevel + EYE + up + Math.abs(Math.sin(bob)) * 0.045 + leap - drop * 1.05 - (patientIn(pieces) === you ? 0.12 : 0), me.z)
    roll += (drop * (slide ? 0.25 : 0.7) - roll) * Math.min(1, dt * 14)
  }
  camera.rotation.set(input.pitch + (1.25 - input.pitch) * lookUp, input.yaw, roll)
  // The person stays up straight, and the ship leans around them.
  if (look.sail) camera.quaternion.premultiply(leaning.setFromAxisAngle(along, -swell.angle))
  if (look.sail && heave.left > 0) {
    heave.left = Math.max(0, heave.left - dt)
    const t = 1 - heave.left / HEAVE
    if (!swell.steady) camera.quaternion.premultiply(leaning.setFromAxisAngle(along, -heave.side * Math.sin(t * Math.PI) * 0.15))
  }
  gesture.left = Math.max(0, gesture.left - dt)
  if (gesture.left && !swell.steady) {
    const t = 1 - gesture.left / 0.7
    if (gesture.kind === 4) camera.rotation.y += t * t * (3 - 2 * t) * Math.PI * 2
    if (gesture.kind === 3) camera.position.x += Math.sin(t * 40) * 0.02
    if (gesture.kind < 2) camera.rotation.x -= Math.sin(t * Math.PI) * 0.12
  }
  const { roll: lean, nod } = ailment.tilt(swell.steady)
  if (lean) camera.rotateZ(lean)
  if (nod) camera.rotateX(nod)
  const thin = self.shape === 'flat' && !swell.steady ? 0.42 : 1
  if (narrow !== thin) {
    narrow = Math.abs(narrow - thin) < 0.004 ? thin : narrow + (thin - narrow) * Math.min(1, dt * 6)
    squeeze(narrow)
  }
  crook(dt)
}

/** The floor of the plot that leans with the weight of the group. */
const crooked = { x: 0, z: 0 }
const across = new THREE.Vector3(0, 0, 1)
function crook(dt: number) {
  const area = world!.cast.crooked
  if (!area) return
  const lean = pieces.get('lean')
  const inside = lean && !swell.steady && me.f === area.f && me.x > area.x1 && me.x < area.x2 && me.z > area.z1 && me.z < area.z2
  const rate = Math.min(1, dt * 4)
  crooked.x += ((inside ? lean.x : 0) * CROOKED - crooked.x) * rate
  crooked.z += ((inside ? lean.z : 0) * CROOKED - crooked.z) * rate
  camera.quaternion.premultiply(leaning.setFromAxisAngle(across, crooked.x)).premultiply(leaning.setFromAxisAngle(along, -crooked.z))
}

/** The match has this puzzle. */
const inPlot = (puzzle: string) => !!world?.plot.puzzles.some((p) => p.id === puzzle)

/** The phone that rings now. */
function ringing() {
  for (const t of pieces.values()) if (t.n === 1 && t.id.startsWith('hotline-')) return thing(t.id)
}

/** What the diva is up to: the group plays by ear, and whoever has no sound reads the screen. */
let mood = 0
/** Where the gurney was, and how loud its wheels are. */
let wheels: number | undefined
let rolling = 0
function hearTheShow() {
  const on = state!.phase === 'playing' && !state!.dark && !state!.meeting // at the meeting, only people talk
  const loud = (id: string, range: number) => {
    const at = thing(id)
    if (!on || !at || at.f !== me.f) return { volume: 0, pan: 0 }
    const { pan } = from(at)
    return { volume: Math.max(0, 1 - Math.hypot(at.x - me.x, at.z - me.z) / range) ** 0.7, pan }
  }
  const now = solved.has('statue') ? 3 : (pieces.get('diva')?.n ?? 3)
  const she = loud('diva', 17)
  sound.hum('diva-sings', now === 0 ? she.volume * 0.8 : 0, she.pan)
  if (now !== mood && she.volume) {
    if (now === 1) sound.play('diva-note', 0.3 + she.volume * 0.7, she.pan)
    if (now === 2 && me.x < STAGE_LINE && me.x > STAGE_LINE - 12.5 && me.z < 7.2 && !ui.panelKind) ui.alert('Ela está olhando. Não se mexa!')
  }
  mood = now
  const singing = !!pieces.get('karaoke')?.n
  const band = ui.panelKind === 'prompter' ? { volume: 0.35, pan: 0 } : loud('karaoke', 20)
  sound.hum('karaoke-band', singing ? band.volume * 0.45 : 0, band.pan)
  sound.makeRoom(Math.max(singing ? band.volume : 0, now < 3 ? she.volume : 0))

  // The cheese is heard before it is seen: it has its own flies.
  sound.hum('flies', on && smell > 0 && !ui.panelKind ? [0, 0.05, 0.14, 0.32, 0.6][smell] : 0)
  const belt = loud('belt', 10)
  sound.hum('belt-hum', pieces.get('belt')?.n ? belt.volume * 0.35 : 0, belt.pan)
  const motor = loud('crane-grab', 14)
  sound.hum('crane-motor', Object.keys(ways).some((id) => pieces.has(id)) ? motor.volume * 0.4 : 0, motor.pan)
  const gurney = loud('ram', 18)
  const cart = pieces.get('ram')
  rolling += ((cart && wheels !== undefined ? Math.min(1, Math.abs(cart.x - wheels) * 4) : 0) - rolling) * 0.12
  wheels = cart?.x
  sound.hum('gurney-roll', gurney.volume * rolling, gurney.pan)
  const capsule = on ? nearestCapsule(me, pieces) : { volume: 0, x: 0, z: 0 }
  sound.hum('tube-whoosh', capsule.volume * 0.8, capsule.volume ? from({ ...capsule, f: me.f }).pan : 0)
  const asleep = pieces.get('sleeper')
  const snore = on && asleep && asleep.n !== 2 && asleep.f === me.f ? from(asleep, 12) : { volume: 0, pan: 0 }
  sound.hum('sleeper-snore', snore.volume * 0.6, snore.pan)
  const phone = ringing()
  const bell = phone ? from(phone, 34) : { volume: 0, pan: 0 }
  sound.hum('phone-ring', on && phone ? bell.volume * 0.75 : 0, bell.pan)
}

/** What a puzzle of the hospital puts in the hand of somebody. */
const gripOf = (id: number) => (heartHolder(pieces) === id ? 'rubber-heart' : inLine(id, pieces) && counterOf(pieces).stage !== IDLE ? 'ticket' : undefined)

people.grip = gripOf
people.merry = (id) => laughing(id, pieces) > 0
people.lift = (id, at, dt) => (inPlot('jelly') ? liftOf(id, at, pieces, dt) : 0)
voice.gas = (p) => gas(p, pieces, solved, performance.now())

/** The heart beats in the hand, faster and faster, and everybody around hears it. */
let throb = 0
function beatHeart(dt: number) {
  const h = heartOf(pieces)
  if (!h || !heartHolder(pieces) || state!.phase !== 'playing') {
    beating.size = 1
    return
  }
  const before = Math.floor(throb)
  throb += dt * pulse(h.panic)
  const part = throb % 1
  beating.size = 1 + Math.exp(-part * 5) * (0.14 + h.panic * 0.16)
  if (Math.floor(throb) !== before) playAt('heart-thump', h.who === you ? me : h, h.who === you ? 0.75 : 1)
}

/** Whoever laughs with the button has a laugh too. A microphone does its own. */
const laughed = new Map<number, number>()
function laughAloud(dt: number) {
  for (const p of state!.players) {
    const left = (laughed.get(p.id) ?? 0) - dt
    laughed.set(p.id, Math.max(0, left))
    if (left > 0 || !laughing(p.id, pieces) || voice.talking(p.id)) continue
    playAt(`laugh-${p.id % 3}`, p.id === you ? me : p, 0.8)
    laughed.set(p.id, 1.15 + Math.random() * 0.3)
  }
}

function drawKiller(dt: number) {
  const k = state!.phase === 'playing' ? state!.killer : null
  prowler.draw(dt, k, world!.plan, (f) => world!.view.sees(f))
  if (!k) {
    sound.footsteps(0, 0)
    return
  }
  const { volume, pan } = from(killerAt(), 13)
  sound.footsteps(k.fall || k.blind ? 0 : volume, pan)
}

/** The germ goes around whoever is ill, and in front of the eyes of this person. */
function drawGerms(dt: number) {
  const hosts = new Map<number, Host>()
  if (state!.phase === 'playing') {
    for (const p of state!.players) {
      if (!p.ill) continue
      const own = p.id === you
      const at = own ? (p.closet || p.hide ? undefined : { x: me.x, y: camera.position.y, z: me.z }) : people.head(p.id)
      if (at) hosts.set(p.id, { ...at, own, kind: p.ill })
    }
    const k = state!.killer
    if (k?.ill && world!.view.sees(k.f)) hosts.set(0, { x: prowler.at.x, y: prowler.height + 2.05, z: prowler.at.z, own: false, kind: k.ill })
  }
  germs.draw(dt, hosts, camera.position)
}

function floorName(f: number) {
  return world!.plan.house.floors.find((l) => l.f === f)!.name.toLowerCase()
}

const openHides = () => state!.hides.filter((id) => !state!.players.some((p) => p.hide === id)).map((id) => thing(id)!)
const roomOf = (id: string) => world!.look.nooks[id].room!

/** The butler shouts the rooms with a hiding place, from the closest to the farthest: first come, first served. */
function callShelters() {
  if (!playing() || !state!.dark) return
  const far = (o: Spot) => Math.hypot(o.x - me.x, o.z - me.z) + Math.abs(o.f - me.f) * 30
  const rooms = new Set(openHides().sort((a, b) => far(a) - far(b)).map((o) => roomOf(o.id)))
  const last = warned ? `run-${Math.floor(Math.random() * 3)}` : 'hint-no-place'
  if (!warned) ui.toast(lines[last].text)
  warned = true
  // With many rooms, the joke at the end would delay who has to run.
  sound.narrateAll(['hint-blackout', ...[...rooms].map((r) => `place-${r}`), ...(rooms.size < 4 ? [last] : [])])
}

function shelters(self: PlayerState): Shelter[] {
  if (!state!.dark || self.closet || self.hide || self.sheet || !openHides().length) return []
  const { plan, look } = world!
  return state!.hides.map((id) => {
    const o = thing(id)!
    const to = plan.toward(me, o)
    const d = Math.hypot(to.x - me.x, to.z - me.z)
    return {
      id,
      room: look.rooms[roomOf(id)],
      spot: shelterName(o).toLowerCase(),
      way: to.climb ? (to.climb > 0 ? 'suba a escada' : 'desça a escada') : `${Math.round(d)} m`,
      turn: input.yaw - Math.atan2(me.x - to.x, me.z - to.z),
      taken: nameTaken(id),
    }
  })
}

/** The way to the phone, for who the inspector is calling. */
function toThePhone(self: PlayerState): Shelter[] {
  const phone = ringing()
  if (!phone || state!.dark || state!.meeting || self.closet || self.hide || calls(phone.id) !== you) return []
  const to = world!.plan.toward(me, phone)
  return [{
    id: phone.id,
    room: title(phone.label.replace(/^o /, '')),
    spot: 'o fiscal espera',
    way: `${pieces.get(phone.id)!.z} s, ${to.climb ? (to.climb > 0 ? 'suba a escada' : 'desça a escada') : `${Math.round(Math.hypot(to.x - me.x, to.z - me.z))} m`}`,
    turn: input.yaw - Math.atan2(me.x - to.x, me.z - to.z),
    taken: '',
  }]
}

const nameTaken = (id: string) => state!.players.find((p) => p.hide === id)?.name ?? ''

function advice(self: PlayerState, coming: number) {
  if (self.closet) return 'Preso no armário. Chame alguém para abrir.'
  if (self.hide) return sniffed ? 'Ele está cheirando você. Segure o riso!' : 'Quietinho. Ele não olha aqui dentro, mas ouve quem ri.'
  if (self.sheet) return sniffed ? 'Ele está cheirando o lençol. Segure o riso!' : 'Você é um móvel. Não corra, não encoste nele e não ria.'
  if (!state!.dark || openHides().length) return '' // the arrows already tell where to go
  return coming ? 'Lotou! Fique longe e fora da vista dele.' : 'Fique fora da vista dele até a luz voltar.'
}

/** Measures the laughter of whoever is hidden, and tells the server when it goes over the limit. */
function listen(dt: number, self: PlayerState) {
  if (!state!.killer?.sniff) sniffed = false
  const hushed = hospitalPuzzles.hushed(me, pieces, you, solved) && !state!.dark && !state!.meeting && !self.closet
  const level = self.hide || self.sheet || hushed ? voice.noise(dt) : undefined
  const now = performance.now()
  const water = me.f === HOLD && pieces.get('pump')
  const patient = patientOf(pieces)
  const end = endOf(you, pieces)
  const sneaking = sneak.update(dt, patient !== you && !state!.dark && !state!.meeting && !self.closet ? state!.players.find((p) => p.id === patient) : undefined, me, world!.plan)
  ui.setStench(smell > 0 && !state!.dark && !state!.meeting ? [0, 0.12, 0.32, 0.62, 1][smell] : 0)
  // Under the sheet the hands are free, and what they do has a bar too. It only gives way while he is sniffing.
  const busyHands = self.sheet && !sniffed && (self.load || self.tray || holding && (used?.kind === 'launcher' || used?.kind === 'pump'))
  const landing = inPlot('jelly') && !solved.has('jelly') && sideOf(me) >= 0 ? nextLanding(you, sideOf(me)) : undefined
  const laughs = !state!.dark && !state!.meeting && hospitalPuzzles.laughs(me, solved)
  if (laughs) ui.setGauge(['Ria! O ponteiro desce', 'Ria olhando para alguém', 'Gás do riso'][laughing(you, pieces)], meterOf(pieces).needle / MARKS)
  else if (level !== undefined && !busyHands) ui.setMeter('Seu barulho', level)
  else if (holding && used?.kind === 'launcher') ui.setGauge('Força', strength())
  else if (holding && used?.kind === 'prank') ui.setGauge(world!.look.pranks[errand.task?.prank ?? '']?.doing ?? '', errand.part)
  else if (sneaking) ui.setGauge(sneaking.name, sneaking.level)
  else if (water) ui.setGauge('Água', water.n / 100)
  else if (end) ui.setGauge('Volta na coluna', turnDone(end))
  else if (heartHolder(pieces) === you) ui.setGauge('Pânico do coração', heartOf(pieces)!.panic)
  else if (landing !== undefined) ui.setGauge(landing > PUSH ? 'Espere…' : 'Agora!', Math.max(0, 1 - landing / 1.2))
  else if (smell && !state!.dark && !state!.meeting && !self.hide && !self.closet) ui.setGauge(['Nariz tampado', '', 'Um cheirinho', 'Cheiro forte', 'Fedor', 'Socorro!'][smell + 1], Math.max(0, smell / 4))
  else {
    // A full bar is when it falls.
    const { carry } = world!.cast
    if (self.load) ui.setMeter(title(carry?.load ?? 'a carga'), (pieces.get('coffin')?.n ?? 0) / 70)
    else ui.setMeter(title(carry?.tray?.name ?? 'a bandeja'), self.tray ? (self.sway ?? 0) / 0.7 : undefined)
  }
  if (level === undefined || (!state!.killer && !hushed) || !voice.gaveAway || now - noiseAt < 700) return
  noiseAt = now
  connection?.send({ t: 'noise' })
}

function drawHud(self: PlayerState) {
  const s = state!
  target = self.closet || self.hide || s.meeting ? undefined : findTarget()
  // What has to be held only counts with the finger still on it.
  if (offer.show(target, performance.now()) && (!isFirm(target) || pressing)) use(target!)
  ui.updateMeeting(s.meeting, s.players, you)
  let action = target ? verbFor(target) : ''
  if (holding && used && busy[used.kind]) action = busy[used.kind]!
  if (self.closet) action = 'Bater na porta'
  if (self.hide) action = 'Sair do esconderijo'
  if (refused(target)) ui.setAction(NO_ERRAND, 'Pista')
  else ui.setAction(action)
  ui.setErrand(s.meeting ? undefined : errandCard(self))
  const coming = Math.ceil(s.coming)
  if (coming && coming !== counted) sound.play('beat', 0.2 + 0.8 * (1 - s.coming / 10) ** 2) // each beat louder than the one before
  counted = coming
  ui.countdown(coming)
  ui.setHeld(held(self))
  ui.setLinen(self.closet || self.hide || s.meeting ? 0 : linen, s.dark)
  ui.setVeil(!!self.sheet, Math.sin(bob))
  ui.setIll(self.ill, ailment.lids, burst.kind === self.ill && performance.now() < burst.until)
  acting = !ui.panelKind && !s.meeting && !s.dark && !solved.has('cotton') && onStage(me, pieces, self)
  ui.setMimes(acting)
  ui.setCotton(patientIn(pieces) === you)
  ui.setTicket(ticket && !solved.has('ticket') ? { n: ticket, ...counterOf(pieces) } : undefined)
  ui.setCrossing(me.f === 2 ? crossing(pieces, s.players, you) : undefined)
  const hideouts = shelters(self)
  ui.updateShelters(hideouts.length ? hideouts : toThePhone(self))
  const { sea } = s
  ui.setSwell(sea && !self.closet && !self.hide ? { tilting: sea.tilting, turn: input.yaw + (sea.side > 0 ? Math.PI : 0) } : undefined)
  ui.updateHud({
    left: s.left,
    paused: s.paused,
    urgent: advice(self, coming),
    players: s.players.map((p) => ({ ...p, talking: voice.talking(p.id), place: p.f === me.f ? '' : floorName(p.f) })),
    you,
    hunter: prowler.hunter,
    isOpen: (door) => world!.plan.isOpen(door),
    closet: !!self.closet,
    hidden: !!self.hide,
  })
  if (ui.panelKind === 'clock') ui.updateClock(s.hands, s.lever && s.lever !== you ? nameOf(s.lever) : '')
  if (ui.panelKind === 'piano') ui.updatePiano(s.disc ? nameOf(s.disc) : '')
}

/** Only for whoever is building the game: the published page is built without it. */
const meter = import.meta.env.MODE !== 'published' && new URLSearchParams(location.search).has('fps') ? new Meter(renderer) : null

function drawLobby(dt: number) {
  swell.update(dt)
  ailment.update(dt, '', input, true)
  if (foyer!.update(dt, venues.pick, people.present)) sound.play('photo', 0.35)
  placeCamera(dt)
  people.draw(dt, 'lobby', you, foyer!.stand.seats, () => true)
  pointers.draw(dt)
  voice.place(state!.players, me, input.yaw, false)
  sound.plug(false)
  torch.intensity = 5
  draw()
}

let last = performance.now()
function frame(now: number) {
  requestAnimationFrame(frame)
  meter?.begin(now)
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  if (!state) return
  if (state.phase === 'lobby') {
    drawLobby(dt)
    meter?.end()
    return
  }
  if (!world) return
  const self = mine()
  world.plan.ride(dt, pieces.get('elevator'))
  if (state.phase === 'playing' && self) {
    const riding = hospitalPuzzles.rider(pieces) === you
    if (riding) lie()
    else if (!self.closet && !self.hide) walk(dt)
    drawHud(self)
    listen(dt, self)
    layItems()
  }
  swell.update(dt, state.sea)
  ailment.update(dt, state.phase === 'playing' && !self?.closet ? (self?.ill ?? '') : '', input, !!ui.panelKind || !!state.meeting)
  placeCamera(dt)
  const { view, plan, look, hides, pranks } = world
  look.sail?.(dt, swell, camera.position)
  view.update(dt, {
    me, dark: state.dark, lever: state.lever !== 0, hands: state.hands, done: solved, doors: progress.doors, disc: !!state.disc, tray: state.players.some((p) => p.tray),
    loads: state.players.filter((p) => p.load).length, things: pieces, lift: { at: plan.cabin, open: plan.liftAt }, ground: (p) => plan.height(p) })
  ui.tickToy(dt, state.things ?? [], state.players)
  const cart = view.cart('ram')
  people.aboard = cart && hospitalPuzzles.rider(pieces) ? { id: hospitalPuzzles.rider(pieces), on: cart, feet: LYING.feet, top: LYING.top } : undefined
  people.bracelet = (id) => braceletOf(id, pieces)
  people.patient = state.phase === 'playing' ? patientIn(pieces) : 0
  sound.plug(people.patient === you)
  bounceAll(dt)
  beatHeart(dt)
  laughAloud(dt)
  world.scrawl.update(dt, pieces.get('footprints'))
  people.draw(dt, state.phase, you, look.lobby.seats, (f) => view.sees(f), plan, look)
  drawKiller(dt)
  const { gloom } = view
  gloom?.follow(prowler.killer, prowler.height, prowler.killer.visible && prowler.hunter?.f === me.f)
  gloom?.shade(people.bodies)
  if (look.catching) drawGerms(dt)
  hearTheShow()
  peels.draw(state.phase === 'playing' ? state.peels : [], plan, (f) => view.sees(f))
  hands.draw(dt, state.phase === 'playing' && self && !self.closet && !self.hide ? { ...self, item: gripOf(you) ?? self.item } : emptyHands)
  sound.rattle(state.phase === 'playing' && self?.tray && menu.serving !== 'cake' ? (self.sway ?? 0) : 0)
  hides.draw(dt, state, me)
  errand.tick(dt, state.paused || !!state.meeting || state.phase !== 'playing')
  pranks.draw(dt, state.pranks ?? [], errand, me.f, (f) => view.sees(f), book.voting ? finds.find((o) => o.id === 'bell') : undefined)
  pointers.draw(dt)
  voice.place(state.players, me, input.yaw, state.phase === 'playing', people.patient === you)
  torch.intensity = (state.phase === 'playing' ? (state.dark ? 9 + Math.sin(now / 60) : 11) : 5) * (gloom?.dusk.torch[state.dark ? 0 : 1] ?? 1)
  draw()
  meter?.end()
}
requestAnimationFrame(frame)

ui.home(invited())
if (inApp) void attend(goBack)
const loaded = load()
