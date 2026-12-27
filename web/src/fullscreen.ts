const page = document.documentElement

/**
 * Tela cheia, e deitada onde o aparelho deixa. O iPhone não deixa nenhuma das duas.
 * O pedido do microfone derruba a tela cheia. Só um toque da pessoa pode pedir de novo, então o próximo que vier já serve.
 */
export class FullScreen {
  /** On an iPhone, only the icon on the Home Screen opens the game without the browser bar. */
  readonly byIcon = !document.fullscreenEnabled && (navigator as { standalone?: boolean }).standalone === false
  readonly possible = document.fullscreenEnabled === true
  private lost = false

  /** `asking` diz se o navegador está pedindo o microfone; `changed` recebe se a tela está cheia. */
  constructor(asking: () => boolean, changed: (on: boolean) => void) {
    if (!this.possible) return
    document.addEventListener('fullscreenchange', () => {
      this.lost = !this.on && asking()
      changed(this.on)
    })
    addEventListener('pointerup', () => this.lost && !asking() && this.enter(), true)
    changed(this.on)
  }

  get on() {
    return document.fullscreenElement !== null
  }

  enter() {
    this.lost = false
    if (!this.possible || this.on) return
    page.requestFullscreen()
      .then(() => (screen.orientation as unknown as { lock?(o: string): Promise<void> }).lock?.('landscape'))
      .catch(() => {})
  }
}
