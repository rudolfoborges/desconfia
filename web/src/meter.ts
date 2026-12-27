import type { WebGLRenderer } from 'three'

// How smooth the game runs, for whoever is building it. It opens with ?fps in the address and stays out of the published page:
// see `meter` in main.ts.

const EVERY = 1000
const COLORS = { good: '#8ef08e', fair: '#ffd45e', poor: '#ff8a7a' }
/** Here and not in style.css, so that nothing of it reaches the published page. */
const LOOK = 'position: fixed; left: var(--edge); bottom: max(8px, env(safe-area-inset-bottom)); z-index: 50; padding: 4px 8px; background: rgb(0 0 0 / 0.72); '
  + 'font: 12px/1.45 ui-monospace, Menlo, monospace; white-space: pre; pointer-events: none'

export class Meter {
  private readonly box = document.createElement('div')
  private frames = 0
  private since = 0
  private last = 0
  private began = 0
  private worst = 0
  private busy = 0

  constructor(private readonly renderer: WebGLRenderer) {
    this.box.id = 'meter'
    this.box.style.cssText = LOOK
    this.box.setAttribute('aria-hidden', 'true')
    document.body.append(this.box)
    // A hidden tab stops drawing. That pause is not a slow frame.
    document.addEventListener('visibilitychange', () => (this.since = 0))
  }

  /** First thing in a frame. `now` is the time the browser gives to the frame. */
  begin(now: number) {
    this.began = performance.now()
    if (!this.since) this.restart(now)
    else {
      this.frames++
      this.worst = Math.max(this.worst, now - this.last)
      if (now - this.since >= EVERY) this.show(now)
    }
    this.last = now
  }

  /** Last thing in a frame: how long the game itself took, without the graphics card. */
  end() {
    this.busy += performance.now() - this.began
  }

  private restart(now: number) {
    this.since = now
    this.frames = this.worst = this.busy = 0
  }

  private show(now: number) {
    const fps = Math.round((this.frames * 1000) / (now - this.since))
    const { render, memory } = this.renderer.info
    this.box.style.color = COLORS[fps >= 50 ? 'good' : fps >= 28 ? 'fair' : 'poor']
    this.box.textContent = `${fps} fps, pior quadro ${Math.round(this.worst)} ms, cálculo ${(this.busy / this.frames).toFixed(1).replace('.', ',')} ms\n`
      + `${render.calls} desenhos, ${Math.round(render.triangles / 1000)} mil triângulos, ${memory.geometries} formas na memória`
    this.restart(now)
  }
}
