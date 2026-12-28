import { complaints } from './gestures'
import type { Teller } from './hospital-events'
import { bandages } from './hospital-mummy'
import { capsules, popOut } from './hospital-tube'
import type { GameEvent } from './types'

// What everybody sees and hears in the plot of the doctor on duty.

/** The effect of each gesture, in the order of gestures.ts. */
const noises = ['mime-head', 'mime-belly', 'mime-jump', 'mime-shiver', 'mime-spin', 'baque']
/** The same as bandageTied, in mummy.go. */
const TIED = 4

const complaintOf = (id = 'a') => complaints[id.charCodeAt(0) - 97]
const capsuleOf = (e: GameEvent) => {
  const { name, shape } = capsules[e.turn ?? 0]
  return `cápsula ${name} ${shape}`
}
const colorOf = (id = '') => Number(id.split('-')[1])

export const doctorTellers: Partial<Record<GameEvent['k'], Teller>> = {
  mime(e, { self, play, mime }) {
    play(noises[e.turn ?? 0], 0.8)
    mime(e.who ?? 0, e.turn ?? 0, self)
  },
  'consult-right'(e, { self, who, total, play, toast }) {
    play('exam-ok', 1.1)
    if ((e.turn ?? 0) < total('cotton')) toast(self ? `Era isso: "${complaintOf(e.id)}". O próximo paciente já está na ficha.` : `${who} entendeu: "${complaintOf(e.id)}". A ficha da recepção mudou.`)
  },
  'consult-wrong'(e, { self, who, panel, play, toast, alert, leave }) {
    play('potion-wrong', 1.1)
    if (self && panel === 'consult-desk') leave()
    if (self) alert('Não era isso. Dieta!')
    toast(`${self ? 'Você' : who} entendeu "${complaintOf(e.id)}", e o doutor receitou dieta. A ficha mudou.`)
  },

  'tube-sent'(e, { self, who, view, play, toast }) {
    play('tube-send', 1)
    view.startle('tube-station')
    toast(`${self ? 'Você' : who} mandou uma ${capsuleOf(e)}. Corram para os desvios!`)
  },
  'tube-flip': (_e, { play }) => play('tube-flip', 0.9),
  'tube-pop'(e, { self, who, thing, play, toast, tumble }) {
    play('tube-pop', 1.3)
    if (e.id) popOut(e.id, e.turn ?? 0)
    if (self) tumble(1.2)
    toast(`A ${capsuleOf(e)} saiu pelo lugar errado, n${thing?.label ?? 'o desvio'}${e.who ? `, em cima de ${self ? 'você' : who}` : ''}.`)
  },
  'tube-in'(e, { total, play, toast }) {
    play('tube-in', 1.1)
    const left = total('tube') - (e.turn ?? 0)
    if (left > 0) toast(`Uma cápsula chegou! Falta${left > 1 ? 'm' : ''} ${left}.`)
  },

  'night-door': (_e, { play }) => play('night-door', 0.8),
  'sleeper-bump': (_e, { play }) => play('sleeper-bump', 0.8),
  'sleeper-awake'(_e, { self, who, play, toast }) {
    play('sleeper-coffee', 1.2)
    toast(`${self ? 'Você esbarrou' : `${who} esbarrou`} no paciente. Ele acordou, pediu café e vai recomeçar do início.`)
  },
  'sleeper-out'(_e, { play, toast }) {
    play('sleeper-out', 1.2)
    toast('Ele achou a escada e foi embora dormindo. Já voltou, mas para o começo.')
  },

  bandage(e, { self, who, play, toast }) {
    play('bandage-take', 0.9)
    toast(self ? 'Dê a volta na coluna, no sentido das setas. Só sai a volta que brilha.' : `${who} pegou a ponta ${bandages[colorOf(e.id)].name}.`)
  },
  'bandage-off': (_e, { play }) => play('bandage-off', 1),
  'bandage-under'(e, { self, near, play, toast }) {
    play('bandage-tight', 0.5)
    if (near) toast(`${self ? 'A sua volta' : 'Essa volta'} está presa embaixo da ${bandages[e.turn ?? 0].name}. Ela precisa sair primeiro.`)
  },
  'bandage-tight'(e, { self, who, near, play, toast, alert, tie }) {
    play('bandage-tight', 1.2)
    tie(e.who ?? 0, colorOf(e.id), TIED, self)
    if (self) alert('Apertou! Você ficou preso na coluna.')
    else if (near) toast(`${who} andou para o lado errado e ficou de enfeite na coluna.`)
  },
  'bandage-back'(e, { near, play, toast }) {
    play('bandage-back', 1)
    if (near) toast(`A ponta ${bandages[colorOf(e.id)].name} ficou no chão e se enrolou de novo.`)
  },
}
