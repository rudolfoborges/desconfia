import { image } from './assets'
import { button, el } from './dom'
import { guestFace } from './mansion-dinner'

// The panels of the plot `dinner`: the seating plan, the gramophone and the piano.

/** How each animal is written, for whoever plays without sound. The ids are the ones of beasts, in band.go. */
const noises: Record<string, string> = { vaca: 'Muuu!', galo: 'Cocoricó!', porco: 'Oinc!', pato: 'Quac!', gato: 'Miau!', burro: 'Ió, ió!' }

export interface SeatsCard {
  card: HTMLElement
  /** Copies the order of whoever is handling it. */
  mirror(code: string): void
  riot(): void
}

/** One chair for each guest. Touching two of them swaps one for the other. `order` belongs to who opened the panel, and is still good afterwards. */
export function seatsCard(names: string[], order: number[], actions: { side(heading: string, text: string): HTMLElement; tap(): void; serve(code: string): void; draft(code: string): void }): SeatsCard {
  const row = el('div', 'chairs')
  let picked = -1
  const tell = () => actions.draft(`${order.join('')},${picked}`)
  const paint = () => {
    row.replaceChildren(...order.map((guest, chair) => {
      const face = el('img')
      face.src = image(`convidado-${guestFace[names[guest]]}`).src
      face.alt = ''
      face.draggable = false
      const b = button('', 'chair', () => {
        actions.tap()
        if (picked < 0) picked = chair
        else {
          ;[order[picked], order[chair]] = [order[chair], order[picked]]
          picked = -1
        }
        paint()
        tell()
        ;(row.children[chair] as HTMLElement).focus({ preventScroll: true })
      })
      b.append(face, el('b', '', names[guest].replace(/^[ao] /, '')))
      b.setAttribute('aria-label', `Cadeira ${chair + 1}: ${names[guest]}`)
      b.setAttribute('aria-pressed', String(chair === picked))
      return b
    }))
  }
  paint()
  const board = el('div', 'pad seating', row, el('div', 'ends', el('span', '', 'Porta'), el('span', '', 'Piano')),
    button('Servir o jantar', 'primary', () => actions.serve(order.join(''))))
  const card = el('div', 'card seats', actions.side('O plano da mesa', 'Toque em dois convidados para trocar um pelo outro. As fofocas dizem quem senta onde.'), board)
  return {
    card,
    mirror(code) {
      const [seats, chair] = code.split(',')
      if ([...seats].sort().join('') !== [...order].sort().join('')) return
      order.splice(0, order.length, ...[...seats].map(Number))
      picked = Number(chair)
      paint()
    },
    riot() {
      const shake = [{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-7deg)' }, { transform: 'translateY(4px) rotate(6deg)' }, { transform: 'none' }]
      ;[...row.children].forEach((c, i) => c.animate(shake, { duration: 240 + i * 25, iterations: 4 }))
    },
  }
}

export interface DiscCard {
  card: HTMLElement
  play(notes: string[]): void
  stop(): void
}

/** The record plays the animals one by one, only for whoever is at the crank. Without sound, the noises are already written. */
export function discCard(close: HTMLElement, sound: (beast: string) => void, silent: boolean): DiscCard {
  const row = el('ol', 'tune')
  row.setAttribute('aria-live', 'polite')
  let [notes, timer, written]: [string[], number, boolean] = [[], 0, silent]
  const label = () => (written ? 'Esconder o escrito' : 'Ver escrito')
  const paint = (now = -1) => row.replaceChildren(...notes.map((n, i) => el('li', i === now ? 'on' : '', written ? noises[n] : '')))
  const stop = () => clearTimeout(timer)
  const play = () => {
    stop()
    const next = (i: number) => {
      paint(i)
      if (i >= notes.length) return
      sound(notes[i])
      timer = window.setTimeout(() => next(i + 1), 1450)
    }
    next(0)
  }
  const show = button(label(), 'free', () => {
    written = !written
    show.textContent = label()
    paint()
  })
  const card = el('div', 'card disc', el('div', 'wires-text',
    el('h2', '', 'O gramofone'),
    el('p', '', 'Só daqui se escuta este disco. Imite os bichos, na ordem, para quem está no piano.'),
    el('p', 'status', 'Se você soltar a manivela, a música muda.'), close),
    el('div', 'pad', row, el('div', 'turns', button('Tocar de novo', 'primary free', play), show)))
  return {
    card,
    stop,
    play(list) {
      notes = list
      play()
    },
  }
}

export interface PianoCard {
  card: HTMLElement
  echo(beast: string): void
  /** Shows the key that the person at the piano pressed. */
  mirror(code: string): void
  update(holder: string): void
}

/** The keys have no names: only pressing them tells which animal each one is. */
export function pianoCard(size: number, close: HTMLElement, press: (key: number) => void): PianoCard {
  const status = el('p', 'status')
  status.setAttribute('aria-live', 'polite')
  const echo = el('p', 'echo')
  echo.setAttribute('aria-live', 'polite')
  const keys = Array.from({ length: size }, (_, i) => {
    const b = button('', 'ivory', () => press(i))
    b.append(el('small', '', String(i + 1)))
    b.setAttribute('aria-label', `Tecla ${i + 1}`)
    return b
  })
  const card = el('div', 'card piano', el('div', 'wires-text',
    el('h2', '', 'O piano'),
    el('p', '', 'Cada tecla é um bicho. Toque os que você ouvir de quem está no gramofone, na mesma ordem.'),
    status, close), el('div', 'pad', echo, el('div', 'ivories', ...keys)))
  card.addEventListener('keydown', (e) => {
    const n = Number(e.key) - 1
    if (!e.repeat && keys[n]) {
      press(n)
      keys[n].focus()
    }
  })
  return {
    card,
    echo(beast) {
      echo.textContent = noises[beast]
      echo.animate([{ transform: 'scale(1.5) rotate(-4deg)' }, { transform: 'none' }], { duration: 220 })
    },
    mirror(code) {
      keys[Number(code.split(',')[0])]?.animate([{ background: 'var(--mustard)', translate: '0 4px' }, {}], { duration: 420 })
    },
    update(holder) {
      const text = holder ? `${holder} está no gramofone. Escute a imitação.` : 'O gramofone está parado. Alguém precisa ir à biblioteca girar a manivela.'
      if (status.textContent === text) return
      status.textContent = text
      status.classList.toggle('ok', !!holder)
    },
  }
}
