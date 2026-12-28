import { heartDummy, rubberHeart } from './hospital-heart'
import { jelly, jellyKey } from './hospital-jelly'
import { laughMeter } from './hospital-laughter'
import { queueClues } from './hospital-queue-clues'
import { ticketMachine, ticketWindow } from './hospital-ticket'
import type { PlotLook } from './scenarios'

// A fila que não anda: the tickets, the jelly, the rubber heart and the laughing gas. The rules are in hospital_queue.go.

export const queue: PlotLook = {
  start: 'comeco-hospital',
  letter: { from: 'do fundo da panela', after: 'o gerador encher de riso' },
  props: { 'ticket-machine': ticketMachine, 'ticket-window': ticketWindow, jelly, 'jelly-key': jellyKey, 'rubber-heart': rubberHeart, 'heart-dummy': heartDummy, 'laugh-meter': laughMeter },
  clues: queueClues,
}
