import { clues } from './cruise-clues'
import { diva } from './cruise-diva'
import { tower } from './cruise-glasses'
import { hatch, lamp } from './cruise-mirrors'
import { machine, prompter } from './cruise-stage'
import type { PlotLook } from './scenarios'

// The plot `karaoke`: the diva, the tower of glasses, the light and the song. The rules are in cruise_karaoke.go.

export const karaoke: PlotLook = {
  start: 'comeco-karaoke',
  letter: { from: 'do fundo da panela', after: 'o show acabar' },
  props: { diva, 'glass-tower': tower, 'stage-lamp': lamp, hatch, karaoke: machine, prompter },
  panels: {
    karaoke: { title: 'O karaokê', text: 'Falta uma palavra em cada verso, e ela só aparece na tela da ponte. Escute quem está lá e escolha antes de o tempo acabar. As outras também rimam.', leave: 'Largar o microfone' },
    prompter: { title: 'A letra', text: 'Só você está vendo a palavra que falta. Grite para quem está no palco, um verso de cada vez.', leave: 'Sair da tela' },
  },
  clues,
}
