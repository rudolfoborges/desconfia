import { image } from './assets'
import { button, el } from './dom'
import { face, parts, sketch, snapshot, traits } from './faces'
import { hold, isTouch } from './input'
import { hospitalCards } from './toys-hospital'
import { islandCards } from './toys-island'
import { shipCards } from './toys-ship'
import type { Kind, PlayerState, Show, Thing, ThingState, Toy } from './types'

// The panels of the puzzles that work for more than one plot. The name and the explanation of each one come from the plot, in `panels`.

/** What a plot says in the panel. */
export interface PanelText {
  title: string
  text: string
  /** What is written on the button that closes it. */
  leave: string
  /** What is written over the number of whoever has to wake up. */
  call?: string
  /** The album is of people who are already dead. */
  dead?: boolean
}

export interface ToyTools {
  words: PanelText
  /** The side of the panel with the name, the explanation, what the person has already read and the button to leave. */
  side(kinds: Kind[], ...rest: HTMLElement[]): HTMLElement
  tap(): void
  send(message: Record<string, unknown>): void
  /** Shows the audience what is already chosen, only with digits, commas and minus signs. */
  draft(code: string): void
  /** The objects of the plot, for the panel to know where each one is. */
  objects: Thing[]
}

export interface ToyCard {
  card: HTMLElement
  /** The server sent what to show. */
  show?(m: Show): void
  /** Copies what the person who is handling it has already chosen. */
  mirror?(code: string): void
  /** At each frame, with the pieces that move in the house. */
  tick?(dt: number, things: ThingState[], players: PlayerState[]): void
  /** Something in the house pushed the hand of whoever has the panel. */
  jolt?(kind: string, dx?: number, dy?: number): void
  /** The panel closed. */
  stop?(): void
}

type Builder = (tools: ToyTools, size: number, names: string[]) => ToyCard

const live = (cls: string) => {
  const p = el('p', cls)
  p.setAttribute('aria-live', 'polite')
  return p
}

const picture = (name: string, alt: string) => {
  const img = el('img')
  img.src = image(name).src
  img.alt = alt
  img.draggable = false
  return img
}

const symbolNames = ['Dentadura', 'Abacaxi', 'Pato', 'Meia furada', 'Bigode', 'Coroa', 'Caveira', 'Guarda-chuva']

/** The order of the room service: the phone hears the text, and the kitchen only sees the drawings `plate-<part><option>`. */
const dishes: { name: string; options: string[] }[] = [
  { name: 'Prato', options: ['um ovo frito de óculos', 'um peixe com cara de susto', 'um macarrão penteado', 'uma coxa de frango de meia', 'um hambúrguer banguela'] },
  { name: 'Bebida', options: ['um café com guarda-chuvinha', 'um leite de bigode', 'um suco verde soltando bolha', 'uma água com peixe dentro', 'um chá de cachecol'] },
  { name: 'Acompanhamento', options: ['três ervilhas em fila', 'uma batata chorando', 'um brócolis de laço', 'um picles dançando', 'uma cenoura dormindo'] },
  { name: 'Sobremesa', options: ['um pudim tremendo', 'uma gelatina com uma mosca', 'um sorvete derretido no chão', 'uma banana de gravata', 'um bolo com uma mordida'] },
]

export const socks = ['de bolinhas', 'listrada', 'furada no dedão', 'de abacaxis', 'com um remendo', 'de olhinhos']

const turnNames = ['de frente para a câmera', 'de costas', 'de perfil, com o nariz para a sua direita', 'de perfil, com o nariz para a sua esquerda']

/** A keypad. `done` gets the code when it is complete. */
function keypad(size: number, tools: ToyTools, done: (code: string) => void) {
  let typed = ''
  const slots = el('div', 'slots')
  slots.setAttribute('aria-live', 'polite')
  const paint = () => slots.replaceChildren(...Array.from({ length: size }, (_, i) => el('span', '', typed[i] ?? '')))
  const type = (d: string) => {
    if (typed.length === size && d !== '<') return
    tools.tap()
    typed = d === '<' ? typed.slice(0, -1) : typed + d
    paint()
    tools.draft(typed)
    if (typed.length < size) return
    const code = typed
    setTimeout(() => {
      done(code)
      typed = ''
      paint()
      tools.draft(typed)
    }, 220)
  }
  const mirror = (code: string) => {
    typed = code.slice(0, size)
    paint()
  }
  paint()
  const keys = el('div', 'keys', ...'1234567890'.split('').map((d) => button(d, '', () => type(d))), button('Apagar', 'wide', () => type('<')))
  return { pad: el('div', 'pad', slots, keys), type, mirror }
}

export const toyCards: Record<Toy, Builder> = {
  ...shipCards,
  ...islandCards,
  ...hospitalCards,

  medalhao(tools) {
    const frame = el('div', 'locket')
    return {
      card: el('div', 'card toy', tools.side([]), el('div', 'pad', frame)),
      show: ({ nums = [] }) => frame.replaceChildren(face(nums)),
    }
  },

  cavalete(tools, size) {
    const picked = Array.from({ length: size }, (_, i) => (i * 2 + 1) % 5)
    const canvas = el('div', 'canvas')
    const names = parts.slice(0, size).map(() => el('small'))
    const paint = () => {
      canvas.replaceChildren(face(picked))
      names.forEach((n, i) => (n.textContent = parts[i].options[picked[i]][0]))
    }
    const change = (i: number, by: number) => {
      tools.tap()
      picked[i] = (picked[i] + by + 5) % 5
      paint()
      tools.draft(picked.join(''))
    }
    const rows = el('div', 'strips', ...parts.slice(0, size).map((p, i) => {
      const [back, next] = [button('‹', '', () => change(i, -1)), button('›', '', () => change(i, 1))]
      back.setAttribute('aria-label', `${p.name}: anterior`)
      next.setAttribute('aria-label', `${p.name}: próximo`)
      return el('div', 'strip', back, el('span', '', el('b', '', p.name), names[i]), next)
    }))
    paint()
    return {
      mirror(code) {
        picked.forEach((_, i) => (picked[i] = (Number(code[i]) || 0) % 5))
        paint()
      },
      card: el('div', 'card toy', tools.side([], button('Mostrar o retrato', 'primary', () => tools.send({ t: 'face', code: picked.join('') }))), el('div', 'pad easel', canvas, rows)),
    }
  },

  bola(tools, _size, names) {
    const answer = live('echo')
    const said = traits.map(() => el('small'))
    const asks = el('div', 'asks', ...traits.map((trait, i) => {
      const b = button('', 'question', () => {
        tools.tap()
        answer.textContent = '…'
        tools.send({ t: 'ask', turn: i })
      })
      b.append(`Tem ${trait}?`, said[i])
      return b
    }))
    let chosen = -1
    const call = button('Escolha um nome', 'primary', () => chosen >= 0 && tools.send({ t: 'accuse-ghost', turn: chosen }))
    call.disabled = true
    const choose = (i: number) => {
      chosen = i
      for (const [n, other] of [...list.children].entries()) other.setAttribute('aria-pressed', String(n === i))
      call.disabled = false
      call.textContent = `É ${names[i]}!`
    }
    const list = el('div', 'roll', ...names.map((name, i) => {
      const b = button(name, 'name', () => {
        tools.tap()
        choose(i)
        tools.draft(String(i))
      })
      b.setAttribute('aria-pressed', 'false')
      return b
    }))
    return {
      card: el('div', 'card toy wide', tools.side([], answer), el('div', 'pad', asks), el('div', 'pad', list, call)),
      mirror: (code) => names[Number(code)] && choose(Number(code)),
      show({ k, nums = [] }) {
        if (k === 'ofendido') {
          // Another ghost took over: what was already answered is not good anymore.
          answer.textContent = ''
          for (const s of said) s.textContent = ''
          return
        }
        const text = nums[1] ? 'Sim' : 'Não'
        answer.textContent = `${text}!`
        said[nums[0]].textContent = text
      },
    }
  },

  album(tools, _size, names) {
    const mood = live('status')
    mood.textContent = 'Ninguém perguntou nada ainda.'
    const grid = el('div', 'album')
    /** The crossed out pictures. */
    let out = new Set<number>()
    const cross = () => [...grid.children].forEach((b, i) => b.setAttribute('aria-pressed', String(out.has(i))))
    return {
      mirror(code) {
        out = new Set(code ? code.split(',').map(Number) : [])
        cross()
      },
      card: el('div', 'card toy wide', tools.side([], mood), el('div', 'pad', grid)),
      show({ k, nums = [] }) {
        if (k === 'humor') {
          mood.replaceChildren(`Perguntaram se tem ${traits[nums[0]]}. `, el('strong', '', nums[1] ? 'A resposta foi MENTIRA.' : 'A resposta foi verdade.'))
          mood.classList.toggle('ok', !nums[1])
          mood.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260 })
          return
        }
        grid.replaceChildren(...nums.map((mask, i) => {
          const b = button('', 'snap', () => {
            tools.tap()
            if (!out.delete(i)) out.add(i)
            cross()
            tools.draft([...out].join(','))
          })
          b.append(snapshot(mask, i, !!tools.words.dead), el('b', '', names[i]))
          b.setAttribute('aria-pressed', String(out.has(i)))
          b.setAttribute('aria-label', `${names[i]}: ${traits.filter((_, t) => (mask >> t) & 1).join(', ') || 'nada de especial'}`)
          b.title = 'Toque para riscar'
          return b
        }))
      },
    }
  },

  grimorio(tools) {
    const row = el('ol', 'steps')
    const status = live('status')
    return {
      card: el('div', 'card toy', tools.side([], status), el('div', 'pad', row)),
      show({ nums = [] }) {
        const [now, ...steps] = nums
        row.replaceChildren(...steps.map((s, i) => el('li', i < now ? 'done' : i === now ? 'on' : '', picture(`simbolo-${s}`, symbolNames[s]))))
        status.textContent = `Passo ${now + 1} de ${steps.length}: ${symbolNames[steps[now]].toLowerCase()}. Descreva para quem está no tapete.`
      },
    }
  },

  tabuleiro(tools, size) {
    const typed = live('slots')
    const cells = Array.from({ length: 28 }, (_, i) => el('span', i > 26 ? 'none' : '', i < 26 ? String.fromCharCode(65 + i) : i === 26 ? 'Apaga' : ''))
    const pointer = el('i', 'planchette')
    const board = el('div', 'board', ...cells, pointer)
    const hands = el('p', 'status')
    let [aim, spot, clock]: [[number, number] | undefined, { x: number; z: number }, number] = [undefined, { x: 6.5, z: 3.5 }, 0]
    const keys = new Set<string>()
    const grab = (e: PointerEvent) => {
      const r = board.getBoundingClientRect()
      aim = [((e.clientX - r.left) / r.width) * 7, ((e.clientY - r.top) / r.height) * 4]
    }
    board.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      board.setPointerCapture(e.pointerId)
      grab(e)
    })
    board.addEventListener('pointermove', (e) => aim && grab(e))
    for (const type of ['pointerup', 'pointercancel'] as const) board.addEventListener(type, () => (aim = undefined))
    const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }
    const card = el('div', 'card toy', tools.side(['carta'], typed, hands), el('div', 'pad', board, el('p', 'small', isTouch ? 'Segure o dedo no tabuleiro para puxar o ponteiro.' : 'Use as setas, ou segure o mouse no tabuleiro.')))
    card.addEventListener('keydown', (e) => {
      if (!dirs[e.code]) return
      e.preventDefault()
      keys.add(e.code)
    })
    card.addEventListener('keyup', (e) => keys.delete(e.code))
    const push = (): [number, number] => {
      if (aim) {
        // The farther the finger, the stronger; over the pointer, it stops.
        const [dx, dz] = [aim[0] - spot.x, aim[1] - spot.z]
        const d = Math.hypot(dx, dz)
        return d < 0.12 ? [0, 0] : [dx / Math.max(1, d), dz / Math.max(1, d)]
      }
      return [...keys].reduce<[number, number]>(([x, z], k) => [x + dirs[k][0], z + dirs[k][1]], [0, 0])
    }
    return {
      card,
      show: ({ text = '' }) => typed.replaceChildren(...Array.from({ length: size }, (_, i) => el('span', '', text[i] ?? ''))),
      tick(dt, things) {
        const now = things.find((t) => t.id === 'tabuleiro')
        if (now) spot = { x: spot.x + (now.x - spot.x) * Math.min(1, dt * 12), z: spot.z + (now.z - spot.z) * Math.min(1, dt * 12) }
        pointer.style.left = `${(spot.x / 7) * 100}%`
        pointer.style.top = `${(spot.z / 4) * 100}%`
        const count = now?.n ?? 0
        const say = count < 2 ? 'Falta outra mão. Sozinho, o ponteiro não sai do lugar.' : `${count} mãos no ponteiro. Combinem a letra e parem em cima dela.`
        if (hands.textContent !== say) hands.textContent = say
        hands.classList.toggle('ok', count > 1)
        const over = Math.floor(spot.z) * 7 + Math.floor(spot.x)
        cells.forEach((c, i) => c.classList.toggle('on', i === over))
        if ((clock += dt) < 0.1) return
        clock = 0
        const [x, z] = push()
        tools.send({ t: 'push', x: +x.toFixed(2), z: +z.toFixed(2) })
      },
    }
  },

  helm(tools) {
    const wheel = el('div', 'wheel', ...Array.from({ length: 8 }, (_, i) => {
      const spoke = el('i', i ? '' : 'top')
      spoke.style.rotate = `${i * 45}deg`
      return spoke
    }), el('b'))
    const marks = el('ol', 'stretches')
    const status = live('status')
    // 1 is to port, on the left of who looks ahead, and -1 to starboard.
    const sides = new Map<number, HTMLButtonElement>()
    const held = new Map<string, number>()
    let [sent, turned] = [0, 0]
    const steer = () => {
      const turn = [...held.values()].at(-1) ?? 0
      if (turn === sent) return
      sent = turn
      if (turn) tools.tap()
      tools.send({ t: 'steer', turn })
    }
    for (const [turn, name, key] of [[1, 'Bombordo', 'A'], [-1, 'Boreste', 'D']] as const) {
      const b = el('button', 'side', el('span', 'way', turn > 0 ? '◀' : '▶'), el('strong', '', name), isTouch ? '' : el('kbd', '', key))
      b.type = 'button'
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        hold(b, e)
        held.set(`p${e.pointerId}`, turn)
        steer()
      })
      for (const type of ['pointerup', 'pointercancel'] as const) b.addEventListener(type, (e) => {
        held.delete(`p${e.pointerId}`)
        steer()
      })
      b.addEventListener('contextmenu', (e) => e.preventDefault())
      sides.set(turn, b)
    }
    const card = el('div', 'card toy', tools.side([], marks, status), el('div', 'pad helm', wheel, el('div', 'sides', ...sides.values()), el('p', 'small', isTouch ? 'Segure o lado para girar.' : 'Segure A ou D, as setas ou o botão.')))
    const keys: Record<string, number> = { KeyA: 1, ArrowLeft: 1, KeyD: -1, ArrowRight: -1 }
    card.addEventListener('keydown', (e) => {
      if (!keys[e.code]) return
      e.preventDefault()
      if (!e.repeat) held.set(e.code, keys[e.code])
      steer()
    })
    const lift = (e: KeyboardEvent) => {
      if (held.delete(e.code)) steer()
    }
    const letGo = () => {
      held.clear()
      steer()
    }
    addEventListener('keyup', lift)
    addEventListener('blur', letGo)
    return {
      card,
      stop() {
        removeEventListener('keyup', lift)
        removeEventListener('blur', letGo)
      },
      show({ nums = [] }) {
        const [passed, total, turn] = nums
        marks.replaceChildren(...Array.from({ length: total }, (_, i) => el('li', i < passed ? 'done' : i === passed ? 'now' : '')))
        status.textContent = passed ? `${passed} de ${total} trechos para trás.` : 'O navio já está andando. Perguntem o lado!'
        for (const [side, b] of sides) b.classList.toggle('on', side === turn)
      },
      tick(dt, things) {
        const speed = things.find((t) => t.id === 'helm')?.x ?? 0
        turned += (speed * -150 - turned) * Math.min(1, dt * 8)
        wheel.style.rotate = `${turned}deg`
      },
    }
  },

  telefone(tools) {
    const [room, order] = [el('strong', 'room'), el('ul', 'order')]
    return {
      card: el('div', 'card toy', tools.side([]), el('div', 'pad ticket', el('span', '', 'Quarto'), room, order)),
      show({ nums = [] }) {
        room.textContent = String(nums[0])
        order.replaceChildren(...nums.slice(1).map((n, i) => el('li', '', el('small', '', dishes[i].name), `“Quero ${dishes[i].options[n]}.”`)))
      },
    }
  },

  montagem(tools, size) {
    const picked = Array<number>(size).fill(-1)
    const serve = button('Montar a bandeja', 'primary', () => tools.send({ t: 'dish', code: picked.join('') }))
    serve.disabled = true
    const paint = () => {
      ;[...rows.children].forEach((row, i) => [...row.children].forEach((b, n) => b.setAttribute('aria-pressed', String(picked[i] === n))))
      serve.disabled = picked.includes(-1)
    }
    const rows: HTMLElement = el('div', 'dishes', ...dishes.slice(0, size).map((d, i) => {
      const row = el('div', 'dish', ...d.options.map((name, n) => {
        const b = button('', '', () => {
          tools.tap()
          picked[i] = n
          paint()
          tools.draft(picked.join(','))
        })
        b.append(picture(`prato-${i}${n}`, name))
        b.setAttribute('aria-pressed', 'false')
        return b
      }))
      row.setAttribute('role', 'group')
      row.setAttribute('aria-label', d.name)
      return row
    }))
    return {
      card: el('div', 'card toy', tools.side([], serve), el('div', 'pad', rows)),
      mirror(code) {
        const list = code.split(',').map(Number)
        picked.forEach((_, i) => (picked[i] = list[i] ?? -1))
        paint()
      },
    }
  },

  lavadora(tools) {
    const [drum, name] = [el('div', 'drum'), live('echo')]
    return {
      card: el('div', 'card toy', tools.side([], button('É par!', 'primary', () => tools.send({ t: 'pair' }))), el('div', 'pad', drum, name)),
      show({ nums = [] }) {
        drum.replaceChildren(picture(`meia-${nums[0]}`, `Meia ${socks[nums[0]]}`))
        name.textContent = `Meia ${socks[nums[0]]}`
      },
    }
  },

  caldeira(tools) {
    const dial = el('div', 'gauge')
    const status = live('status')
    // The needle goes from left to right, over the top. The end of the scale is a bit after the limit.
    const angle = (n: number, top: number) => -120 + Math.min(1, n / top) * 240
    const arc = (from: number, to: number, tint: string) => {
      const p = (a: number) => `${100 + 78 * Math.sin((a * Math.PI) / 180)} ${100 - 78 * Math.cos((a * Math.PI) / 180)}`
      return `<path d="M${p(from)}A78 78 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}" fill="none" stroke="${tint}" stroke-width="16"/>`
    }
    let needle: SVGElement | null = null
    let [shown, want, top] = [0, 0, 1]
    return {
      card: el('div', 'card toy', tools.side([], status), el('div', 'pad', dial)),
      show({ nums = [] }) {
        const [now, target, limit] = nums
        top = limit + 6
        want = now
        dial.replaceChildren(sketch([
          '<circle cx="100" cy="100" r="96" fill="#f1e6cf" stroke="#8a5a34" stroke-width="8"/>',
          arc(-120, angle(target - 0.8, top), '#b9ad95'), arc(angle(target - 0.8, top), angle(target + 0.8, top), '#2f9e62'),
          arc(angle(target + 0.8, top), angle(limit + 0.5, top), '#eab13c'), arc(angle(limit + 0.5, top), 120, '#c8321f'),
          '<g class="needle"><path d="M96 104L100 28L104 104Z" fill="#2a1a2e"/><circle cx="100" cy="100" r="11" fill="#2a1a2e"/></g>',
        ].join(''), '0 0 200 200', `Pressão ${now}, alvo ${target}`))
        needle = dial.querySelector('.needle')
        status.textContent = now === target ? 'No verde! Ninguém mexe em nada!' : now > target ? 'Passou do verde. Alguém fecha um aquecedor.' : now ? 'Ainda está baixo. Abram mais um, ou troquem.' : 'Está tudo fechado. Peça para alguém abrir um aquecedor.'
        status.classList.toggle('ok', now === target)
      },
      tick(dt) {
        shown += (want - shown) * Math.min(1, dt * 5)
        needle?.setAttribute('transform', `rotate(${angle(shown, top) + Math.sin(performance.now() / 70) * (shown ? 1.4 : 0)} 100 100)`)
      },
    }
  },

  'quadro-chaves'(tools) {
    const [room, bar, pips] = [el('strong', 'room'), el('b'), el('div', 'dots')]
    let [left, all] = [0, 1]
    return {
      card: el('div', 'card toy', tools.side([]), el('div', 'pad ticket', el('span', '', tools.words.call ?? 'Acordem o quarto'), room, el('i', 'fuse', bar), pips)),
      show({ nums = [] }) {
        const [number, seconds, count, need] = nums
        if (room.textContent !== String(number)) {
          room.textContent = String(number)
          room.animate([{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 240 })
        }
        left = all = Math.max(1, seconds)
        pips.replaceChildren(...Array.from({ length: need }, (_, i) => el('i', i < count ? 'on' : '')))
        pips.setAttribute('aria-label', `${count} de ${need} acordados`)
      },
      tick(dt) {
        left = Math.max(0, left - dt)
        bar.style.transform = `scaleX(${left / all})`
      },
    }
  },

  camera(tools) {
    const [pose, pips] = [el('ul', 'pose'), el('div', 'dots')]
    // The marks as the photographer sees them: the back one on top, and the left one on the left.
    const eye = tools.objects.find((o) => o.kind === 'camera')
    const marks = tools.objects.filter((o) => o.kind === 'posicao').map((o) => ({ n: Number(o.id.split('-')[1]), x: o.x, z: o.z }))
    const middle = { x: marks.reduce((s, m) => s + m.x, 0) / marks.length, z: marks.reduce((s, m) => s + m.z, 0) / marks.length }
    const [fx, fz] = eye ? [middle.x - eye.x, middle.z - eye.z] : [0, -1]
    const far = Math.hypot(fx, fz) || 1
    const seen = marks.map((m) => ({ n: m.n, side: ((m.x - middle.x) * -fz + (m.z - middle.z) * fx) / far, depth: ((m.x - middle.x) * fx + (m.z - middle.z) * fz) / far }))
    const stage = el('div', 'stage')
    return {
      card: el('div', 'card toy finder', tools.side([], button('Tirar a foto', 'primary', () => tools.send({ t: 'snap' }))), el('div', 'pad', stage, pose, pips)),
      show({ nums = [] }) {
        const [shot, need, ...rest] = nums
        const want = new Map(rest.flatMap((n, i) => (i % 2 ? [] : [[n, rest[i + 1]] as const])))
        stage.replaceChildren(...seen.map((m) => {
          const turn = want.get(m.n)
          const b = el('span', turn === undefined ? '' : 'on', el('b', '', String(m.n)))
          if (turn !== undefined) b.append(sketch(poses[turn], '0 0 40 60', turnNames[turn]))
          b.style.left = `${50 + m.side * 17}%`
          b.style.top = `${50 - m.depth * 22}%`
          return b
        }))
        pose.replaceChildren(...[...want].map(([n, turn]) => el('li', '', el('b', '', `Marca ${n}`), turnNames[turn])))
        pips.replaceChildren(...Array.from({ length: need }, (_, i) => el('i', i < shot ? 'on' : '')))
        pips.setAttribute('aria-label', `${shot} de ${need} fotos`)
      },
    }
  },

  caixa(tools, size) {
    const { pad, type, mirror } = keypad(size, tools, (code) => tools.send({ t: 'code', code }))
    const card = el('div', 'card toy', tools.side(['carta']), pad)
    card.addEventListener('keydown', (e) => {
      if (/^\d$/.test(e.key)) type(e.key)
      if (e.key === 'Backspace') type('<')
    })
    return { card, mirror }
  },

  elevador(tools, size, names) {
    const buttons = names.map((name, i) => {
      const b = button('', 'floor', () => {
        tools.tap()
        tools.send({ t: 'ride', turn: size + i })
      })
      b.append(el('b', '', size + i < 0 ? 'S' : size + i ? String(size + i) : 'T'), name)
      return b
    })
    return { card: el('div', 'card toy', tools.side([]), el('div', 'pad floors', ...buttons.reverse())) }
  },
}

const body = '<path d="M12 30Q20 24 28 30L31 48H9Z" fill="#eab13c" stroke="#2a1a2e" stroke-width="2"/><path d="M15 48V58M25 48V58" stroke="#2a1a2e" stroke-width="4"/>'
const skull = '<circle cx="20" cy="15" r="11" fill="#e9b98f" stroke="#2a1a2e" stroke-width="2"/>'
const side = (s: number) => `${body}<path d="M${20 + s * 9} 12L${20 + s * 18} 17L${20 + s * 9} 20Z" fill="#e9b98f" stroke="#2a1a2e" stroke-width="2"/>${skull}<circle cx="${20 + s * 5}" cy="12" r="2" fill="#2a1a2e"/>`
/** Facing the photographer, from the back, and in profile to their right and to their left. */
const poses = [
  `${body}${skull}<circle cx="16" cy="13" r="2" fill="#2a1a2e"/><circle cx="24" cy="13" r="2" fill="#2a1a2e"/><path d="M14 19Q20 24 26 19" fill="none" stroke="#2a1a2e" stroke-width="2"/>`,
  `${body}<circle cx="20" cy="15" r="11" fill="#4a2a22" stroke="#2a1a2e" stroke-width="2"/>`,
  side(1), side(-1),
]
