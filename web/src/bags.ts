// What the passengers carry. The order of the contents and of the colors is the one of server/internal/game/xray.go.

const round = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const diamond = (x: number, y: number) => `M${x} ${y - 7}l6 7-6 7-6-7z`

export interface Content {
  name: string
  /** What the owner calls it: "a dona da galinha". */
  whose: string
  /** The silhouette in a square of 100, with the holes by the even-odd rule. */
  path: string
}

export const contents: Content[] = [
  {
    name: 'galinha', whose: 'da galinha',
    path: `M22 28L6 35l16 6c-3 18 8 36 27 39l-4 11H34v5h38v-5H57l4-12c18-5 29-21 31-45l-13 9c-9 8-23 6-29-1-4-4-3-10-5-15-4-12-21-10-23 1zM23 17c-2-9 7-12 10-6 2-8 11-6 9 2 6-3 9 3 5 8-7-6-16-8-24-4z${round(32, 29, 3.4)}`,
  },
  {
    name: 'queijo', whose: 'do queijo',
    path: `M5 56L70 14c15 6 24 22 25 42zM5 62h90v26H5z${round(68, 40, 8)}${round(45, 48, 4)}${round(26, 75, 6.5)}${round(58, 74, 8)}${round(82, 78, 4.5)}`,
  },
  {
    name: 'serrote', whose: 'do serrote',
    path: 'M36 30l60 22v7l-6 7-6-7-6 7-6-7-6 7-6-7-6 7-6-7-6 7-6-7zM36 24H14C2 24 2 42 9 47c-8 6-6 27 7 27h20zM27 37h-9c-5 0-5 8 0 9-6 2-6 13 1 13h8z',
  },
  {
    name: 'gnomo', whose: 'do gnomo',
    path: `M52 2l25 40H25zM27 46h48c3 14-9 28-24 37-15-9-27-23-24-37zM23 62c-7 11-9 22-7 34h70c2-12 0-23-7-34-5 13-15 22-28 29-13-7-23-16-28-29z${round(51, 55, 6)}`,
  },
  {
    name: 'abacaxi', whose: 'do abacaxi',
    path: `M50 34c-6-6-10-16-23-20 7-2 15 0 19 6-2-8 0-14 4-18 4 4 6 10 4 18 4-6 12-8 19-6-13 4-17 14-23 20zM50 38c18 0 26 13 26 29S66 98 50 98 24 83 24 67s8-29 26-29z${diamond(38, 57)}${diamond(62, 57)}${diamond(50, 68)}${diamond(38, 80)}${diamond(62, 80)}`,
  },
  {
    name: 'dentadura', whose: 'da dentadura',
    path: `M8 40c2-32 82-32 84 0zM8 68h84c-2 32-82 32-84 0z${[0, 1, 2, 3, 4, 5].map((i) => `M${12 + i * 13} 42h11v10H${12 + i * 13}zM${12 + i * 13} 56h11v10H${12 + i * 13}z`).join('')}`,
  },
  {
    name: 'trompete', whose: 'do trompete',
    path: 'M3 42h8v5h51c14 0 24-7 33-22v56c-9-15-19-22-33-22H11v5H3zM28 30h7v14h-7zM41 30h7v14h-7zM54 30h7v14h-7zM24 62h40v10c0 8-5 13-12 13H36c-7 0-12-5-12-13zM32 66v6c0 4 2 6 5 6h14c3 0 5-2 5-6v-6z',
  },
  {
    name: 'peixe', whose: 'do peixe',
    path: `M3 50c13-26 45-31 65-6l25-20c-6 16-6 36 0 52L68 56C48 81 16 76 3 50z${round(23, 44, 4.5)}M37 34c6 10 6 22 0 32l5 1c6-11 6-23 0-34z`,
  },
]

export const colors = [
  { name: 'vermelha', tint: '#d9433a' },
  { name: 'azul', tint: '#3f7fd6' },
  { name: 'verde', tint: '#3fae5a' },
  { name: 'amarela', tint: '#e9b92f' },
  { name: 'roxa', tint: '#9a5bd0' },
]
