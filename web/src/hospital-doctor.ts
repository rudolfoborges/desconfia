import { consultDesk, consultFile } from './hospital-consult'
import { doctorClues } from './hospital-doctor-clues'
import { bandageEnd, mummy } from './hospital-mummy'
import { sleepwalker } from './hospital-sleepwalker'
import { tubeBend, tubeStation, tubeSwitch } from './hospital-tube'
import type { PlotLook } from './scenarios'

// The plot `doctor`: cotton in the ears, the tube mail, the sleepwalker and the mummy. The rules are in hospital_doctor.go.

export const doctor: PlotLook = {
  start: 'comeco-hospital',
  letter: { from: 'do fundo da panela', after: 'vocês desenrolarem a múmia' },
  props: { 'consult-desk': consultDesk, 'consult-file': consultFile, 'tube-station': tubeStation, 'tube-switch': tubeSwitch, 'tube-bend': tubeBend, sleeper: sleepwalker, mummy, bandage: bandageEnd },
  panels: {
    'consult-desk': { title: 'Consulta', text: 'Com algodão no ouvido, você não escuta ninguém. Olhe os gestos e escolha a queixa.', leave: 'Levantar' },
    'consult-file': { title: 'Ficha', text: 'Vá até a triagem e mostre os dois gestos para quem está na cadeira, em qualquer ordem. Falar não adianta.', leave: 'Largar a ficha' },
  },
  clues: doctorClues,
}
