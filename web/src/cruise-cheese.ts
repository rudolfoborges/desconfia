import { belt, scanner } from './cruise-belt'
import { clues } from './cruise-clues'
import { chute, crane } from './cruise-crane'
import { hotline, radio } from './cruise-customs'
import { stash } from './cruise-stash'
import type { PlotLook } from './scenarios'

// Queijo clandestino: the scent, the x-ray, the crane and the customs. The rules are in cruise_cheese.go.

export const cheese: PlotLook = {
  start: 'comeco-cheese',
  letter: { from: 'do fundo da panela', after: 'a alfândega liberar o navio' },
  props: { stash, belt, scanner, crane, chute, radio, hotline },
  panels: {
    scanner: { title: 'Raio X', text: 'Só você vê o que há dentro das malas, e só quem está na esteira vê a cor. Diga o que vem vindo, e em que ordem.', leave: 'Sair da tela' },
    hotline: { title: 'O fiscal', text: 'Não existe resposta certa. Invente, conte para todos e não esqueça: ele vai perguntar de novo, a outra pessoa.', leave: 'Desligar na cara dele' },
  },
  clues,
}
