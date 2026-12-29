import { image } from './assets'
import { characterOf } from './characters'
import { button, el } from './dom'
import { isTouch } from './input'
import type { MeetingState, PlayerState, Tally } from './types'

// The saboteur and the meeting of the bell: the note with the role, the question of the bell, the vote and the count.

const notes = {
  impostor: ['Você é o impostor', 'Ninguém mais sabe. Você vence se a vítima não for salva a tempo.', 'Você só abre uma pista se cumprir uma tarefa. Quando a luz voltar de um apagão, o jogo aponta onde aprontar, e o tempo é curto.', 'Abriu a pista? Conte o que quiser. Mas alguém pode ver você aprontando.'],
  innocent: ['Você é inocente', 'Mas há um impostor aqui, e ele vence se a vítima não for salva a tempo.', 'Ele só abre uma pista depois de aprontar escondido pela casa. Fique de olho, e desconfie do que contarem: quem pega uma pista lê sozinho.', 'Há um sino escondido por aí. Com ele, o grupo pode acusar alguém.'],
}

/** The other note lies under this one, out of sight, so that both have the same size on any screen and nobody is given away. */
export function roleCard(saboteur: boolean, close: HTMLElement) {
  const note = ([title, ...text]: string[]) => el('div', '', el('h2', '', title), ...text.map((t) => el('p', '', t)))
  const under = note(saboteur ? notes.innocent : notes.impostor)
  under.setAttribute('aria-hidden', 'true')
  return el('div', 'card paper role', el('div', 'either', note(saboteur ? notes.impostor : notes.innocent), under), close)
}

export function bellCard(gather: () => void, close: HTMLElement) {
  return el('div', 'card paper role', el('h2', '', 'O sino do jantar'),
    el('p', '', 'Se você tocar, todos se reúnem para acusar o impostor. Se acertarem, ele acaba. Se errarem, a pessoa mais votada anda com este sino até o fim, e o assassino vai atrás do barulho.'),
    el('p', '', 'Ele só toca uma vez. Se deixar quieto, outra pessoa pode achar.'),
    el('div', 'choices', button('Tocar o sino', 'primary', gather), close))
}

/** A clue that the impostor had opened, with what it really says. */
export interface Paper { label: string; text: string }

/** Who accused whom, and if it was really them. */
export function tallyCard(t: Tally, papers: Paper[], name: (id: number) => string, you: number, close: HTMLElement) {
  if (t.caught) return caughtCard(t.who === you, name(t.who), papers, close)
  const title = !t.votes.length ? 'Ninguém acusou ninguém' : !t.who ? 'Empate. Ninguém leva o sino' : t.who === you ? 'Acusaram você, e erraram' : `${name(t.who)} era inocente`
  const text = !t.who ? 'O sino voltou para a gaveta do mordomo, e o jogo segue.'
    : t.who === you ? 'O sino é seu, e toca a cada passo. Se o assassino ouvir, vire estátua: tocou de novo, ele vem atrás. No esconderijo, o sino faz silêncio.'
      : 'O impostor continua solto, e o sino fica com quem não tinha culpa. Agora dá para ouvir cada passo.'
  return el('div', 'card paper role', el('h2', '', title),
    t.votes.length > 0 && el('ul', 'accusations', ...t.votes.map((v) => el('li', v.to === t.who ? 'hit' : '', el('b', '', name(v.from)), ' acusou ', el('b', '', v.to === you ? 'você' : name(v.to))))),
    el('p', '', text), close)
}

function caughtCard(mine: boolean, who: string, papers: Paper[], close: HTMLElement) {
  const [title, read, none, end] = mine
    ? ['Era você! Acabou o disfarce', 'Agora todos leem as pistas que você abriu:', 'Você não tinha aberto nenhuma pista. Nem isso.', 'O sino fica com você, e agora você só vence se o grupo vencer.']
    : [`Era ${who}! Acabou o impostor`, `${who} abriu estas pistas. O que está escrito nelas de verdade:`, `${who} não tinha aberto nenhuma pista.`, `${who} fica com o sino e agora só vence se o grupo vencer.`]
  return el('div', 'card paper role', el('h2', '', title), el('p', '', papers.length ? read : none),
    papers.length > 0 && el('ul', 'truths', ...papers.map((p) => el('li', '', el('b', '', `${p.label}. `), p.text.replace(/\n+/g, ' ')))),
    el('p', '', end), close)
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
    const title = `Quem é o impostor? ${left} s`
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
      face.src = image(`face-${p.character}`).src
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
