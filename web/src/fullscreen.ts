import { inApp } from './app'

const page = document.documentElement

/** Full screen, and landscape where the device allows it. The iPhone allows neither. Asking for the microphone takes the page out of the full screen, and only a touch may ask for it again, so the next one does. In the app, the screen is always full, and there is nothing to ask. */
export class FullScreen {
  /** On an iPhone, only the icon on the Home Screen opens the game without the browser bar. */
  readonly byIcon = !inApp && !document.fullscreenEnabled && (navigator as { standalone?: boolean }).standalone === false
  readonly possible = !inApp && document.fullscreenEnabled === true
  private lost = false

  /** `asking` tells if the browser is asking for the microphone; `changed` gets whether the screen is full. */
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
