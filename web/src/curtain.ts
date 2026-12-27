import { el } from './dom'

const jokes = [
  'Trocando o cenário. Não espiem.',
  'O assassino está passando o casaco.',
  'Cadê a parede do fundo? Estava aqui agora.',
  'Afinando o grito da vítima.',
  'Escondendo os esconderijos.',
  'Desliguem os celulares. Menos quem joga por ele.',
]

/** How long it takes to close, in ms. The same as in style.css. */
const FALL = 420
/** And how long it stays, in ms, for the joke to be read. */
const STAY = 1300

/** The theater curtain. The house goes up behind it, and nobody sees the screen freeze. */
export class Curtain {
  readonly box = el('div', 'curtain', el('i'), el('i'))
  private text = el('p')
  private turn = Math.floor(Math.random() * jokes.length)
  private shut = 0

  constructor() {
    this.box.append(this.text)
    this.box.setAttribute('role', 'status')
  }

  /** Only resolves when nothing behind it can be seen. */
  close() {
    this.text.textContent = jokes[this.turn++ % jokes.length]
    this.box.classList.add('on')
    this.shut = performance.now() + FALL
    return new Promise<void>((done) => setTimeout(done, FALL + 40))
  }

  /** A slow phone has already taken this long to put the house up, and does not wait again. */
  joke() {
    return new Promise<void>((done) => setTimeout(done, this.shut + STAY - performance.now()))
  }

  open() {
    this.box.classList.remove('on')
  }
}
