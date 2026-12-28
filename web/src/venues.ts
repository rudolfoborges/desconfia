/** The places on the bill, by the id of the scenario. The picture of each one is web/public/img/cover-<id>.webp. */
export const venues: Record<string, { name: string; pitch: string }> = {
  mansion: { name: 'Mansão', pitch: 'Casa de família. A família é o problema.' },
  hotel: { name: 'Hotel', pitch: 'Nevou na porta. Ninguém sai, nem pagando.' },
  cruise: { name: 'Cruzeiro', pitch: 'Tudo incluído, até o enjoo.' },
  hospital: { name: 'Hospital', pitch: 'Abandonado há anos. A fila continua.' },
}
