import { hospitalPuzzles } from './hospital-puzzles'
import type { HouseView } from './house'
import type { GameEvent, Spot, Thing } from './types'

// What everybody sees and hears when something happens in a puzzle of the hospital.

export interface Happening {
  view: HouseView
  /** Who did it, by name, and whether it was this person. */
  who: string
  self: boolean
  at: Spot
  thing?: Thing
  /** This person hears it well: is on the same floor and not far. */
  near: boolean
  /** The panel that is open. */
  panel: string
  nameOf(id?: number): string
  /** How many of something the puzzle asks for. */
  total(puzzle: string): number
  play(name: string, loud?: number): void
  hint(id: string, wait?: number): void
  toast(text: string): void
  alert(text: string): void
  tumble(seconds: number, along?: [number, number]): void
  /** Shakes the open panel, or pushes what the hand holds in it. */
  shake(): void
  jolt(kind: string, dx?: number, dy?: number): void
}

type Teller = (e: GameEvent, h: Happening) => void

/** "o soro" becomes "do soro" and "no soro". */
const joined = (letter: 'd' | 'n', label = 'a tralha') => letter + label

const tellers: Partial<Record<GameEvent['k'], Teller>> = {
  'ram-on'(_e, { self, who, play, toast }) {
    play('gurney-lie', 1)
    toast(self ? 'Você deitou na maca. Grite o que está no caminho!' : `${who} deitou na maca. Empurrem por trás, correndo, e tirem as tralhas da frente!`)
  },
  clutter: (_e, { play }) => play('junk-shove', 1),
  'clutter-back'(_e, { near, thing, play, toast }) {
    play('junk-shove', 0.7)
    if (near && thing) toast(`${thing.label[0].toUpperCase()}${thing.label.slice(1)} voltou para o meio do caminho.`)
  },
  'ram-over'(_e, { self, who, play, toast, tumble }) {
    play('baque', 1.2)
    if (self) tumble(1.4, [-1, 0])
    toast(self ? 'A maca passou por cima de você. Ela tem preferência.' : `A maca passou por cima de ${who}.`)
  },
  'ram-crash'(e, { self, who, thing, view, play, toast, tumble }) {
    play('gurney-crash', 1.1)
    view.startle('ram')
    if (self) tumble(1.7, [-1, 0])
    toast(!e.who ? `A maca bateu ${joined('n', thing?.label)}.` : `${self ? 'Você' : who} voou por cima ${joined('d', thing?.label)}!`)
  },
  'ram-weak'(e, { view, play, toast }) {
    play('gurney-bonk', 1)
    view.startle('ram')
    toast(e.text === 'empty' ? 'Maca vazia não tem peso. Alguém precisa deitar nela.' : 'Devagar demais: a porta nem percebeu. Empurrem correndo, e de mais longe.')
  },
  'ram-hit'(_e, { view, play, alert }) {
    play('gurney-crash', 1.4)
    view.startle('ram')
    alert('A porta amassou! Mais uma igual a essa.')
  },
  'ram-landed'(_e, { self, who, play, toast, tumble }) {
    play('gurney-crash', 1)
    if (self) tumble(1.3, [-1, 0])
    toast(self ? 'Você chegou ao subsolo. De bruços, mas chegou.' : `${who} chegou ao subsolo primeiro. Pelo barulho, de cara.`)
  },

  'bottle-wrong'(_e, { self, who, panel, play, toast, shake }) {
    play('potion-wrong', 1.1)
    if (panel === 'bottles') shake()
    toast(`${self ? 'Você' : who} provou o remédio errado. Os frascos trocaram de lugar.`)
  },
  'bottle-right'(e, { total, play, toast }) {
    play('potion-right', 1.1)
    if ((e.turn ?? 0) < total('scrawl')) toast('Remédio certo! O médico já rabiscou outra receita, em outro lugar.')
  },
  footprints: (_e, { toast }) => toast('O médico deixou pegadas no primeiro andar. Pisem nelas e olhem para a frente.'),

  rolling(_e, { near, play, alert }) {
    play('shelf-roll', 1.2)
    if (near && hospitalPuzzles.squeezed) alert('A estante está fechando. Saia daí!')
  },
  shaped(e, { self, who, play, toast, alert }) {
    if (e.id === 'flat') {
      play('flatten', 1.2)
      if (self) alert('Você virou uma folha de papel.')
      else toast(`O corredor fechou, e ${who} saiu dele como uma folha de papel.`)
      return
    }
    play('puff-up', 0.9)
    if (self) toast('Você voltou a ter volume.')
  },
  'file-wrong'(e, { self, who, play, toast }) {
    play('sneeze-rocket', 0.8)
    toast(`${self ? 'Você' : who} abriu a ficha de ${e.text}. Ninguém pediu essa, e saiu 32 anos de poeira.`)
  },
  'file-right'(e, { self, who, play, toast }) {
    play('livro-puxa', 1.1)
    toast(`${self ? 'Você' : who} achou a ficha de ${e.text}!`)
  },

  grabbed(_e, { near, play, toast, self }) {
    play('dummy-grab', 1.1)
    if (near && !self) toast('Pegou! Agora precisa voltar pelo mesmo caminho.')
  },
  jolt(_e, { view, near, self, who, play, toast, jolt }) {
    play('dummy-scream', 1.2)
    view.startle('dummy')
    jolt('buzz')
    if (near) toast(`${self ? 'Você' : who} encostou na borda, e o boneco gritou. Do começo!`)
  },
  extracted(e, { self, who, play, toast }) {
    play('dummy-pop', 1.2)
    toast(`${self ? 'Você' : who} tirou ${e.text} do boneco!`)
  },
  tremor(e, { near, self, who, nameOf, play, toast, jolt }) {
    play('dummy-wobble', 0.8)
    jolt('tremor', e.x, e.z)
    if (!near) return
    const loud = nameOf(e.turn)
    toast(e.turn === e.who ? `${self ? 'Você riu, e a sua' : `${who} riu, e a própria`} mão tremeu.` : `${loud} fez barulho, e ${self ? 'a sua mão' : `a mão de ${who === 'Você' ? 'você' : who}`} tremeu.`)
  },
}

/** Says what happened, if it is something of the hospital. */
export function tellHospital(e: GameEvent, h: Happening) {
  tellers[e.k]?.(e, h)
}
