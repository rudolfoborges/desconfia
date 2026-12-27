import { clues } from './cruise-clues'
import { compass, motor, pipe } from './cruise-magnet'
import { mapTable } from './cruise-map-table'
import { sand, springboard } from './cruise-sandpit'
import { tide } from './cruise-tide'
import type { PlotLook } from './scenarios'

// A ilha que não está no mapa: the torn map, the sand, the magnet and the refloating. The rules are in cruise_island.go.

export const island: PlotLook = {
  start: 'comeco-island',
  letter: { from: 'do fundo da panela', after: 'o navio desencalhar' },
  props: { 'map-table': mapTable, sand, springboard, compass, motor, pipe, tide },
  panels: {
    'map-table': { title: 'Mapa rasgado', text: 'Aqui só entra pedaço virado para baixo. Quem viu as bordas diz quem é vizinho de quem, e o grupo decide a ordem, da esquerda para a direita.', leave: 'Sair da mesa' },
    springboard: { title: 'Trampolim', text: 'Só daqui se vê o desenho que o avião entende. Guie quem está na areia: quem para, afunda e marca.', leave: 'Descer' },
    compass: { title: 'Bússola', text: 'Na casa de máquinas, as pernas obedecem à ilha. Avise o que cada direção virou, e quando vai mudar.', leave: 'Largar a bússola' },
    tide: { title: 'Maré', text: 'Só você vê para que lado a maré puxa. Grite a cor, e todos correm para lá no convés.', leave: 'Sair da ponte' },
  },
  clues,
}
