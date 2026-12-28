import { button, el, shape } from './dom'
import { complaints, gestureIcon, gestures, gesturesOf } from './gestures'
import { vialLabels, vialTints } from './hospital-guinea'
import { illnesses } from './outbreak'
import { live } from './toys-ship'
import type { ToyCard, ToyTools } from './toys'
import type { Toy } from './types'

// The panels of the puzzles of the hospital. The rules are in the server; the title and the text come from the plot.

type Builder = (tools: ToyTools, size: number, names: string[]) => ToyCard

const progress = (list: HTMLElement, done: number, need: number, what: string) => {
  list.replaceChildren(...Array.from({ length: need }, (_, i) => el('li', i < done ? 'done' : i === done ? 'now' : '')))
  list.setAttribute('aria-label', `${done} de ${need} ${what}`)
}

/** What each aisle of the archive starts with. The same as the last names in shelves.go. */
const initials = ['A', 'D', 'G', 'M', 'S']

/** What the dummy has swallowed, drawn around 0,0 in the units of the body. */
const swallowed: Record<string, [d: string, fill: string][]> = {
  duck: [['M-4 1q0 4 4.5 4t4.5-4q0-2-2-2h-3l-2 1z', '#eab13c'], ['M-3.4 .4a2.4 2.4 0 1 1 .1 0z', '#eab13c'], ['M-6.4-2.4l2-.8v1.8z', '#d8602f'], ['M-3.9-2.6h.9v.9h-.9z', '#20141f']],
  phone: [['M-2.6-4.4h5.2v8.8h-5.2z', '#20141f'], ['M-2-3.5h4v6h-4z', '#8fe0c0'], ['M-.6 3h1.2v.9h-1.2z', '#f1e6cf']],
  snack: [['M0-5q4.6 5 3.6 7.6t-3.6 2.4-3.6-2.4 3.6-7.6z', '#c9822f'], ['M-1.6 1l1-.6M1 2.6l.9-.8M.2-1.6l.8.6', '#8a5220']],
  dentures: [['M-5-1q5-4 10 0v1.6h-10zM-5 1.4h10q-5 4.6-10 1z', '#d9607a'], ['M-3.8-.4h1.4v1.4h-1.4zM-1.8-.6h1.6v1.6h-1.6zM.4-.6h1.6v1.6h-1.6zM2.6-.4h1.4v1.4h-1.4z', '#fffdf2']],
  key: [['M-5.4 0a2.4 2.4 0 1 1 4.6 1h5.6v2h-1.4v-1h-1.2v1h-1.2v-1h-1.8a2.4 2.4 0 0 1-4.6-2z', '#eab13c'], ['M-3.8-.6h1.2v1.2h-1.2z', '#5b2a3a']],
  whistle: [['M-1.6-2.4h6.6v2.2h-3a3.4 3.4 0 1 1-3.6-2.2z', '#a8b4bc'], ['M-1.8 1.4a1 1 0 1 1 .1 0z', '#20141f']],
}

const hex = (tint: number) => `#${tint.toString(16).padStart(6, '0')}`

/** A vial with its number, and what is written on it. */
function vial(i: number, label: number, pick: () => void) {
  const b = button('', 'vial', pick)
  b.style.setProperty('--tint', hex(vialTints[i]))
  const name = vialLabels[label]
  b.setAttribute('aria-label', `Frasco ${i + 1}: ${name ?? 'sem rótulo'}`)
  b.append(el('i', '', String(i + 1)), el('small', name ? '' : 'blank', name ?? 'Sem rótulo'))
  return b
}

/** The three simple germs, by their bits in blend.go, and what paint makes of them. */
const germKinds = ['jelly', 'sneeze', 'echo']
const colours: Record<number, string> = { 3: 'laranja', 5: 'roxo', 6: 'verde', 7: 'marrom, com todas as cores' }

export const hospitalCards = {
  vials(tools) {
    const status = live('status')
    const rack = el('div', 'vials')
    return {
      card: el('div', 'card toy', tools.side([], status), el('div', 'pad vial-pad', rack)),
      show({ nums = [] }) {
        status.textContent = nums.some((n) => n >= 0) ? 'O que está escrito é palpite, até a ficha inteira bater.' : 'Avise os outros antes: alguém precisa estar olhando.'
        rack.replaceChildren(...nums.map((label, i) => vial(i, label, () => {
          tools.tap()
          tools.send({ t: 'sip', turn: i })
        })))
      },
    }
  },

  'vial-chart'(tools) {
    const [status, rack, names] = [live('status'), el('div', 'vials'), el('div', 'labels')]
    const check = button('Conferir', 'primary', () => tools.send({ t: 'check' }))
    let [picked, labels] = [0, [] as number[]]
    const paint = () => {
      rack.replaceChildren(...labels.map((label, i) => {
        const b = vial(i, label, () => {
          tools.tap()
          choose(i)
          tools.draft(String(i))
        })
        b.setAttribute('aria-pressed', String(i === picked))
        return b
      }))
      ;[...names.children].forEach((n, i) => {
        n.setAttribute('aria-pressed', String(labels[picked] === i))
        n.classList.toggle('spent', labels.includes(i) && labels[picked] !== i)
      })
      const left = labels.filter((l) => l < 0).length
      status.textContent = left ? `Frasco ${picked + 1}: escolha o rótulo. Faltam ${left}.` : 'Tudo preenchido. Se errar, respinga em quem está perto.'
      check.disabled = left > 0
    }
    const choose = (i: number) => {
      picked = i
      paint()
    }
    names.append(...vialLabels.map((name, i) => button(name, 'label', () => {
      tools.tap()
      const next = labels.findIndex((l, k) => l < 0 && k !== picked)
      tools.send({ t: 'label', turn: picked * 10 + i })
      if (labels[picked] !== i && next >= 0) {
        picked = next
        tools.draft(String(next))
      }
    })))
    return {
      card: el('div', 'card toy', tools.side([], status, check), el('div', 'pad vial-pad', rack, names)),
      show({ nums = [] }) {
        labels = nums
        paint()
      },
      mirror: (code) => choose(Number(code) || 0),
    }
  },

  microscope(tools) {
    const [status, steps] = [live('status'), el('ol', 'stretches')]
    const lens = el('div', 'lens')
    return {
      card: el('div', 'card toy', tools.side([], steps, status), el('div', 'pad', lens)),
      show({ nums = [] }) {
        const [at, need, want] = nums
        progress(steps, at, need, 'exames')
        const kinds = germKinds.filter((_, i) => want & (1 << i))
        const tint = hex(illnesses[kinds.join('+')].tint)
        const spikes = Array.from({ length: 16 }, (_, i) => `rotate(${i * 22.5} 50 50)`)
        const eyes = Array.from({ length: kinds.length + 1 }, (_, i) => 50 + (i - kinds.length / 2) * 15)
        lens.replaceChildren(
          shape('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': `Um germe ${colours[want]}` },
            shape('g', { class: 'germ', fill: tint }, ...spikes.map((transform) => shape('path', { d: 'M46 24L50 8L54 24z', transform })), shape('circle', { cx: 50, cy: 50, r: 29 }),
              ...eyes.map((cx) => shape('circle', { cx, cy: 44, r: 6.5, fill: '#fff' })), ...eyes.map((cx) => shape('circle', { cx: cx + 1, cy: 45, r: 3, fill: '#20141f' })),
              shape('path', { d: 'M42 58q8 8 16 0', fill: 'none', stroke: '#20141f', 'stroke-width': 3, 'stroke-linecap': 'round' }))),
          el('b', '', `Germe ${colours[want]}`),
        )
        status.textContent = `Falta${need - at > 1 ? 'm' : ''} ${need - at}. As cores se misturam como tinta. Quem ficar com esta cor volta aqui e usa o microscópio.`
      },
    }
  },

  'consult-desk'(tools, size) {
    const [steps, desk] = [el('ol', 'stretches'), el('div', 'complaints')]
    let resting = 0
    const cards = Array.from({ length: size }, (_, i) => button('', 'complaint', () => {
      if (performance.now() < resting) return
      tools.tap()
      tools.send({ t: 'diagnose', turn: i })
    }))
    desk.append(...cards)
    let dealt = ''
    return {
      card: el('div', 'card toy finder consult', tools.side([], steps), el('div', 'pad', el('p', '', 'Com algodão no ouvido, você não escuta ninguém. O que estes dois gestos querem dizer?'), desk)),
      show({ nums = [] }) {
        const [got, need] = nums
        const list = nums.slice(2)
        progress(steps, got, need, 'consultas')
        if (dealt && dealt !== list.join()) {
          resting = performance.now() + 900 // the finger may still be on its way to the last ones
          desk.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 900 })
        }
        dealt = list.join()
        cards.forEach((c, i) => (c.textContent = complaints[list[i]] ?? ''))
      },
    }
  },

  'consult-file'(tools) {
    const paper = el('div', 'case-file')
    return {
      card: el('div', 'card toy', tools.side([]), el('div', 'pad', paper)),
      show({ nums = [] }) {
        const pair = gesturesOf(nums[0]).map((n) => el('div', '', el('span', '', gestureIcon(n)), el('b', '', gestures[n].name)))
        paper.replaceChildren(el('small', '', 'Queixa do paciente'), el('p', '', complaints[nums[0]]), el('div', 'gesture-pair', pair[0], el('i', '', '+'), pair[1]))
      },
    }
  },

  bottles(tools) {
    const [status, steps] = [live('status'), el('ol', 'stretches')]
    const shelf = el('div', 'bottles')
    let shown = ''
    return {
      card: el('div', 'card toy', tools.side([], steps, status), el('div', 'pad bottle-pad', shelf)),
      show({ nums = [], names = [] }) {
        const [round, need] = nums
        progress(steps, round, need, 'remédios')
        status.textContent = `Falta${need - round > 1 ? 'm' : ''} ${need - round}. O rótulo certo tem o mesmo rosto que está pintado lá em cima.`
        const key = names.join()
        if (key === shown) return
        shown = key
        shelf.replaceChildren(...names.map((d, i) => {
          const b = button('', 'bottle', () => {
            tools.tap()
            tools.send({ t: 'bottle', turn: i })
          })
          b.setAttribute('aria-label', `Frasco ${i + 1}`)
          b.append(shape('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, shape('path', { d })))
          return b
        }))
      },
    }
  },

  crank(tools) {
    const [status, steps, wanted] = [live('status'), el('ol', 'stretches'), el('ul', 'wanted')]
    wanted.setAttribute('aria-live', 'polite')
    const row = el('div', 'aisles')
    const shelves = Array.from({ length: initials.length + 1 }, () => el('i', 'shelf'))
    const gaps = initials.map((l) => el('b', '', l))
    row.append(...shelves.flatMap((s, i) => (gaps[i] ? [s, gaps[i]] : [s])))
    const turn = (way: number) => () => {
      tools.tap()
      tools.send({ t: 'crank', turn: way })
    }
    const [left, right] = [button('◀', 'word', turn(-1)), button('▶', 'word', turn(1))]
    left.setAttribute('aria-label', 'Abrir o corredor da esquerda')
    right.setAttribute('aria-label', 'Abrir o corredor da direita')
    const card = el('div', 'card toy', tools.side([], steps, status), el('div', 'pad song-pad', wanted, row, el('div', 'words turning', left, right)))
    card.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' && !e.repeat) left.click()
      if (e.key === 'ArrowRight' && !e.repeat) right.click()
    })
    return {
      card,
      show({ nums = [], names = [] }) {
        const [open, got, need] = nums
        progress(steps, got, need, 'fichas')
        gaps.forEach((g, i) => g.classList.toggle('open', i + 1 === open))
        row.setAttribute('aria-label', `Aberto: corredor ${initials[open - 1]}`)
        left.disabled = open <= 1
        right.disabled = open >= initials.length
        status.textContent = `Aberto: corredor ${initials[open - 1]}. Antes de girar, confira se não tem ninguém dentro.`
        wanted.replaceChildren(...names.map((n) => el('li', '', n)))
      },
    }
  },

  dummy(tools) {
    const [status, steps] = [live('status'), el('ol', 'stretches')]
    const [inside, thing, tip] = [shape('g', {}), shape('g', { class: 'swallowed' }), shape('g', { class: 'tip' }, shape('path', { d: 'M0 0L9-13M0 0L12-10', class: 'arms' }), shape('circle', { r: 1.1 }))]
    const nose = shape('circle', { cx: -7, cy: 25, r: 3.4, class: 'nose' })
    const shades = [0, 1, 2].map((i) => shape('rect', { x: i * 33.4 - (i ? 0 : 1), y: -1, width: 34.6, height: 52, class: 'shade' }))
    const svg = shape('svg', { viewBox: '-15 -5 122 60', class: 'patient', role: 'img', 'aria-label': 'O boneco, visto de cima. Arraste para mover a pinça.' },
      shape('path', { d: 'M0 4q0-4 4-4h92q4 0 4 4v42q0 4-4 4H4q-4 0-4-4zM-14 25a7.5 11 0 1 1 15 0 7.5 11 0 1 1-15 0z', class: 'rubber' }),
      shape('path', { d: 'M-10 18l3 3m0-3l-3 3M-10 29l3 3m0-3l-3 3', class: 'eyes' }), nose, inside, thing, ...shades, tip)
    const at = { x: 0, y: 0 }
    let [way, held, lit, sentAt, sentKey, heldNow, frozen, screaming] = ['', false, 0, 0, '', false, 0, 0]
    const place = () => {
      tip.setAttribute('transform', `translate(${at.x.toFixed(2)} ${at.y.toFixed(2)})`)
      if (held) thing.setAttribute('transform', `translate(${at.x.toFixed(2)} ${at.y.toFixed(2)})`)
    }
    const tell = (now: number) => {
      const key = `${Math.round(at.x * 10)},${Math.round(at.y * 10)}`
      if (key === sentKey || now - sentAt < 40) return
      ;[sentKey, sentAt] = [key, now]
      tools.send({ t: 'tweezers', x: +at.x.toFixed(2), y: +at.y.toFixed(2) })
      tools.draft(key)
    }
    const nudge = (dx: number, dy: number) => {
      if (performance.now() < frozen) return
      at.x = Math.max(0, Math.min(100, at.x + dx))
      at.y = Math.max(0, Math.min(50, at.y + dy))
      place()
      tell(performance.now())
    }
    // The finger drags the tweezers from wherever it is, so that it never covers the tip.
    let last: { id: number; x: number; y: number } | undefined
    svg.addEventListener('pointerdown', (e) => {
      if (card.closest('.watching')) return // who watches does not have the hand
      last = { id: e.pointerId, x: e.clientX, y: e.clientY }
      svg.setPointerCapture(e.pointerId)
      svg.classList.add('held')
    })
    svg.addEventListener('pointermove', (e) => {
      if (!last || last.id !== e.pointerId) return
      const scale = (122 / svg.getBoundingClientRect().width) * 0.8
      nudge((e.clientX - last.x) * scale, (e.clientY - last.y) * scale)
      last = { id: e.pointerId, x: e.clientX, y: e.clientY }
    })
    const up = () => {
      last = undefined
      svg.classList.remove('held')
    }
    svg.addEventListener('pointerup', up)
    svg.addEventListener('pointercancel', up)
    const card = el('div', 'card toy wide', tools.side([], steps, status), el('div', 'pad surgery-pad'))
    card.lastElementChild!.append(svg)
    card.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!step) return
      e.preventDefault()
      nudge(step[0], step[1])
    })
    return {
      card,
      show({ nums = [], names = [], text = '' }) {
        const [done, need, lamps, grabbed, x, y, wide, ...points] = nums
        const id = `${done}:${names[0]}`
        const back = held && !grabbed
        const anew = id !== way
        held = !!grabbed
        lit = lamps
        progress(steps, done, need, 'objetos')
        const end = [points.at(-2)!, points.at(-1)!]
        if (anew) {
          way = id
          // The hand was still on its way out with the last one: it has to start again from the new cut.
          up()
          if (done > 0) frozen = performance.now() + 600
          const d = points.reduce((s, n, i) => s + (i % 2 ? ` ${n}` : `${i ? 'L' : 'M'}${n}`), '')
          inside.replaceChildren(shape('path', { d, class: 'way edge', 'stroke-width': wide / 10 + 1.6 }), shape('path', { d, class: 'way', 'stroke-width': wide / 10 }), shape('circle', { cx: points[0], cy: points[1], r: wide / 20 + 1.4, class: 'cut' }))
          thing.replaceChildren(...(swallowed[names[0]] ?? []).map(([d, fill]) => shape('path', { d, fill, stroke: fill, 'stroke-width': 0.4 })))
        }
        // The server only corrects the hand when it starts again: in between, what counts is what the finger did.
        if (anew || back || frozen > performance.now() || !last && !heldNow) Object.assign(at, { x: x / 10, y: y / 10 })
        heldNow = held
        if (!held) thing.setAttribute('transform', `translate(${end[0]} ${end[1]})`)
        shades.forEach((s, i) => s.classList.toggle('off', !!(lit & (1 << i))))
        status.textContent = !lit ? 'Está escuro. Peça para alguém segurar os focos de luz.' : held ? `Pegou ${text}! Agora volte pelo mesmo caminho, sem encostar.` : `Ele engoliu ${text}. Leve a pinça até lá, sem encostar nas bordas.`
        place()
      },
      mirror(code) {
        const [x, y] = code.split(',').map(Number)
        Object.assign(at, { x: x / 10, y: y / 10 })
        place()
      },
      tick() {
        if (performance.now() - sentAt > 45 && last) tell(performance.now())
        nose.classList.toggle('on', performance.now() < screaming)
      },
      /** Something happened to the hand: it touched the side, or somebody laughed. */
      jolt(kind, dx = 0, dy = 0) {
        if (kind === 'buzz') {
          frozen = screaming = performance.now() + 1200
          held = false
          up()
          svg.animate([{ transform: 'none' }, { transform: 'translate(-9px, 3px)' }, { transform: 'translate(8px, -3px)' }, { transform: 'none' }], { duration: 130, iterations: 6 })
          return
        }
        at.x = Math.max(0, Math.min(100, at.x + dx))
        at.y = Math.max(0, Math.min(50, at.y + dy))
        place()
        svg.animate([{ transform: 'none' }, { transform: 'translate(4px, -4px)' }, { transform: 'translate(-3px, 4px)' }, { transform: 'none' }], { duration: 90, iterations: 3 })
      },
    }
  },
} satisfies Partial<Record<Toy, Builder>>
