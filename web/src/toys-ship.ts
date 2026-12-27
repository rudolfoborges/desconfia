import { contents } from './bags'
import { button, el } from './dom'
import { isTouch } from './input'
import type { ToyCard, ToyTools } from './toys'
import type { Toy } from './types'

// The panels of the puzzles of the ship. The rules are in the server; the title and the text come from the plot.

type Builder = (tools: ToyTools, size: number, names: string[]) => ToyCard

export const live = (cls: string) => {
  const p = el('p', cls)
  p.setAttribute('aria-live', 'polite')
  return p
}

/** A bar that empties by itself between two messages of the server. */
export function fuse() {
  const fill = el('b')
  const bar = el('div', 'fuse', fill)
  let [left, whole] = [0, 1]
  return {
    bar,
    set(seconds: number, of = seconds) {
      ;[left, whole] = [seconds, Math.max(0.1, of)]
    },
    get left() {
      return left
    },
    tick(dt: number) {
      left = Math.max(0, left - dt)
      fill.style.transform = `scaleX(${Math.min(1, left / whole)})`
      bar.classList.toggle('short', left < 2)
    },
  }
}

/** The verse, with whatever goes in its hole. */
function filled(text: string, hole: HTMLElement) {
  const [before, after = ''] = text.split('_')
  return [before, hole, after]
}

/** What this person last told the inspector, to tell the others. */
export const statement = { text: '' }

const NS = 'http://www.w3.org/2000/svg'
/** A bag as the x-ray sees it: the outline and what is inside. */
function xrayed(what: number) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 140 120')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', contents[what].name)
  const shape = (d: string, cls: string, at = '') => {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', d)
    p.setAttribute('class', cls)
    if (at) p.setAttribute('transform', at)
    svg.append(p)
  }
  shape('M14 22h112q8 0 8 8v78q0 8-8 8H14q-8 0-8-8V30q0-8 8-8zM52 22V10q0-4 4-4h28q4 0 4 4v12', 'case')
  shape(contents[what].path, 'inside', 'translate(28 27) scale(0.84)')
  return svg
}
/** The ends of the belt and how fast it goes: beltFrom, beltTo and beltSpeed, in xray.go. */
const [BELT_FROM, BELT_TO, BELT_SPEED] = [26.35, 22.25, 0.42]

const beat = (line: number) => 6 - 0.2 * Math.max(0, line) // songBeat and songHurry, in karaoke.go

export const shipCards = {
  karaoke(tools) {
    const [name, status, verse] = [el('strong', 'song'), live('status'), live('verse')]
    const [lines, tomatoes] = [el('ol', 'stretches ten'), el('div', 'tomatoes')]
    const bar = fuse()
    const words = Array.from({ length: 4 }, (_, i) => button('', 'word', () => {
      tools.tap()
      tools.send({ t: 'sing', turn: i })
    }))
    const card = el('div', 'card toy', tools.side([], name, lines, tomatoes, status), el('div', 'pad song-pad', verse, bar.bar, el('div', 'words', ...words)))
    card.addEventListener('keydown', (e) => {
      const i = Number(/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1]) - 1
      if (i >= 0 && !e.repeat && !words[i].disabled) words[i].click()
    })
    let shown = ''
    return {
      card,
      show({ nums = [], names = [], text = '' }) {
        const [line, total, left, wrong, patience, verdict] = nums
        name.textContent = text
        bar.set(left / 10, line < 0 ? 4 : beat(line))
        lines.replaceChildren(...Array.from({ length: total }, (_, i) => el('li', i < line ? 'done' : i === line ? 'now' : '')))
        tomatoes.replaceChildren(...Array.from({ length: patience + 1 }, (_, i) => el('i', i < wrong ? 'thrown' : '')))
        tomatoes.setAttribute('aria-label', `${wrong} erros. A plateia perdoa ${patience}.`)
        status.textContent = line < 0 ? 'Respire. Já vai começar!' : verdict === 2 ? 'Não era isso. Continue sorrindo!' : `A plateia ainda perdoa ${patience - wrong}.`
        verse.replaceChildren(...(names.length ? filled(names[0], el('u', '', '?')) : ['♪ ♪ ♪']))
        words.forEach((b, i) => {
          b.disabled = !names[i + 1]
          b.replaceChildren(isTouch ? '' : el('kbd', '', String(i + 1)), names[i + 1] ?? '')
        })
        const key = `${line}:${wrong}`
        if (key !== shown && line > 0 && verdict) verse.animate([{ background: verdict === 1 ? '#2f8f6a' : '#b23350' }, { background: 'transparent' }], { duration: 600 })
        shown = key
      },
      tick: (dt) => bar.tick(dt),
    }
  },

  prompter(tools) {
    const [name, status, now, next] = [el('strong', 'song'), live('status'), live('verse big'), el('p', 'verse next')]
    const lines = el('ol', 'stretches ten')
    const bar = fuse()
    return {
      card: el('div', 'card toy', tools.side([], name, lines, status), el('div', 'pad song-pad', now, bar.bar, next)),
      show({ nums = [], names = [], text = '' }) {
        const [line, total, left] = nums
        const empty = line === -2
        name.textContent = text
        lines.replaceChildren(...Array.from({ length: total }, (_, i) => el('li', i < line ? 'done' : i === line ? 'now' : '')))
        bar.set(left / 10, line < 0 ? 4 : beat(line))
        bar.bar.hidden = empty
        status.textContent = empty ? 'O palco está vazio. Chamem alguém para cantar.' : line < 0 ? 'Vai começar! Esta é a primeira frase.' : 'Grite a palavra em destaque.'
        now.replaceChildren(...(names.length ? filled(names[0], el('mark', '', names[1])) : ['Ninguém no palco.']))
        next.replaceChildren(...(names.length > 2 ? ['Depois: ', ...filled(names[2], el('b', '', names[3]))] : []))
      },
      tick: (dt) => bar.tick(dt),
    }
  },

  scanner(tools) {
    const [status, count] = [live('status'), el('strong', 'song')]
    const glass = el('div', 'scan')
    glass.setAttribute('role', 'group')
    glass.setAttribute('aria-label', 'As malas na esteira, da entrada para a saída')
    const bags = new Map<number, { node: HTMLElement; x: number }>()
    let halt = 0
    const place = () => {
      for (const b of bags.values()) b.node.style.left = `${((BELT_FROM - b.x) / (BELT_FROM - BELT_TO)) * 100}%`
    }
    return {
      card: el('div', 'card toy', tools.side([], count, status), el('div', 'pad scan-pad', glass, el('p', 'scan-ends', el('span', '', 'Entram'), el('span', '', 'Vão embora')))),
      show({ nums = [] }) {
        const [caught, need, stop, ...rest] = nums
        halt = stop / 10
        count.textContent = `Proibidas: ${caught} de ${need}`
        status.textContent = halt ? 'Essa podia passar! A esteira parou para ouvir a reclamação.' : 'Diga em voz alta o que vem na mala.'
        glass.classList.toggle('halted', halt > 0)
        const now = new Set<number>()
        for (let i = 0; i + 2 < rest.length; i += 3) {
          const [n, what, x] = [rest[i], rest[i + 1], rest[i + 2] / 100]
          now.add(n)
          const b = bags.get(n)
          if (b) b.x = x
          else {
            const node = el('i', 'scanned', el('b', '', contents[what].name))
            node.prepend(xrayed(what))
            glass.append(node)
            bags.set(n, { node, x })
          }
        }
        for (const [n, b] of bags) {
          if (now.has(n)) continue
          b.node.remove()
          bags.delete(n)
        }
        place()
      },
      tick(dt) {
        if (halt > 0) return void (halt = Math.max(0, halt - dt))
        for (const b of bags.values()) b.x -= BELT_SPEED * dt
        place()
      },
    }
  },

  hotline(tools) {
    const [status, question] = [live('status'), live('verse big')]
    const steps = el('ol', 'stretches ten')
    const bar = fuse()
    const options = Array.from({ length: 4 }, (_, i) => button('', 'word', () => {
      tools.tap()
      statement.text = options[i].dataset.text ?? ''
      for (const b of options) b.disabled = true
      tools.send({ t: 'answer', turn: i })
    }))
    const card = el('div', 'card toy', tools.side([], steps, status), el('div', 'pad song-pad', question, bar.bar, el('div', 'words', ...options)))
    card.addEventListener('keydown', (e) => {
      const i = Number(/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1]) - 1
      if (i >= 0 && !e.repeat && !options[i].disabled) options[i].click()
    })
    return {
      card,
      show({ nums = [], names = [], text = '' }) {
        const [step, total, left, again] = nums
        steps.replaceChildren(...Array.from({ length: total }, (_, i) => el('li', i < step ? 'done' : i === step ? 'now' : '')))
        steps.setAttribute('aria-label', `Ligação ${step + 1} de ${total}`)
        bar.set(left / 10, again ? 8 : 10) // callRecall and callThink, in customs.go
        question.textContent = `“${text}”`
        status.textContent = again ? 'Ele já perguntou isso a outra pessoa. Respondam a mesma coisa!' : 'Pergunta nova: invente e conte para todos.'
        card.classList.toggle('checking', !!again)
        options.forEach((b, i) => {
          b.disabled = !names[i]
          b.dataset.text = names[i] ?? ''
          b.replaceChildren(isTouch ? '' : el('kbd', '', String(i + 1)), names[i] ?? '')
        })
      },
      tick: (dt) => bar.tick(dt),
    }
  },
} satisfies Partial<Record<Toy, Builder>>
