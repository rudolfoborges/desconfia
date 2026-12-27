import { el, button } from './dom'
import { fuse, live } from './toys-ship'
import type { ToyCard, ToyTools } from './toys'
import type { Toy } from './types'

// The panels of A ilha que não está no mapa. The rules are in the server; the title and the text come from the plot.

type Builder = (tools: ToyTools, size: number, names: string[]) => ToyCard

/** The sand, in the plan of the ship: sandPit, in sand.go. */
const PIT = { x1: 11.4, z1: 4.3, x2: 16.8, z2: 7.7 }
const DECK = 2

/** Where each direction goes after a quarter of a turn. */
const ways = [
  { name: 'Frente', arrow: '↑' },
  { name: 'Direita', arrow: '→' },
  { name: 'Trás', arrow: '↓' },
  { name: 'Esquerda', arrow: '←' },
]

/** The same as in magnet.go and refloat.go. */
const [TURN_EVERY, TURN_WARN] = [11, 3]

export const islandCards = {
  'map-table'(tools) {
    const status = live('status')
    const row = el('ol', 'map-slots')
    let shown: string[] = []
    return {
      card: el('div', 'card toy', tools.side(['torn'], status), el('div', 'pad map-pad', row, el('p', 'small', 'Lugar vazio: põe o pedaço que está na sua mão. Lugar cheio: pega o pedaço de volta, se a mão estiver vazia.'))),
      show({ names = [] }) {
        const laid = names.filter(Boolean).length
        status.textContent = `${laid} de ${names.length} pedaços na mesa.`
        // Only what changed is drawn again: a finger may be on one of the others.
        names.forEach((name, i) => {
          if (shown[i] === name) return
          const b = button('', name ? 'taken' : '', () => {
            tools.tap()
            tools.send({ t: 'lay', turn: i })
          })
          b.append(el('strong', '', String(i + 1)), name ? el('small', '', 'de', el('span', 'who', name)) : el('small', '', 'vazio'))
          b.setAttribute('aria-label', name ? `Lugar ${i + 1}, com um pedaço que ${name} pôs. Pegar.` : `Lugar ${i + 1}, vazio. Pôr o meu pedaço.`)
          const place = el('li', '', b)
          if (row.children[i]) row.children[i].replaceWith(place)
          else row.append(place)
        })
        while (row.children.length > names.length) row.lastElementChild!.remove()
        shown = [...names]
      },
    }
  },

  springboard(tools) {
    const [status, count] = [live('status'), el('strong', 'song')]
    const grid = el('div', 'sand-grid')
    const people = el('div', 'sand-people')
    const field = el('div', 'sand-field', grid, people)
    field.setAttribute('role', 'group')
    field.setAttribute('aria-label', 'A areia, vista do trampolim')
    const dots = new Map<number, HTMLElement>()
    let crabbed = 0
    return {
      card: el('div', 'card toy', tools.side([], count, status), el('div', 'pad sand-pad', field, el('p', 'small sand-key', el('i', 'cell want'), 'falta marcar', el('i', 'cell want down'), 'marcado', el('i', 'cell down'), 'marca errada'))),
      show({ nums = [] }) {
        const [cols, rows, wrong, limit, crab, ...cells] = nums
        crabbed = crab
        const want = cells.filter((c) => c & 1).length
        const got = cells.filter((c) => c === 3).length
        count.textContent = `Marcas certas: ${got} de ${want}`
        status.textContent = wrong && got === want ? `Está tudo marcado, mas há ${wrong} ${wrong > 1 ? 'marcas erradas' : 'marca errada'}. Parem em cima para alisar a areia.`
          : wrong ? `Marcas erradas: ${wrong}. Com mais de ${limit}, o avião lê outra coisa. Parar em cima de uma alisa a areia.` : 'Digam por onde andar e onde parar. Quem para no lugar errado também marca.'
        grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`
        // The springboard looks to +z: the bow is on the right, and the far side is on top.
        grid.replaceChildren(...Array.from({ length: cols * rows }, (_, i) => cells[cols * rows - 1 - i]).map((c) => el('i', `cell${c & 1 ? ' want' : ''}${c & 2 ? ' down' : ''}`)))
      },
      tick(_dt, _things, players) {
        const here = new Set<number>()
        for (const p of players) {
          if (p.f !== DECK || p.hide || p.closet || p.sheet || p.x < PIT.x1 - 1.2 || p.x > PIT.x2 + 1.2 || p.z < PIT.z1 - 0.2 || p.z > PIT.z2 + 1.2) continue
          here.add(p.id)
          let d = dots.get(p.id)
          if (!d) {
            d = el('b', 'walker', el('i', 'nose'), el('span', '', p.name))
            dots.set(p.id, d)
            people.append(d)
          }
          d.style.left = `${((PIT.x2 - p.x) / (PIT.x2 - PIT.x1)) * 100}%`
          d.style.top = `${((PIT.z2 - p.z) / (PIT.z2 - PIT.z1)) * 100}%`
          ;(d.firstElementChild as HTMLElement).style.rotate = `${Math.PI - p.yaw}rad`
          d.classList.toggle('crabbed', p.id === crabbed)
        }
        for (const [id, d] of dots) {
          if (here.has(id)) continue
          d.remove()
          dots.delete(id)
        }
      },
    }
  },

  compass(tools) {
    const [status, count] = [live('status'), el('strong', 'song')]
    const list = el('ul', 'turned')
    const next = el('p', 'verse next')
    const bar = fuse()
    const swap = (turn: number) => ways.map((w, i) => ({ from: w, to: ways[(i + turn) % 4] }))
    return {
      card: el('div', 'card toy', tools.side([], count, status), el('div', 'pad song-pad', list, bar.bar, next)),
      show({ nums = [] }) {
        const [turn, coming, left, every, got, need] = nums
        count.textContent = `Peças no motor: ${got} de ${need}`
        status.textContent = coming ? 'Vai virar! Quem está com uma peça, pare.' : 'Diga a quem anda o que cada direção virou.'
        bar.set(left / 10, every / 10 || TURN_EVERY)
        list.replaceChildren(...swap(turn).map(({ from, to }) => el('li', '', el('span', '', from.name), el('b', '', `${to.arrow} ${to.name}`))))
        list.classList.toggle('going', !!coming)
        next.replaceChildren(...(coming ? ['Depois: frente vira ', el('b', '', ways[coming].name.toLowerCase()), '.'] : [`A próxima aparece ${TURN_WARN} segundos antes.`]))
      },
      tick: (dt) => bar.tick(dt),
    }
  },

  tide(tools) {
    const [status, crew] = [live('status'), el('p', 'verse next')]
    const marks = el('ol', 'stretches')
    const [port, starboard] = [el('b', 'flank red', el('span', '', '◀'), 'Vermelho'), el('b', 'flank green', 'Verde', el('span', '', '▶'))]
    const call = live('tide-call')
    const bar = fuse()
    return {
      card: el('div', 'card toy', tools.side([], marks, status), el('div', 'pad song-pad', call, el('div', 'flanks', port, el('i', 'hull'), starboard), bar.bar, crew)),
      show({ nums = [] }) {
        const [done, need, side, left, whole, inside, outside] = nums
        marks.replaceChildren(...Array.from({ length: need }, (_, i) => el('li', i < done ? 'done' : i === done ? 'now' : '')))
        marks.setAttribute('aria-label', `${done} de ${need} balanços`)
        status.textContent = done ? `${done} de ${need} seguidos. Se um falhar, volta do zero.` : 'Grite o lado para todos correrem juntos.'
        call.textContent = side > 0 ? 'Todos para o vermelho!' : side < 0 ? 'Todos para o verde!' : 'Esperem a maré…'
        port.classList.toggle('on', side > 0)
        starboard.classList.toggle('on', side < 0)
        bar.set(side ? left / 10 : 0, whole / 10)
        crew.textContent = side ? `No lugar: ${inside}. Fora do lugar: ${outside}.` : ' '
      },
      tick: (dt) => bar.tick(dt),
    }
  },
} satisfies Partial<Record<Toy, Builder>>
