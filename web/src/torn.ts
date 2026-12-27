import { el } from './dom'

// The pieces of the map, as somebody sees them in the hand. The rules are in server/internal/game/tornmap.go.

interface Edge {
  name: string
  /** In a square of 100 by 100, painted with evenodd. */
  path: string
  tint: string
}

/** The drawings that cross a tear, in the order of tornEdges, in tornmap.go. */
export const edges: Edge[] = [
  { name: 'Caveira', tint: '#5d5046', path: 'M50 8C24 8 10 26 10 48c0 14 6 22 14 27v15q0 4 4 4h44q4 0 4-4V75c8-5 14-13 14-27C90 26 76 8 50 8zM32 40a11 11 0 1 0 .1 0zM68 40a11 11 0 1 0 .1 0zM50 62l-6 12h12zM36 82h4v10h-4zM48 82h4v10h-4zM60 82h4v10h-4z' },
  { name: 'Coqueiro', tint: '#3f7f45', path: 'M54 34C48 18 30 10 10 18c14 2 22 8 27 15C22 32 10 42 8 58c10-11 22-15 34-13-6 8-8 16-7 25 5-9 11-15 18-19 1 16-3 28-13 42h16c7-14 8-28 6-43 8 4 14 11 18 21 2-10 0-18-5-25 8-1 14 3 19 10 0-14-9-23-22-24 7-5 13-7 21-6-13-12-31-9-39 8z' },
  { name: 'Caranguejo', tint: '#c9452f', path: 'M50 42c-22 0-32 12-32 24s14 20 32 20 32-8 32-20-10-24-32-24zM38 56a5 5 0 1 0 .1 0zM62 56a5 5 0 1 0 .1 0zM40 72q10 8 20 0v4q-10 8-20 0zM20 46C6 42 2 26 10 12l8 14 10-12c8 12 6 28-4 34zM80 46c14-4 18-20 10-34l-8 14-10-12c-8 12-6 28 4 34zM14 70L2 80l3 5 13-7zM86 70l12 10-3 5-13-7zM20 82l-8 12 5 3 10-11zM80 82l8 12-5 3-10-11z' },
  { name: 'Âncora', tint: '#2f4f78', path: 'M50 4a13 13 0 0 0-5 25v7H30v10h15v36C30 79 21 70 18 60l7 2-13-20L3 64l7-2c4 20 20 34 40 34s36-14 40-34l7 2-9-22-13 20 7-2c-3 10-12 19-27 22V46h15V36H55v-7a13 13 0 0 0-5-25zM50 11a6 6 0 1 1-.1 0z' },
  { name: 'Polvo', tint: '#7d4f9e', path: 'M50 6C30 6 20 20 20 36c0 10 4 17 8 22-2 12-10 18-22 16 2 12 18 14 27 4 0 8-4 13-11 14 6 6 18 2 21-12 0 0 1 14 7 16 6-2 7-16 7-16 3 14 15 18 21 12-7-1-11-6-11-14 9 10 25 8 27-4-12 2-20-4-22-16 4-5 8-12 8-22C80 20 70 6 50 6zM39 32a7 7 0 1 0 .1 0zM61 32a7 7 0 1 0 .1 0zM42 54h16v4H42z' },
  { name: 'Garrafa', tint: '#2f7d6d', path: 'M42 4h16v8h-3v18c10 4 15 11 15 22v36q0 8-8 8H38q-8 0-8-8V52c0-11 5-18 15-22V12h-3zM38 54v24h24V54zM43 59h14v3H43zM43 66h10v3H43z' },
  { name: 'Chinelo', tint: '#d9782a', path: 'M50 4C34 4 26 16 28 34c1 12 6 18 5 32-1 18 5 30 17 30s18-12 17-30c-1-14 4-20 5-32C74 16 66 4 50 4zM47 18h6l13 26-5 4-11-20-11 20-5-4z' },
  { name: 'Barbatana de tubarão', tint: '#5c7284', path: 'M26 66C28 36 44 14 74 6c-8 20-6 42 6 60zM4 74q8-8 16 0t16 0 16 0 16 0 16 0 12-2v10q-6 4-12 0-8-6-16 0t-16 0-16 0-16 0-16 0zM16 92q8-6 16 0t16 0 16 0 16 0v6q-8 4-16 0t-16 0-16 0-16 0z' },
  { name: 'Coco', tint: '#7a4a28', path: 'M50 12C26 12 12 28 12 52s16 38 38 38 38-14 38-38S74 12 50 12zM38 38a7 7 0 1 0 .1 0zM62 38a7 7 0 1 0 .1 0zM50 58a8 8 0 1 0 .1 0zM18 22L6 10l20 6zM82 22l12-12-20 6zM44 10l2-10 4 7 4-7 2 10z' },
  { name: 'Arara', tint: '#c2323f', path: 'M34 6c16-6 34 4 35 22 1 14-3 22-3 34 0 14-6 22-14 26l-4 12h-7l2-11-7 1-3 10h-7l4-15C18 78 14 62 18 46c1-5 3-9 3-14-6 1-12 6-12 13C1 30 8 10 34 6zM36 16a6 6 0 1 0 .1 0zM36 44c14-2 22 6 22 18 0 8-4 14-10 16 2-12-2-24-12-34zM60 66l14 26-5 3-15-21z' },
]

const NS = 'http://www.w3.org/2000/svg'
const PAPER = 'M22 6L78 2 122 8 178 3 236 9 279 4 274 34 283 62 273 92 281 124 274 156 280 186 234 181 186 188 128 182 82 189 24 183 18 152 27 122 17 94 26 62 18 34z'
/** The line where the map ends: nothing to match there. */
const FRAME = (x: number) => `M${x} 22v146M${x + 5} 22v146`

/** A piece of the map, with the drawing of each edge. A negative one is the end of the map. */
export function tornPiece(left: number, right: number) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 300 192')
  svg.setAttribute('role', 'img')
  svg.setAttribute('class', 'torn')
  const nameOf = (i: number) => edges[i]?.name.toLowerCase() ?? 'a borda do mapa'
  svg.setAttribute('aria-label', `Pedaço do mapa. Do lado esquerdo, ${nameOf(left)}. Do lado direito, ${nameOf(right)}.`)
  const shape = (d: string, set: Record<string, string>) => {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', d)
    for (const [key, value] of Object.entries(set)) p.setAttribute(key, value)
    svg.append(p)
  }
  shape(PAPER, { fill: '#e6cf98', stroke: '#8a6a3a', 'stroke-width': '4', 'stroke-linejoin': 'round' })
  shape('M118 128q14-46 34-28t32-36', { fill: 'none', stroke: '#a3352f', 'stroke-width': '5', 'stroke-dasharray': '10 9', 'stroke-linecap': 'round' })
  shape('M124 48q12-8 22 0t22 0M130 150q10-7 20 0t20 0', { fill: 'none', stroke: '#6f8f95', 'stroke-width': '4', 'stroke-linecap': 'round' })
  for (const [i, x, end] of [[left, 26, 34], [right, 198, 260]]) {
    if (edges[i]) shape(edges[i].path, { fill: edges[i].tint, 'fill-rule': 'evenodd', transform: `translate(${x} 54) scale(0.8)` })
    else shape(FRAME(end), { fill: 'none', stroke: '#8a6a3a', 'stroke-width': '3' })
  }
  return svg
}

/** The two edges by name, for who will describe them out loud. */
export function tornNames(left: number, right: number) {
  return el('p', 'torn-names', ...[left, right].map((i) => el('b', '', edges[i]?.name ?? 'Borda do mapa')))
}
