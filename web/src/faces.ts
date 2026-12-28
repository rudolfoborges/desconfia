// Faces put together from parts: the police sketch, the album of the dead and the guest book.

const ink = '#2a1a2e'
const line = `stroke="${ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`

/** A drawing in a square of `box`, only with what is written in this project. */
export function sketch(markup: string, box: string, label = '') {
  const holder = document.createElement('div')
  holder.innerHTML = `<svg viewBox="${box}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${markup}</svg>`
  return holder.firstElementChild as SVGElement
}

const at = (list: [number, number][], draw: (x: number, y: number, i: number) => string) => list.map(([x, y], i) => draw(x, y, i)).join('')
const eyes: [number, number][] = [[45, 64], [75, 64]]
const ball = (x: number, y: number, r: number, px = 0, py = 0, pupil = 3.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line}/><circle cx="${x + px}" cy="${y + py}" r="${pupil}" fill="${ink}"/>`

interface Part {
  name: string
  /** The name of each variation and its drawing. */
  options: [string, (skin: string) => string][]
}

/** The parts, in the order of the digits of the sketch. A small group only uses the first four. */
export const parts: Part[] = [
  {
    name: 'Cabelo',
    options: [
      ['três fios', () => `<path d="M50 29Q46 12 36 10M60 27Q60 8 63 3M70 29Q76 14 86 12" fill="none" ${line}/>`],
      ['topete', () => `<path d="M25 60Q20 24 52 25Q42 2 78 3Q106 6 95 60Q92 38 74 36Q44 40 25 60Z" fill="#d1592c" ${line}/>`],
      ['cachinhos', () => at([[26, 54], [26, 38], [37, 26], [51, 19], [66, 18], [81, 25], [93, 37], [94, 54]], (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="#4a2a22" ${line}/>`)],
      ['peruca de juiz', () => `<path d="M24 62Q18 18 60 18Q102 18 96 62Q84 36 60 37Q36 36 24 62Z" fill="#f6efdf" ${line}/>${at([[21, 68], [19, 82], [21, 96], [99, 68], [101, 82], [99, 96]], (x, y) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="7.5" fill="#f6efdf" ${line}/>`)}`],
      ['coque com palitos', () => `<path d="M38 4L84 24M82 3L38 25" ${line}/><circle cx="60" cy="14" r="13" fill="#7a3d5c" ${line}/><path d="M25 62Q20 24 60 24Q100 24 95 62Q88 40 60 38Q32 40 25 62Z" fill="#7a3d5c" ${line}/>`],
    ],
  },
  {
    name: 'Olhos',
    options: [
      ['arregalados', () => at(eyes, (x, y) => ball(x, y, 11.5, 0, 0, 3))],
      ['com sono', (skin) => at(eyes, (x, y) => `${ball(x, y, 9, 0, 3.5)}<path d="M${x - 10} ${y + 1}A10 10 0 0 1 ${x + 10} ${y + 1}Z" fill="${skin}" ${line}/>`)],
      ['vesgos', () => at(eyes, (x, y, i) => ball(x, y, 9.5, i ? -5 : 5, 1, 4))],
      ['tapa-olho', () => `${ball(45, 64, 9)}<path d="M28 44L97 60" ${line}/><path d="M63 56L88 58Q88 76 75 77Q63 75 63 56Z" fill="${ink}" ${line}/>`],
      ['cílios enormes', () => at(eyes, (x, y) => `<path d="M${x - 8} ${y - 6}l-7 -8M${x - 3} ${y - 9}l-3 -10M${x + 3} ${y - 9}l3 -10M${x + 8} ${y - 6}l7 -8" ${line}/>${ball(x, y, 8.5)}`)],
    ],
  },
  {
    name: 'Nariz',
    options: [
      ['de batata', (skin) => `<ellipse cx="60" cy="81" rx="11" ry="8.5" fill="${skin}" ${line}/>`],
      ['pontudo', (skin) => `<path d="M57 66L86 86L54 87" fill="${skin}" ${line}/>`],
      ['de porco', () => `<ellipse cx="60" cy="81" rx="12.5" ry="8.5" fill="#f09aa5" ${line}/><circle cx="55.5" cy="81" r="2.6" fill="${ink}"/><circle cx="64.5" cy="81" r="2.6" fill="${ink}"/>`],
      ['de gancho', (skin) => `<path d="M61 62Q76 66 70 82Q66 92 60 86Q58 83 54 86" fill="${skin}" ${line}/>`],
      ['de palhaço', () => `<circle cx="60" cy="80" r="9.5" fill="#e0402f" ${line}/><circle cx="57" cy="77" r="2.4" fill="#fff"/>`],
    ],
  },
  {
    name: 'Boca',
    options: [
      ['banguela', () => `<path d="M42 97Q60 101 78 97Q74 112 60 112Q46 112 42 97Z" fill="#5a1626" ${line}/><path d="M49 98.5h7v6h-7zM66 98.5h7v6h-7z" fill="#fff"/>`],
      ['biquinho', () => `<ellipse cx="60" cy="99" rx="7" ry="4" fill="#d1304b" ${line}/><ellipse cx="60" cy="105" rx="6" ry="4" fill="#d1304b" ${line}/>`],
      ['língua de fora', () => `<path d="M44 98Q60 106 76 98" fill="none" ${line}/><path d="M58 102Q58 117 66 116Q73 114 70 100Z" fill="#ef7b8c" ${line}/>`],
      ['zangada', () => `<path d="M43 107Q60 92 77 107" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`],
      ['de coelho', () => `<path d="M42 97Q60 104 78 97" fill="none" ${line}/><path d="M52 100h8v12h-8zM60 100h8v12h-8z" fill="#fff" ${line}/>`],
    ],
  },
  {
    name: 'Barba',
    options: [
      ['nenhuma', () => ''],
      ['bigode enrolado', () => `<path d="M60 90Q46 84 38 92Q30 96 28 88M60 90Q74 84 82 92Q90 96 92 88" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`],
      ['bigode quadrado', () => `<path d="M50 88h20v7h-20z" fill="${ink}"/>`],
      ['cavanhaque', () => `<path d="M50 111h20L60 133Z" fill="${ink}" ${line}/>`],
      ['barba cheia', () => `<path d="M26 78Q30 88 44 92Q60 86 76 92Q90 88 94 78Q96 120 60 124Q24 120 26 78Z" fill="#b9b1a4" ${line}/>`],
    ],
  },
  {
    name: 'Pescoço',
    options: [
      ['gravata-borboleta', () => `<path d="M60 128L40 118V139ZM60 128L80 118V139Z" fill="#eab13c" ${line}/><circle cx="60" cy="128" r="4" fill="#eab13c" ${line}/>`],
      ['colar de pérolas', () => at([[38, 122], [43, 130], [51, 135], [60, 137], [69, 135], [77, 130], [82, 122]], (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#f6efdf" ${line}/>`)],
      ['cachecol', () => `<path d="M34 116Q60 130 86 116L88 130Q60 144 32 130Z" fill="#2c8a72" ${line}/><path d="M70 132L88 129L92 150H74Z" fill="#2c8a72" ${line}/>`],
      ['gola de palhaço', () => `<path d="M22 124L32 114L42 120L51 114L60 120L69 114L78 120L88 114L98 124L90 136L80 130L70 138L60 131L50 138L40 130L30 136Z" fill="#8fd0e8" ${line}/>`],
      ['medalha', () => `<path d="M46 116L60 136L74 116" fill="none" stroke="#b23350" stroke-width="5"/><circle cx="60" cy="140" r="9" fill="#eab13c" ${line}/><path d="M60 134.5l1.7 3.6 3.9.5-2.8 2.7.7 3.9-3.5-1.9-3.5 1.9.7-3.9-2.8-2.7 3.9-.5z" fill="${ink}"/>`],
    ],
  },
]

const head = (skin: string, coat: string) => `<path d="M14 152Q18 122 46 118H74Q102 122 106 152Z" fill="${coat}" ${line}/><path d="M50 102h20v22H50z" fill="${skin}"/><ellipse cx="24" cy="72" rx="7" ry="10" fill="${skin}" ${line}/><ellipse cx="96" cy="72" rx="7" ry="10" fill="${skin}" ${line}/><ellipse cx="60" cy="70" rx="35" ry="43" fill="${skin}" ${line}/>`

/** A face with the variation of each part. The missing ones stay as `spare`, the same for everybody. */
export function face(picked: number[], coat = '#8e2740') {
  const skin = '#e9b98f'
  const draw = (i: number) => (picked[i] === undefined ? '' : parts[i].options[picked[i]][1](skin))
  // The beard goes under the mouth, and the nose over it.
  return sketch(head(skin, coat) + [5, 0, 4, 3, 1, 2].map(draw).join(''), '0 0 120 150')
}

export const traits = ['chapéu', 'óculos', 'bigode', 'gravata', 'brinco', 'dente de ouro']

/** The picture of somebody in the album: one bit of `mask` for each trait, in the order of `traits`. */
export function snapshot(mask: number, who: number, dead: boolean) {
  const has = (i: number) => (mask >> i) & 1
  const skin = dead ? ['#b9cfe6', '#c9d8ea', '#a9bfe0'][who % 3] : ['#e9b98f', '#c98c5c', '#f2cba8', '#8f5b3c'][who % 4]
  const hair = dead ? '#7f8fb8' : ['#4a2a22', '#d1592c', '#2a1a2e', '#b9b1a4'][(who * 3 + 1) % 4]
  const teeth = `<path d="M44 97Q60 101 76 97Q73 110 60 110Q47 110 44 97Z" fill="#5a1626" ${line}/><path d="M50 98.5h20v5h-20z" fill="#fff"/>${has(5) ? '<path d="M61 98.5h7v6h-7z" fill="#eab13c"/>' : ''}`
  const locks = who % 2 ? `<path d="M25 62Q20 24 60 24Q100 24 95 62Q88 42 60 40Q32 42 25 62Z" fill="${hair}" ${line}/>` : `<path d="M25 74Q14 22 60 22Q106 22 95 74Q94 44 74 38Q44 40 38 46Q28 54 25 74Z" fill="${hair}" ${line}/>`
  return sketch([
    head(skin, dead ? '#46568a' : ['#8e2740', '#2c5a49', '#6a4a9c'][who % 3]),
    has(3) ? `<path d="M53 118h14l-4 8 6 26H51l6-26z" fill="#e0533d" ${line}/>` : '',
    locks,
    teeth,
    has(2) ? parts[4].options[1][1](skin) : '',
    at(eyes, (x, y) => ball(x, y, 7.5, 0, 1, 3)),
    has(1) ? `${at(eyes, (x, y) => `<circle cx="${x}" cy="${y}" r="12.5" fill="rgb(255 255 255 / .35)" stroke="${ink}" stroke-width="3.5"/>`)}<path d="M57 63Q60 60 63 63M32.5 62L25 59M87.5 62L95 59" fill="none" stroke="${ink}" stroke-width="3.5"/>` : '',
    `<ellipse cx="60" cy="80" rx="8" ry="6.5" fill="${skin}" ${line}/>`,
    has(4) ? `<circle cx="23" cy="89" r="6.5" fill="none" stroke="#eab13c" stroke-width="4"/>` : '',
    has(0) ? `<path d="M30 34Q30 2 60 2Q90 2 90 34Z" fill="${dead ? '#33406e' : '#33203f'}" ${line}/><path d="M16 36Q60 24 104 36Q104 43 60 40Q16 43 16 36Z" fill="${dead ? '#33406e' : '#33203f'}" ${line}/><path d="M31 28Q60 20 89 28" fill="none" stroke="#eab13c" stroke-width="4"/>` : '',
  ].join(''), '0 0 120 150')
}
