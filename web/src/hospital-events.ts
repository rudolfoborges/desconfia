import { bracelets } from './hospital-airlock'
import { doctorTellers } from './hospital-doctor-events'
import { vialTastes } from './hospital-guinea'
import { hospitalPuzzles } from './hospital-puzzles'
import { queueTellers } from './hospital-queue-events'
import type { HouseView } from './house'
import { illnesses } from './outbreak'
import type { GameEvent, Spot, Thing } from './types'

// What everybody sees and hears when something happens in a puzzle of the hospital.

export interface Happening {
  view: HouseView
  /** Who did it, by name, and whether it was this person. */
  who: string
  self: boolean
  /** The number of this person. */
  you: number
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
  /** This body jumps, on the screens of the others. */
  hop(id?: number): void
  /** Somebody makes a gesture of the consultation. */
  mime(id: number, gesture: number, self: boolean): void
  /** The bandage holds this one for some seconds. */
  tie(id: number, end: number, seconds: number, self: boolean): void
  /** Closes the panel, which the server has already closed. */
  leave(): void
  /** Shakes the open panel, or pushes what the hand holds in it. */
  shake(): void
  jolt(kind: string, dx?: number, dy?: number): void
}

export type Teller = (e: GameEvent, h: Happening) => void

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

const zero: typeof tellers = {
  sipped(e, { self, who, panel, play, toast, leave }) {
    const n = (e.turn ?? 0) + 1
    if (self && panel === 'vials') leave()
    play('vial-gulp', 1)
    toast(self ? `Gosto de ${vialTastes[n - 1]}. Você não sente nada diferente. Pergunte aos outros!` : `${who} provou o frasco ${n}. Olhem bem: o que mudou?`)
  },
  'vials-checked'(e, { self, panel, total, play, toast, shake, leave }) {
    const [right, need] = [e.turn ?? 0, total('guinea')]
    if (right === need) return
    play('vial-splash', 1.1)
    if (panel === 'vial-chart') self ? leave() : shake()
    toast(`${right > 1 ? `${right} rótulos certos` : right ? 'Só 1 rótulo certo' : 'Nenhum rótulo certo'}, de ${need}. Um frasco estourou em quem estava perto.`)
  },

  'hic-on'(_e, { self, who, play, toast, alert }) {
    play('soluco', 1.2)
    if (self) alert('Você está com soluço!')
    toast(self ? 'O raio X não aceita ninguém pulando. Só um susto cura. Continue andando, distraia-se.' : `${who} está com soluço. Suma da vista e apareça de repente, bem na frente.`)
  },
  'hic-jump': (e, { self, who, nameOf, toast }) => toast(`O soluço cansou de ${nameOf(e.turn)} e foi para ${self ? 'você' : who}.`),
  'hic-caught'(e, { self, who, nameOf, play, toast, alert }) {
    play('hic-caught', 1.1)
    if (self) alert('Viram você chegando. Agora o soluço é seu!')
    else toast(e.turn && nameOf(e.turn) === 'Você' ? `Você viu ${who} chegando. O soluço mudou de dono.` : `${nameOf(e.turn)} viu ${who} chegando, e o soluço mudou de dono.`)
  },
  'hic-scared'(e, { self, who, nameOf, hop, play, toast, alert, tumble }) {
    play('hic-scare', 1.3)
    hop(e.who)
    if (self) {
      alert('BU!')
      tumble(0.8)
    }
    const by = nameOf(e.turn)
    const scared = self ? 'você' : who
    if (e.id === 'cured') toast(`${by} assustou ${scared}, e o soluço passou! Agora o raio X aceita uma foto.`)
    else toast(`${by} assustou ${scared}! Melhorou. O próximo susto precisa ser em outro lugar.`)
  },

  dish(e, { self, who, play, toast }) {
    play('dish-touch', 1)
    if (!self) toast(`${who} pôs o dedo no pratinho e pegou ${illnesses[e.id!].name.toLowerCase()}.`)
  },
  blended(e, { self, who, nameOf, play, toast }) {
    play('germ-mix', 1.1)
    toast(`${self ? 'Você' : who} e ${nameOf(e.turn).replace('Você', 'você')} se esbarraram: nasceu ${illnesses[e.id!].name.toLowerCase()}, em ${self ? 'você' : who}.`)
  },
  'blend-wrong'(e, { play, toast, alert }) {
    play('germ-burst', 1.3)
    alert('Ninguém pediu essa cor!')
    toast(`${illnesses[e.id!].name} se espalhou. Passa em alguns segundos.`)
  },
  'blend-right'(e, { self, who, total, play, toast }) {
    play('exam-ok', 1.1)
    if ((e.turn ?? 0) < total('blend')) toast(`O exame ficou com o germe de ${self ? 'você' : who}. Agora ele quer outra cor.`)
  },

  'airlock-run'(e, { play, toast }) {
    play('airlock-start', 1.1)
    toast(`Travessia começando! São ${e.id} para passar, e cabem ${e.turn} por vez. Pulseiras iguais não podem ficar a sós.`)
  },
  'airlock-turn': (_e, { play }) => play('airlock-hiss', 1.1),
  'airlock-alarm'(e, { play, toast, alert }) {
    play('airlock-alarm', 1.2)
    if (e.id === 'pair') alert(`Duas pulseiras ${bracelets[e.turn ?? 1].name}s ficaram a sós!`)
    toast(e.id === 'pair' ? 'O alarme tocou, e o vapor jogou todo mundo de volta. De novo!' : e.id === 'time' ? 'O tempo acabou, e o vapor jogou todo mundo de volta. De novo!' : 'Faltou gente na contagem, e a travessia parou. Comecem de novo.')
  },
  chair(_e, { self, who, thing, play, toast }) {
    play('junk-shove', 0.7)
    if (!self && thing) toast(`${who} está empurrando ${thing.label}.`)
  },
}
Object.assign(tellers, zero, doctorTellers, queueTellers)

/** Says what happened, if it is something of the hospital. */
export function tellHospital(e: GameEvent, h: Happening) {
  tellers[e.k]?.(e, h)
}
