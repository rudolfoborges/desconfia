import { clues } from './hospital-clues'
import { clutter, gurney } from './hospital-ram'
import { crank, folder } from './hospital-shelves'
import { bottles, dummy, surgeryLamp } from './hospital-surgery'
import type { PlotLook } from './scenarios'

// The plot `discharge`: the gurney, the prescription, the dead archive and the surgery. The rules are in hospital_discharge.go.

export const discharge: PlotLook = {
  start: 'comeco-hospital',
  letter: { from: 'do fundo da panela', after: 'o boneco sair da cirurgia' },
  props: { ram: gurney, clutter, bottles, crank, folder, dummy, 'surgery-lamp': surgeryLamp },
  panels: {
    bottles: { title: 'Remédios', text: 'Nenhum frasco tem nome, só um rosto. Quem achou a receita lá em cima descreve o dela, e você pega o igual.', leave: 'Largar os remédios' },
    crank: { title: 'Manivela', text: 'Só cabe um corredor aberto. Leia os nomes em voz alta: a letra do corredor é a do sobrenome.', leave: 'Largar a manivela' },
    dummy: { title: 'Cirurgia', text: 'Arraste a pinça até o objeto e volte, sem encostar nas bordas. Barulho em volta faz a mão tremer.', leave: 'Largar a pinça' },
  },
  clues,
}
