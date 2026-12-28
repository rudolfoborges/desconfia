import { airlockButton, airlockLever, quarantineChair } from './hospital-airlock'
import { dish, microscope } from './hospital-blend'
import { vialChart, vials } from './hospital-guinea'
import { hiccupMark, scanDesk } from './hospital-hiccups'
import { zeroClues } from './hospital-zero-clues'
import type { PlotLook } from './scenarios'

// The plot `patient-zero`: the vials, the hiccups, the blend and the quarantine. The rules are in hospital_zero.go.

export const zero: PlotLook = {
  start: 'comeco-hospital',
  letter: { from: 'do fundo da panela', after: 'todos atravessarem a quarentena' },
  props: { vials, 'vial-chart': vialChart, hiccups: hiccupMark, 'scan-desk': scanDesk, dish, microscope, airlock: airlockButton, 'airlock-lever': airlockLever, 'quarantine-chair': quarantineChair },
  panels: {
    vials: { title: 'Frascos', text: 'Escolha um e prove. Você não vai sentir nada: quem vê o que mudou são os outros. O efeito só passa com o frasco contrário.', leave: 'Não provar nada' },
    'vial-chart': { title: 'Ficha', text: 'Escolha o frasco e o rótulo dele. Seis têm efeito, em pares contrários, e um é só água.', leave: 'Largar a ficha' },
    microscope: { title: 'Exame', text: 'Os pratinhos do subsolo têm vermelho, amarelo e azul. Duas pessoas com germes diferentes se esbarram, e as cores se misturam em uma delas.', leave: 'Largar o microscópio' },
  },
  clues: zeroClues,
}
