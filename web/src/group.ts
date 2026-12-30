import { image } from './assets'
import { isBlocked } from './blocked'
import { characterOf } from './characters'
import { button, el } from './dom'
import type { PlayerState } from './types'

// The panel of the group: block somebody, or report them to who makes the game.

/** The same ids as in server/internal/rooms/report.go. */
const reasons = {
  insult: 'Ofensa ou ameaça',
  harassment: 'Assédio ou conteúdo sexual',
  hate: 'Preconceito ou ódio',
  nickname: 'Apelido ofensivo',
  other: 'Outra coisa',
}

interface GroupActions {
  block(id: number, on: boolean): void
  report(id: number, reason: string): void
  tap(): void
}

/** How long to wait for the server before saying that the report did not get there. */
const PATIENCE = 6000

export class GroupCard {
  readonly card = el('div', 'card group')
  private players: PlayerState[] = []
  private you = 0
  private key = ''
  /** Who is being reported, while the person picks the reason. */
  private about = 0
  private sent = new Set<number>()
  private waiting = 0
  private status = el('p', 'status')

  constructor(private actions: GroupActions, private close: HTMLElement) {
    this.status.setAttribute('role', 'status')
  }

  update(players: PlayerState[], you: number) {
    this.players = players
    this.you = you
    const key = players.map((p) => `${p.id}${p.name}${p.character}${p.on}${isBlocked(p.id)}`).join()
    if (key === this.key) return
    this.key = key
    if (!this.about) this.list()
    else if (!this.of(this.about)) this.back()
  }

  /** The server wrote the report down. */
  reported(id: number) {
    clearTimeout(this.waiting)
    this.sent.add(id)
    this.back('Denúncia enviada. Obrigado por avisar.')
  }

  stop() {
    clearTimeout(this.waiting)
  }

  private of = (id: number) => this.players.find((p) => p.id === id)

  private back(text = '') {
    this.about = 0
    this.status.textContent = text
    this.list()
  }

  private list() {
    const others = this.players.filter((p) => p.id !== this.you)
    const rows = others.map((p) => {
      const face = el('img')
      face.src = image(`face-${p.character}`).src
      face.alt = characterOf(p.character).label
      const blocked = isBlocked(p.id)
      const block = button(blocked ? 'Desbloquear' : 'Bloquear', '', () => {
        this.actions.tap()
        this.actions.block(p.id, !blocked)
      })
      block.setAttribute('aria-label', `${block.textContent} ${p.name}`)
      const report = button(this.sent.has(p.id) ? 'Denunciado' : 'Denunciar', '', () => {
        this.actions.tap()
        this.ask(p)
      })
      report.disabled = this.sent.has(p.id)
      report.setAttribute('aria-label', `Denunciar ${p.name}`)
      const row = el('li', blocked ? 'blocked' : '', face, el('span', '', el('b', '', p.name), blocked && el('small', '', 'Vocês não se ouvem'), !p.on && !blocked && el('small', '', 'caiu')), block, report)
      row.style.setProperty('--tint', characterOf(p.character).tint)
      return row
    })
    this.card.replaceChildren(
      el('div', 'group-head', el('h2', '', 'O grupo'), this.close),
      el('p', '', others.length ? 'Bloquear corta a voz entre vocês e esconde o apelido, sem avisar.' : 'Só tem você na sala.'),
      others.length ? el('ul', 'group-list', ...rows) : '',
      this.status)
  }

  private ask(p: PlayerState) {
    this.about = p.id
    this.status.textContent = ''
    let reason = ''
    const send = button('Enviar denúncia', 'primary', () => {
      this.actions.tap()
      send.disabled = true
      this.status.textContent = 'Enviando…'
      this.actions.report(p.id, reason)
      this.waiting = window.setTimeout(() => {
        send.disabled = false
        this.status.textContent = 'A denúncia não chegou. Tente de novo, ou use o contato que está nos termos de uso.'
      }, PATIENCE)
    })
    send.disabled = true
    const choices = Object.entries(reasons).map(([id, text]) => {
      const b = button(text, '', () => {
        this.actions.tap()
        reason = id
        send.disabled = false
        for (const other of choices) other.setAttribute('aria-pressed', String(other === b))
      })
      b.setAttribute('aria-pressed', 'false')
      return b
    })
    const group = el('div', 'reasons', ...choices)
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', 'Motivo')
    this.card.replaceChildren(
      el('h2', '', `Denunciar ${p.name}`), group,
      el('p', 'small', 'Quem faz o jogo recebe o motivo, o código da sala e o número da pessoa. A conversa não é gravada. Vocês dois também param de se ouvir.'),
      this.status, el('div', 'choices', send, button('Voltar', 'quiet', () => {
        clearTimeout(this.waiting)
        this.actions.tap()
        this.back()
      })))
  }
}
