import type { Teller } from './hospital-events'
import { throwFrom } from './hospital-heart'
import { splash, takeOff } from './hospital-jelly'
import { MARKS } from './hospital-laughter'
import type { GameEvent } from './types'

// What everybody sees and hears in the plot of the line that never moves.

export const queueTellers: Partial<Record<GameEvent['k'], Teller>> = {
  ticket(_e, { self, who, near, play, toast }) {
    play('ticket-print', 0.9)
    if (self) toast('Esta senha é só sua. Decore e não conte a ninguém!')
    else if (near) toast(`${who} pegou uma senha.`)
  },
  'ticket-open'(_e, { near, play, toast }) {
    play('ticket-ding', 1)
    if (near) toast('O guichê abriu. Silêncio! Da menor senha para a maior.')
  },
  'ticket-beat': (_e, { play }) => play('ticket-stamp', 0.6),
  'ticket-right'(e, { self, who, near, play, toast }) {
    play('ticket-ding', 1)
    if (near) toast(`Senha ${e.turn}: ${self ? 'você' : who}. Certinho!`)
  },
  'ticket-bones': (_e, { play }) => play('ticket-relief', 0.9),
  'ticket-row'(e, { total, play, toast }) {
    play('ticket-row', 1)
    const left = total('ticket') - (e.turn ?? 0)
    toast(`Fila completa! Falta${left > 1 ? 'm' : ''} ${left}. Olhem as senhas novas.`)
  },
  'ticket-wrong'(e, { self, who, view, play, toast }) {
    play('ticket-wrong', 1)
    view.startle('ticket-window')
    const blamed = self ? 'você' : who
    toast(e.turn ? `Era a vez da senha ${e.turn}. A moça do guichê olhou feio para ${blamed}. Senhas novas!` : `Barulho demais! A moça do guichê culpou ${blamed} e trocou todas as senhas.`)
  },
  'ticket-shush'(e, { self, who, near, view, play, toast, alert }) {
    play('ticket-shush', 1)
    view.startle('ticket-window')
    if (self) alert('Psiu!')
    if (!e.turn || !near) return
    toast(`${self ? 'Você fez' : `${who} fez`} barulho. Mais ${e.turn} e as senhas mudam.`)
  },

  'jelly-on': (_e, { play }) => play('jelly-step', 0.8),
  'jelly-jump'(e, { play }) {
    takeOff(e.who ?? 0, e.turn ?? 0, e.y ?? 0.3, e.x ?? 0)
    play('jelly-jump', 0.7 + (e.turn ?? 0) * 0.1)
  },
  'jelly-land'(e, { play }) {
    splash(e.x ?? 0, e.turn ?? 0)
    play('jelly-land', 0.6 + (e.turn ?? 0) * 0.12)
  },
  'jelly-stuck'(_e, { self, who, near, play, toast, alert }) {
    play('jelly-stuck', 1)
    if (self) alert('Cedo demais! A gelatina prendeu você.')
    else if (near) toast(`${who} grudou na gelatina até o joelho.`)
  },
  'jelly-key'(e, { self, who, total, play, toast }) {
    play('jelly-key', 1.1)
    const left = total('jelly') - (e.turn ?? 0)
    if (left > 0) toast(`${self ? 'Você pegou' : `${who} pegou`} uma chave no teto e perdeu o embalo! Falta${left > 1 ? 'm' : ''} ${left}, mais no alto.`)
  },

  'heart-take'(_e, { self, who, play, toast }) {
    play('heart-take', 1)
    toast(self ? 'O coração entrou em pânico! Olhe para alguém e jogue.' : `${who} pegou o coração. Espalhem-se até o arquivo e olhem para quem joga!`)
  },
  'heart-throw'(e, { you, who, at, play, alert }) {
    throwFrom(at, e.y ?? 0.6)
    play('heart-throw', 1)
    if (e.turn === you) alert(`Pegue! Olhe para ${who}.`)
  },
  'heart-catch': (_e, { play }) => play('heart-catch', 1),
  'heart-bonk'(_e, { self, who, play, toast, tumble }) {
    play('heart-bonk', 1.2)
    if (self) tumble(1.1)
    toast(self ? 'O coração acertou a sua cabeça e fugiu.' : `${who} levou o coração na cabeça, e ele fugiu.`)
  },
  'heart-loose'(_e, { self, who, play, toast }) {
    play('heart-loose', 1.1)
    toast(self ? 'Tempo demais na sua mão: o coração escapou e saiu quicando.' : `O coração escapou da mão de ${who} e saiu quicando para a gaveta.`)
  },
  'heart-in': (_e, { play }) => play('heart-in', 1.2),

  'laugh-mark'(e, { view, play, toast }) {
    play('laugh-gas', 1.1)
    view.startle('laugh-meter')
    const left = MARKS - (e.turn ?? 0)
    if (left > 0) toast(`O gerador soltou um gás. Falta${left > 1 ? 'm' : ''} ${left} marca${left > 1 ? 's' : ''}, e a voz de vocês afinou.`)
  },
  'laugh-grave'(_e, { self, who, play, toast, alert }) {
    play('laugh-grave', 0.9)
    if (self) alert('Você está sério. Olhe para alguém e ria!')
    else toast(`${who} está com cara séria, e o ponteiro está descendo.`)
  },
}
