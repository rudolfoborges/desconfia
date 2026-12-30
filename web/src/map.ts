import { characterOf } from './characters'
import { button, el } from './dom'
import { isTouch } from './input'
import type { Place } from './scenarios'
import type { Box, Floor, House, PlayerState, Spot } from './types'

// The map: a small one in the corner, only with the floor of the person, and a big one with the whole house. The killer shows up while he is in the house. During the countdown, only the noise tells where he comes from.

export type Marked = PlayerState & { talking: boolean }

/** The killer loose in the house, with the edge of what he sees. When he sees nobody, the edge is empty. */
export interface Hunter extends Spot {
  fall: boolean
  edge: { x: number; z: number }[]
}

const css = getComputedStyle(document.documentElement)
const ink = (name: string) => css.getPropertyValue(name).trim()
const TAU = Math.PI * 2

/** The outline of the marker, the same as in the list of names. */
const gem = [[0.5, 0], [1, 0.4], [0.78, 1], [0.18, 0.92], [0, 0.34]]

/** The head of the killer: the top and the brim of the hat, and the beaked mask. */
const hat = [[[0.27, 0], [0.73, 0], [0.78, 0.36], [0.22, 0.36]], [[0, 0.34], [1, 0.34], [0.8, 0.5], [0.2, 0.5]]]
const beak = [[0.26, 0.46], [0.74, 0.46], [0.7, 0.66], [0.5, 1.08], [0.3, 0.66]]
const danger = '#ff5a3c'
/** The warning that he is on another floor, in the corner of the small map. */
const tag = { w: 50, h: 34 }

function shape(c: CanvasRenderingContext2D, x: number, y: number, size: number, points: number[][]) {
  c.beginPath()
  for (const [px, py] of points) c.lineTo(x + (px - 0.5) * size, y + (py - 0.5) * size)
  c.closePath()
}

/** A piece of the house on the screen: x and y are where the start of the floor lands. */
interface Sheet {
  floor: Floor
  x: number
  y: number
}

/** A drawing of the house on a canvas. The background is only made again when a door opens or the size changes. */
class Drawing {
  readonly canvas = el('canvas')
  private under = document.createElement('canvas')
  private key = ''
  private at = 0

  constructor(private house: House, private places: Place[], private big: boolean) {}

  draw(sheets: Sheet[], unit: number, width: number, height: number, players: Marked[], you: number, hunter: Hunter | undefined, isOpen: (door: string) => boolean) {
    const now = performance.now()
    if (now - this.at < 60) return // 16 times a second are enough, and the phone is grateful
    this.at = now
    const dpr = Math.min(devicePixelRatio, 2)
    const open = this.house.boxes.filter((b) => b.id && isOpen(b.id)).map((b) => b.id)
    const key = [width, height, dpr, sheets.map((s) => s.floor.f), open].join()
    if (key !== this.key) {
      this.key = key
      for (const c of [this.canvas, this.under]) [c.width, c.height] = [Math.round(width * dpr), Math.round(height * dpr)]
      Object.assign(this.canvas.style, { width: `${width}px`, height: `${height}px` })
      const c = this.under.getContext('2d')!
      c.scale(dpr, dpr)
      for (const s of sheets) this.plan(c, s, unit, isOpen)
    }
    const c = this.canvas.getContext('2d')!
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, this.canvas.width, this.canvas.height)
    c.drawImage(this.under, 0, 0)
    c.scale(dpr, dpr)
    const at = (o: Spot) => {
      const s = sheets.find((s) => s.floor.f === o.f)
      return s && { x: s.x + (o.x - s.floor.x1) * unit, y: s.y + (o.z - s.floor.z1) * unit }
    }
    const prowl = hunter && at(hunter)
    if (hunter && prowl) this.sight(c, prowl, hunter, unit)
    const seen = players.filter((p) => p.on || p.closet).flatMap((p) => {
      const spot = at(p)
      return spot ? [{ p, ...spot }] : []
    })
    seen.sort((a, b) => Number(a.p.id === you) - Number(b.p.id === you)) // this person goes on top
    for (const { p, x, y } of seen) this.mark(c, p, x, y, p.id === you, now / 1000)
    if (hunter && prowl) this.head(c, prowl.x, prowl.y, hunter.fall, now / 1000)
    else if (hunter) {
      const self = seen.find(({ p }) => p.id === you)
      this.elsewhere(c, self && self.x < width / 2 ? width - tag.w : 0, hunter.f > sheets[0].floor.f, now / 1000)
    }
    if (!this.big) return
    const labels = seen.map(({ p, x, y }) => ({ text: p.id === you ? 'Você' : p.name, x, y, color: p.closet ? '#ffb3a3' : ink('--bone') }))
    if (prowl) labels.push({ text: 'Assassino', ...prowl, color: danger })
    this.names(c, labels)
  }

  /** The floor he is seeing: whoever steps there gets caught. */
  private sight(c: CanvasRenderingContext2D, { x, y }: { x: number; y: number }, h: Hunter, unit: number) {
    if (!h.edge.length) return
    c.fillStyle = 'rgb(255 90 60 / 0.42)'
    c.beginPath()
    c.moveTo(x, y)
    for (const e of h.edge) c.lineTo(x + (e.x - h.x) * unit, y + (e.z - h.z) * unit)
    c.closePath()
    c.fill()
  }

  private head(c: CanvasRenderingContext2D, x: number, y: number, fallen: boolean, time: number) {
    const size = this.big ? 24 : 17
    c.lineWidth = this.big ? 2.5 : 2
    this.ring(c, x, y, size * (0.6 + (time % 1) * 0.7), `rgb(255 90 60 / ${1 - (time % 1)})`)
    c.save()
    c.translate(x, y)
    if (fallen) c.rotate(Math.PI / 2)
    c.lineJoin = 'round'
    c.lineWidth = this.big ? 5 : 4
    c.strokeStyle = danger
    for (const part of [...hat, beak]) {
      shape(c, 0, 0, size, part)
      c.stroke()
    }
    c.fillStyle = ink('--bone')
    shape(c, 0, 0, size, beak)
    c.fill()
    c.fillStyle = '#2f5a3c'
    for (const part of hat) {
      shape(c, 0, 0, size, part)
      c.fill()
    }
    c.fillStyle = ink('--night')
    for (const side of [-1, 1]) c.fillRect((side * 0.12 - 0.07) * size, 0.04 * size, 0.14 * size, 0.15 * size)
    c.restore()
  }

  /** He is on another floor: the head goes to the corner farthest from the person, with an arrow up or down. */
  private elsewhere(c: CanvasRenderingContext2D, left: number, above: boolean, time: number) {
    const [x, y] = [left + 17, tag.h / 2]
    c.fillStyle = 'rgb(29 20 38 / 0.85)'
    c.fillRect(left, 0, tag.w, tag.h)
    this.head(c, x, y, false, time)
    c.fillStyle = danger
    shape(c, x + 22, y, 14, above ? [[0.5, 0], [1, 0.9], [0, 0.9]] : [[0, 0.1], [1, 0.1], [0.5, 1]])
    c.fill()
  }

  private plan(c: CanvasRenderingContext2D, { floor, x, y }: Sheet, unit: number, isOpen: (door: string) => boolean) {
    const rect = (b: { x1: number; z1: number; x2: number; z2: number }, least = 0) => {
      const [w, h] = [Math.max(least, (b.x2 - b.x1) * unit), Math.max(least, (b.z2 - b.z1) * unit)]
      c.fillRect(x + ((b.x1 + b.x2) / 2 - floor.x1) * unit - w / 2, y + ((b.z1 + b.z2) / 2 - floor.z1) * unit - h / 2, w, h)
    }
    const boxes = this.house.boxes.filter((b) => b.f === floor.f && b.y === 0)
    c.fillStyle = '#463056'
    rect(floor)
    c.fillStyle = 'rgb(241 230 207 / 0.13)'
    for (const b of boxes) if (!isWall(b) && b.kind !== 'door' && b.kind !== 'elevator-door' && !(b.id && isOpen(b.id))) rect(b)
    c.fillStyle = '#8fd0e8'
    for (const b of boxes) if (b.kind === 'elevator-door') rect(b, this.big ? 5 : 3)
    for (const s of this.house.stairs) {
      if (s.f !== floor.f && s.f + 1 !== floor.f) continue
      c.fillStyle = 'rgb(241 230 207 / 0.5)'
      const [long, steps] = [s.dx ? s.x2 - s.x1 : s.z2 - s.z1, 8]
      for (let i = 0; i < steps; i++) {
        const t = ((i + 0.25) * long) / steps
        rect(s.dx ? { ...s, x1: s.x1 + t, x2: s.x1 + t + long / steps / 2 } : { ...s, z1: s.z1 + t, z2: s.z1 + t + long / steps / 2 })
      }
    }
    c.fillStyle = '#cbb9c9'
    for (const b of boxes) if (isWall(b)) rect(b, this.big ? 2 : 1.4)
    c.fillStyle = ink('--mustard')
    for (const b of boxes) if (b.kind === 'door' && b.id && !isOpen(b.id)) rect(b, this.big ? 5 : 3.5)
    if (!this.big) return
    c.textAlign = 'left'
    c.fillStyle = ink('--mustard')
    c.font = `400 ${titleSize}px ${ink('--display')}`
    c.fillText(floor.name, x, y - 8)
    c.textAlign = 'center'
    c.fillStyle = 'rgb(241 230 207 / 0.62)'
    c.font = `600 ${Math.max(11, Math.min(15, unit * 0.85))}px ${ink('--body')}`
    for (const p of this.places) if (p.f === floor.f) c.fillText(p.name, x + (p.x - floor.x1) * unit, y + (p.z - floor.z1) * unit + 4)
  }

  private mark(c: CanvasRenderingContext2D, p: Marked, x: number, y: number, self: boolean, time: number) {
    const size = this.big ? 15 : 10
    const { tint } = characterOf(p.character)
    c.lineJoin = 'round'
    c.lineWidth = this.big ? 2.5 : 2
    if (p.bell) this.ring(c, x, y, size * (0.6 + (time % 1) * 0.9), `rgb(234 177 60 / ${1 - (time % 1)})`)
    if (p.closet) { // behind bars and blinking, for the group to see from afar
      const s = size * 1.35
      const blink = Math.floor(time * 2.5) % 2 === 0
      c.fillStyle = blink ? '#ff8d78' : ink('--wine')
      c.fillRect(x - s / 2 - 1.5, y - s / 2 - 1.5, s + 3, s + 3)
      c.fillStyle = tint
      c.fillRect(x - s / 2, y - s / 2, s, s)
      c.fillStyle = ink('--night')
      for (const i of [0.2, 0.5, 0.8]) c.fillRect(x - s / 2 + s * i - s * 0.07, y - s / 2, s * 0.14, s)
    } else {
      c.globalAlpha = p.hide ? 0.5 : 1
      c.fillStyle = tint
      c.strokeStyle = self ? ink('--bone') : ink('--night')
      if (self) { // an arrow, to where the person looks
        c.save()
        c.translate(x, y)
        c.rotate(-p.yaw)
        shape(c, 0, 0, size * 1.35, [[0.5, 0], [0.95, 1], [0.5, 0.76], [0.05, 1]])
        c.restore()
      } else shape(c, x, y, size, gem)
      c.stroke()
      c.fill()
      c.globalAlpha = 1
    }
    if (p.talking) {
      c.strokeStyle = ink('--mustard')
      for (const r of [0.85, 1.25]) {
        c.beginPath()
        c.arc(x, y, size * r, -0.7, 0.7)
        c.stroke()
        c.beginPath()
        c.arc(x, y, size * r, Math.PI - 0.7, Math.PI + 0.7)
        c.stroke()
      }
    }
  }

  private ring(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
    c.strokeStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.stroke()
  }

  /** The names on the big map. Whoever is right against somebody goes down one line. */
  private names(c: CanvasRenderingContext2D, labels: { text: string; x: number; y: number; color: string }[]) {
    const line = 15
    const used: { x: number; y: number; w: number }[] = []
    c.font = `700 13px ${ink('--body')}`
    c.textAlign = 'left'
    c.lineWidth = 3.5
    c.strokeStyle = ink('--night')
    for (const { text, x, y, color } of labels.sort((a, b) => a.y - b.y)) {
      const w = c.measureText(text).width
      const right = x + 14 + w < this.canvas.width / Math.min(devicePixelRatio, 2)
      const spot = { x: right ? x + 14 : x - 14 - w, y: y + 4, w }
      for (const u of used) if (spot.x < u.x + u.w && u.x < spot.x + w && Math.abs(spot.y - u.y) < line) spot.y = u.y + line
      used.push(spot)
      c.strokeText(text, spot.x, spot.y)
      c.fillStyle = color
      c.fillText(text, spot.x, spot.y)
    }
  }
}

const titleSize = Math.min(innerWidth, innerHeight) < 500 ? 17 : 24

const isWall = (b: Box) => b.kind === 'wall' || b.kind === 'bulwark'

export class HouseMap {
  /** The one in the corner: a touch opens the big one. */
  readonly corner = button('', 'minimap', () => this.toggle())
  private small?: Drawing
  private large?: Drawing
  private side = el('div', 'atlas-side')
  private house?: House

  constructor(private toggle: () => void) {
    this.corner.setAttribute('aria-label', 'Abrir o mapa da casa')
  }

  setHouse(house: House, places: Place[]) {
    this.house = house
    this.small = new Drawing(house, places, false)
    this.large = new Drawing(house, places, true)
    this.corner.replaceChildren(isTouch ? '' : el('kbd', '', 'M'), this.small.canvas)
  }

  /** The panel with the whole house. */
  card(...buttons: HTMLElement[]) {
    const key = (cls: string, text: string) => el('li', cls, text)
    this.side.replaceChildren(
      el('h2', '', 'Mapa da casa'),
      el('ul', 'legend', key('me', 'Você'), key('jailed', 'Preso no armário'), key('hidden', 'Escondido'), key('shut', 'Porta trancada'), key('killer', 'O que o assassino vê')),
      el('p', 'small', 'O assassino só aparece aqui depois que entra. Avisar antes seria educado demais.'), ...buttons)
    return el('div', 'card atlas', this.large!.canvas, this.side)
  }

  update(players: Marked[], you: number, hunter: Hunter | undefined, isOpen: (door: string) => boolean, open: boolean) {
    const self = players.find((p) => p.id === you)
    if (!this.house || !self) return
    const { floors } = this.house
    const wide = Math.max(...floors.map((f) => f.x2 - f.x1))
    const tall = Math.max(...floors.map((f) => f.z2 - f.z1))
    const floor = floors.find((f) => f.f === self.f)
    if (floor) {
      const width = innerHeight < 430 || innerWidth < 430 ? 116 : 188
      const unit = (width - 8) / wide
      const height = Math.round(tall * unit + 8)
      // All the floors on the same scale, each one in the middle of its space.
      const sheet = { floor, x: (width - (floor.x2 - floor.x1) * unit) / 2, y: (height - (floor.z2 - floor.z1) * unit) / 2 }
      this.small!.draw([sheet], unit, width, height, players, you, hunter, isOpen)
    }
    if (open) this.atlas(floors, players, you, hunter, isOpen)
  }

  /** The floors in two columns, from top to bottom: the bigger ones on one side, the smaller ones on the other. */
  private atlas(floors: Floor[], players: Marked[], you: number, hunter: Hunter | undefined, isOpen: (door: string) => boolean) {
    const size = (f: Floor) => (f.x2 - f.x1) * (f.z2 - f.z1)
    const half = Math.ceil(floors.length / 2)
    const bySize = [...floors].sort((a, b) => size(b) - size(a))
    const columns = [bySize.slice(0, half), bySize.slice(half)].filter((c) => c.length).map((c) => c.sort((a, b) => b.f - a.f))
    const widths = columns.map((c) => Math.max(...c.map((f) => f.x2 - f.x1)))
    const heights = columns.map((c) => c.reduce((sum, f) => sum + f.z2 - f.z1, 0))
    const [title, gap] = [titleSize + 14, 22]
    const standing = innerWidth < innerHeight
    const room = { w: Math.min(980, innerWidth * (standing ? 0.86 : 0.92) - (standing ? 0 : 250)) - gap, h: innerHeight * (standing ? 0.55 : 0.88) - 30 }
    const unit = Math.min((room.w - gap) / widths.reduce((a, b) => a + b), ...columns.map((c, i) => (room.h - c.length * title) / heights[i]))
    const sheets: Sheet[] = []
    let x = 4
    columns.forEach((column, i) => {
      let y = 0
      for (const floor of column) {
        y += title
        sheets.push({ floor, x, y })
        y += (floor.z2 - floor.z1) * unit
      }
      x += widths[i] * unit + gap
    })
    this.large!.draw(sheets, unit, Math.round(x - gap + 4), Math.round(Math.max(...columns.map((c, i) => c.length * title + heights[i] * unit)) + 4), players, you, hunter, isOpen)
  }
}
