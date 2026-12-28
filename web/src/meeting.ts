import { image } from './assets'
import { characterOf } from './characters'
import { button, el } from './dom'
import { isTouch } from './input'
import type { MeetingState, PlayerState, Tally } from './types'

// The saboteur and the meeting of the bell: the note with the role, the question of the bell, the vote and the count.

/** Everybody gets a note of the same size, so that nobody is given away by the time it takes to read. */
export function roleCard(saboteur: boolean, close: HTMLElement) {
  const [title, ...text] = saboteur
    ? ['Você é o sabotador', 'Ninguém mais sabe. Você vence se a vítima não for salva a tempo.', 'Atrapalhe sem dar na vista: minta sobre as pistas, solte a alavanca, largue cascas de banana, demore para abrir o armário. O jogo sugere uma mentira para cada pista.', 'Há um sino escondido por aí. Com ele, o grupo pode acusar você.']
    : ['Você é inocente', 'Mas alguém aqui ajuda o assassino, e vence se a vítima não for salva a tempo.', 'Ele parece ajudar, mas mente sobre as pistas, solta a alavanca, larga cascas de banana e demora para abrir o armário. Quem pega uma pista lê sozinho: desconfie do que contarem.', 'Há um sino escondido por aí. Com ele, o grupo pode acusar alguém.']
  return el('div', 'card paper role', el('h2', '', title), ...text.map((t) => el('p', '', t)), close)
}

export function bellCard(gather: () => void, close: HTMLElement) {
  return el('div', 'card paper role', el('h2', '', 'O sino do jantar'),
    el('p', '', 'Se você tocar, todos se reúnem para acusar o sabotador. A pessoa mais votada anda com este sino até o fim, e o assassino vai atrás do barulho.'),
    el('p', '', 'Ele só toca uma vez. Se deixar quieto, outra pessoa pode achar.'),
    el('div', 'choices', button('Tocar o sino', 'primary', gather), close))
}

/** Who accused whom. Only the end of the match tells if it was really them. */
export function tallyCard(t: Tally, name: (id: number) => string, you: number, close: HTMLElement) {
  const title = !t.votes.length ? 'Ninguém acusou ninguém' : !t.who ? 'Empate. Ninguém leva o sino' : t.who === you ? 'O sino é seu' : `${name(t.who)} ficou com o sino`
  const text = !t.who ? 'O sino voltou para a gaveta do mordomo, e o jogo segue.'
    : t.who === you ? 'Ele toca a cada passo. Se o assassino ouvir, vire estátua: tocou de novo, ele vem atrás. No esconderijo, o sino faz silêncio.'
      : 'Agora dá para ouvir cada passo. Se era mesmo o sabotador, só se descobre no fim.'
  return el('div', 'card paper role', el('h2', '', title),
    t.votes.length > 0 && el('ul', 'accusations', ...t.votes.map((v) => el('li', v.to === t.who ? 'hit' : '', el('b', '', name(v.from)), ' acusou ', el('b', '', v.to === you ? 'você' : name(v.to))))),
    el('p', '', text), close)
}

/** The bar of the meeting: the face of each person, to touch or to choose by the number. */
export class MeetingBar {
  box = el('div', 'meeting')
  private title = el('h3')
  private status = el('p')
  private list = el('ul')
  private ids: number[] = []
  private choice = 0
  private key = ''

  constructor(private accuse: (id: number) => void) {
    this.status.setAttribute('aria-live', 'polite')
    this.box.append(el('div', 'meeting-top', this.title, this.status), this.list)
  }

  /** Chooses by the position in the bar, from 0 on. */
  pick(index: number) {
    const id = this.ids[index]
    if (!id) return
    this.choice = id
    this.key = ''
    this.accuse(id)
  }

  update(m: MeetingState | null, players: PlayerState[], you: number) {
    this.box.classList.toggle('on', !!m)
    if (!m) {
      this.choice = 0
      this.key = ''
      return
    }
    const left = Math.ceil(m.left)
    const title = `Quem é o sabotador? ${left} s`
    if (this.title.textContent !== title) this.title.textContent = title
    this.title.classList.toggle('late', left <= 10)
    const others = players.filter((p) => p.id !== you)
    const key = JSON.stringify([m.voted, others.map((p) => [p.id, p.name, p.on, p.character]), this.choice])
    if (key === this.key) return
    this.key = key
    this.ids = others.map((p) => p.id)
    const chosen = others.find((p) => p.id === this.choice)
    this.status.textContent = chosen ? `Você acusou ${chosen.name}. Dá para mudar até o fim.`
      : m.voted.includes(you) ? 'Seu voto já valeu. Dá para mudar até o fim.' : 'Conversem e acusem alguém. Quem não votar a tempo fica sem voto.'
    this.list.replaceChildren(...others.map((p, i) => {
      const face = el('img')
      face.src = image(`rosto-${p.character}`).src
      face.alt = ''
      face.draggable = false
      const b = button('', 'suspect', () => {
        this.pick(i)
        b.blur()
      })
      b.append(...(isTouch ? [] : [el('kbd', '', String(i + 1))]), face, el('b', '', p.name), el('small', '', !p.on ? 'caiu' : m.voted.includes(p.id) ? 'já votou' : 'pensando'))
      b.style.setProperty('--tint', characterOf(p.character).tint)
      b.setAttribute('aria-label', `Acusar ${p.name}`)
      b.setAttribute('aria-pressed', String(p.id === this.choice))
      return el('li', '', b)
    }))
  }
}
