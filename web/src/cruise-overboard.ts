import { clues } from './cruise-clues'
import { helm } from './cruise-helm'
import { hole, pump } from './cruise-leak'
import { drain, runawayMelon } from './cruise-melon'
import { launcher, searchlight } from './cruise-rescue'
import type { PlotLook } from './scenarios'

// The plot `overboard`: the rescue, the melon, the leak and the helm. The rules are in cruise_overboard.go.

export const overboard: PlotLook = {
  start: 'comeco-overboard',
  letter: { from: 'do fundo da panela', after: 'o navio passar pelas pedras' },
  props: { searchlight, launcher, melon: runawayMelon, drain, hole, pump, helm },
  panels: {
    helm: { title: 'O leme', text: 'Daqui não se vê nada: as gaivotas chegaram antes no vidro. Quem está na proa, lá fora, vê as pedras. Gire para o lado que gritarem.', leave: 'Largar o leme' },
  },
  crooked: { f: 0, x1: 9.2, z1: 0.3, x2: 20.4, z2: 12.7 },
  clues,
}
