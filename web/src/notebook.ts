import { button, el } from './dom'
import type { Clue, ClueState, Kind, Memo, Notebook, Puzzle, Question } from './types'

/** What the notebook needs to know to draw itself. */
export interface CaseView {
  questions: Question[]
  clues: Clue[]
  puzzles: Puzzle[]
  book: Notebook
  you: number
  players: { id: number; name: string; on: boolean }[]
  /** Where the letter that confirms a clue comes from, and what has to happen before the vote. */
  letter: { from: string; after: string }
  /** undefined when the match has no saboteur. */
  saboteur?: boolean
  /** How many clues the impostor may open now. */
  rights?: number
}

export interface CaseActions {
  vote(code: string): void
  letter(id: string): void
  tap(): void
  close(): void
}

type Page = 'notes' | 'clues' | 'answer'

/** The poem gives the order of the others, so it comes first; the note of the safe is already in the past. */
const memoOrder: Kind[] = ['picture', 'book', 'letter', 'mark', 'safe', 'torn']

/** What the person has already read, to look up without going back there. Without kinds, it shows everything. */
export function memoList(memos: Memo[], kinds: Kind[] = memoOrder) {
  const list = el('ul', 'memos')
  list.tabIndex = 0 // scrolls with the keyboard
  list.setAttribute('aria-label', 'Suas anotações')
  for (const kind of memoOrder.filter((k) => kinds.includes(k))) {
    for (const m of memos) if (m.kind === kind) list.append(el('li', '', el('b', '', m.title), ...m.text.split('\n\n').map((t) => el('p', '', t))))
  }
  return list
}

/** What the saboteur may tell instead of the clue. */
export function lieNote(lie: string) {
  return el('div', 'lie', el('b', '', 'Sua mentira'), ...lie.split('\n\n').map((t) => el('p', '', t)))
}

/** The crossed out lines survive a lost connection, but not a new match. */
const STORE = 'desconfia:struck'

/** The notebook: what the person has read, the clues of the crime and the answer that is being put together. */
export class NotebookPanel {
  card = el('div', 'card notebook')
  private page: Page = 'notes'
  private reading = ''
  private held = 0
  private struck: Set<string>
  private choice: number[] = []
  private view?: CaseView

  constructor(private actions: CaseActions) {
    this.struck = new Set(JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as string[])
  }

  /** A new match, a blank notebook. */
  reset() {
    this.struck.clear()
    this.choice = []
    this.reading = ''
    this.held = 0
    this.page = 'notes'
    sessionStorage.removeItem(STORE)
  }

  private save() {
    sessionStorage.setItem(STORE, JSON.stringify([...this.struck]))
  }

  open(view: CaseView) {
    const mine = view.book.clues.filter((c) => c.owner === view.you).length
    if (view.book.voting) this.page = 'answer'
    else if (mine > this.held) this.page = 'clues' // has just got one: it is the one to read again
    this.held = mine
    this.update(view)
    return this.card
  }

  update(view: CaseView) {
    // Whoever comes back after a fall finds the vote again.
    if (view.book.mine && !this.choice.length) this.choice = [...view.book.mine]
    this.view = view
    this.paint()
  }

  private paint() {
    const { book } = this.view!
    const name = (b: Element | null) => b?.getAttribute('aria-label') ?? b?.textContent
    const focused = this.card.contains(document.activeElement) && name(document.activeElement)
    const tab = (page: Page, text: string) => {
      const b = button(text, 'tab', () => {
        this.actions.tap()
        this.page = page
        this.paint()
      })
      b.setAttribute('aria-pressed', String(this.page === page))
      return b
    }
    const close = button('Fechar', 'quiet', () => this.actions.close())
    close.dataset.focus = ''
    const side = el('div', 'book-side', el('div', 'tabs', tab('notes', 'Anotações'), tab('clues', 'Pistas'), tab('answer', 'Resposta')), ...(this.page === 'answer' ? this.ballot() : [this.advice()]), close)
    this.card.classList.toggle('voting', book.voting)
    this.card.replaceChildren(this.page === 'notes' ? this.notes() : this.page === 'clues' ? this.clueList() : this.options(), side)
    // Whoever only uses the keyboard stays where they were.
    if (focused) [...this.card.querySelectorAll('button')].find((b) => name(b) === focused)?.focus({ preventScroll: true })
  }

  private notes() {
    const { memos } = this.view!.book
    return el('div', 'book-main notes', memos.length ? memoList(memos) : el('p', '', 'Tudo que você ler por aí fica anotado aqui: livros, cartas, quadros e rabiscos.'))
  }

  private advice() {
    const { book, saboteur, rights } = this.view!
    if (this.page === 'notes') return el('p', 'status ok', 'Só você vê as suas anotações. O que os outros leram, eles contam. Ou não.')
    if (saboteur) return el('p', 'status', `Você é o impostor. ${rights ? 'Cumpriu a tarefa: já pode abrir uma pista.' : 'Só abre uma pista depois de uma tarefa.'} Conte o que quiser: o jogo sugere uma mentira.`)
    if (saboteur === false && book.clues.some((c) => c.owner)) return el('p', 'status ok', 'Você é inocente. Perguntem uns aos outros, porque alguém pode estar mentindo.')
    return el('p', 'status ok', book.clues.some((c) => c.text)
      ? 'Conte ao grupo o que você leu. Do jeito que quiser.'
      : 'Só quem pega a pista consegue ler. Uma por pessoa em cada enigma.')
  }

  private nameOf = (id: number) => (id === this.view!.you ? 'você' : this.view!.players.find((p) => p.id === id)?.name ?? 'alguém que saiu')

  private fate(clue: Clue, now: ClueState) {
    if (now.open) return 'aberta a todos'
    if (now.owner) return `com ${this.nameOf(now.owner)}`
    return now.out ? 'sem dono!' : `depois do enigma ${this.view!.puzzles.find((p) => p.id === clue.puzzle)?.label.toLowerCase()}`
  }

  private clueList() {
    const { questions, clues, book } = this.view!
    const state = (id: string) => book.clues.find((c) => c.id === id)!
    if (!this.reading) this.reading = clues.find((c) => state(c.id).text)?.id ?? ''
    const list = el('ul', 'clues')
    for (const q of questions) {
      for (const clue of clues.filter((c) => c.question === q.id)) {
        const now = state(clue.id)
        const b = button('', `clue ${now.text ? 'mine' : now.out && !now.owner ? 'loose' : ''}`, () => {
          this.actions.tap()
          this.reading = clue.id
          this.paint()
        })
        b.append(el('b', '', q.label), el('span', '', clue.label), el('small', '', this.fate(clue, now)))
        b.setAttribute('aria-pressed', String(this.reading === clue.id))
        list.append(el('li', '', b))
      }
    }
    const picked = clues.find((c) => c.id === this.reading)
    const now = picked && state(picked.id)
    const text = !picked || !now
      ? 'Resolvam os enigmas. Cada um solta duas pistas sobre o crime.'
      : now.text || (now.owner ? `Só ${this.nameOf(now.owner)} pode ler. Pergunte, e torça para ser verdade.`
        : now.out ? 'Ninguém pegou ainda. Ela brilha perto do enigma que vocês resolveram.'
          : 'Esta pista ainda não apareceu.')
    const paper = el('div', 'paper-page', picked && el('h3', '', picked.label), ...text.split('\n\n').map((t) => el('p', '', t)), now?.lie && lieNote(now.lie))
    paper.setAttribute('aria-live', 'polite')
    return el('div', 'book-main clue-page', list, paper)
  }

  private options() {
    const { questions, book } = this.view!
    return el('div', 'book-main options', ...questions.map((q, i) => {
      const list = el('ul', '')
      q.options.forEach((name, n) => {
        const key = `${q.id}:${n}`
        const out = this.struck.has(key)
        const strike = () => {
          this.actions.tap()
          if (!this.struck.delete(key)) this.struck.add(key)
          this.save()
          this.paint()
        }
        const pick = button(name, 'option', () => {
          if (!book.voting) return strike()
          this.actions.tap()
          this.choice[i] = n
          if (this.struck.delete(key)) this.save()
          this.paint()
        })
        if (book.voting) pick.setAttribute('aria-pressed', String(this.choice[i] === n))
        const cut = button('×', 'cut', strike)
        cut.setAttribute('aria-label', `Riscar ${name}`)
        cut.setAttribute('aria-pressed', String(out))
        list.append(el('li', out ? 'out' : '', pick, cut))
      })
      return el('div', book.tied.includes(q.id) ? 'tied' : '', el('h3', '', q.label), list)
    }))
  }

  private ballot() {
    const { questions, book, players, you, letter } = this.view!
    if (!book.voting) return [el('p', 'status ok', `Risque o que as pistas eliminam. A resposta só vale depois que ${letter.after}.`)]
    const ready = questions.every((_, i) => this.choice[i] !== undefined)
    const sent = book.voted.includes(you)
    const same = sent && questions.every((_, i) => this.choice[i] === book.mine?.[i])
    const waiting = players.filter((p) => p.on && !book.voted.includes(p.id)).map((p) => (p.id === you ? 'você' : p.name))
    const tied = questions.filter((q) => book.tied.includes(q.id)).map((q) => q.label.toLowerCase())
    const text = tied.length && !book.voted.length
      ? `Empatou em ${new Intl.ListFormat('pt-BR').format(tied)}. Conversem e votem de novo.`
      : book.voted.length ? `Falta votar: ${waiting.join(', ')}.` : 'Vale a maioria, e só há uma chance.'
    const status = el('p', `status ${tied.length ? '' : 'ok'}`, text)
    status.setAttribute('aria-live', 'polite')
    const send = button(same ? 'Voto enviado' : sent ? 'Trocar meu voto' : 'Votar', 'primary', () => this.actions.vote(this.choice.join('')))
    send.disabled = !ready || same
    return [status, send]
  }
}

/** The letter of the last puzzle: the group chooses a clue for everybody to read the original. */
export function letterCard({ clues, questions, book, you, players }: CaseView, actions: CaseActions) {
  const found = clues.filter((c) => book.clues.some((s) => s.id === c.id && s.owner && !s.open))
  const close = button('Decidir depois', 'quiet', () => actions.close())
  close.dataset.focus = ''
  return el('div', 'card letter', el('div', 'letter-text',
    el('h2', '', 'A carta do assassino'),
    el('p', '', found.length
      ? 'Ela confirma uma pista, uma vez só. Combinem qual: todos vão ler o original.'
      : 'Ela confirma uma pista que alguém já pegou, e ninguém pegou nenhuma. Achem uma e voltem.'),
    close), el('ul', 'letter-list', ...found.map((c) => {
    const owner = book.clues.find((s) => s.id === c.id)!.owner
    const b = button('', 'clue', () => actions.letter(c.id))
    b.append(el('b', '', questions.find((q) => q.id === c.question)!.label), el('span', '', c.label),
      el('small', '', `com ${owner === you ? 'você' : players.find((p) => p.id === owner)?.name ?? 'alguém que saiu'}`))
    return el('li', '', b)
  })))
}
