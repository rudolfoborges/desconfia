/** Turns keyboard, mouse and touch into a single format: where to walk, where to look and which action. */

export const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1

export interface Actions {
  press(): void
  release(): void
  point(): void
  /** Drops the banana peel. */
  drop(): void
  /** Puts the ghost sheet on. */
  sheet(): void
  close(): void
  /** Chooses which puzzle shows its details, from 0 on. */
  pick(index: number): void
  mute(): void
  music(): void
  steady(): void
  map(): void
  /** Opens or closes the panel of the group. */
  group(): void
  fill(): void
  /** Opens or closes the notebook. */
  notebook(): void
}

const walkKeys: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}

/** How far the thumb goes, in px, until the full walking pace. */
const REACH = 56
/** Running spills the tray and falls in a wave, so the thumb has to leave the circle on purpose: how many times REACH to start, and to keep going. */
const RUN_FROM = 1.6
const RUN_UNTIL = 1.35

export class Input {
  yaw = 0
  pitch = 0
  /** False when a panel is open or the match is not running. */
  enabled = false
  private keys = new Set<string>()
  private stick = { x: 0, y: 0, run: false }
  private pointers = new Map<number, { role: 'move' | 'look'; x: number; y: number; ox: number; oy: number }>()
  private knob?: HTMLElement
  private base?: HTMLElement

  constructor(private canvas: HTMLCanvasElement, private actions: Actions) {
    addEventListener('keydown', (e) => this.key(e, true))
    addEventListener('keyup', (e) => this.key(e, false))
    addEventListener('blur', () => {
      this.keys.clear()
      this.actions.release()
    })
    canvas.addEventListener('pointerdown', (e) => this.down(e))
    canvas.addEventListener('pointermove', (e) => this.moved(e))
    for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => this.up(e))
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    // With the mouse locked, the movement comes to the document.
    document.addEventListener('mousemove', (e) => {
      if (this.locked && this.enabled) this.look(e.movementX, e.movementY, 0.0022)
    })
    document.addEventListener('mousedown', (e) => {
      if (this.locked && this.enabled && e.button === 0) this.actions.press()
    })
    document.addEventListener('mouseup', (e) => {
      if (this.locked && e.button === 0) this.actions.release()
    })
  }

  attachStick(base: HTMLElement, knob: HTMLElement) {
    this.base = base
    this.knob = knob
  }

  private get locked() {
    return document.pointerLockElement === this.canvas
  }

  setEnabled(on: boolean) {
    if (on === this.enabled) return
    this.enabled = on
    if (!on) {
      this.keys.clear()
      this.pointers.clear()
      this.moveStick(null)
      if (this.locked) document.exitPointerLock()
    } else {
      this.grab()
    }
  }

  /** Locks the mouse when the browser allows it; when it does not, dragging still looks around. */
  grab() {
    if (isTouch || this.locked) return
    try {
      const wait = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined
      wait?.catch(() => {})
    } catch {
      // Goes on with dragging.
    }
  }

  /** x to the right and y ahead, from -1 to 1. */
  walk(): { x: number; y: number; run: boolean } {
    if (!this.enabled) return { x: 0, y: 0, run: false }
    let { x, y, run } = this.stick
    for (const code of this.keys) {
      const dir = walkKeys[code]
      if (dir) {
        x += dir[0]
        y += dir[1]
      }
    }
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) run = true
    const size = Math.hypot(x, y)
    if (size > 1) {
      x /= size
      y /= size
    }
    return { x, y, run: run && size > 0.1 }
  }

  private key(e: KeyboardEvent, down: boolean) {
    if (e.target instanceof HTMLInputElement) return
    if (e.code === 'Escape' && down) this.actions.close()
    if (e.code === 'KeyV' && down && !e.repeat) this.actions.mute()
    if (e.code === 'KeyN' && down && !e.repeat) this.actions.music()
    if (e.code === 'KeyO' && down && !e.repeat) this.actions.steady()
    if (e.code === 'KeyM' && down && !e.repeat) this.actions.map()
    if (e.code === 'KeyG' && down && !e.repeat && !e.metaKey && !e.ctrlKey) this.actions.group()
    if (e.code === 'KeyF' && down && !e.repeat && !e.metaKey && !e.ctrlKey) this.actions.fill()
    if (e.code === 'KeyC' && down && !e.repeat) this.actions.notebook()
    if (!this.enabled) {
      if (!down) this.actions.release()
      return
    }
    if (e.code in walkKeys || e.code.startsWith('Shift') || e.code === 'Space') {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    }
    if (e.repeat) return
    if (e.code === 'KeyE' || e.code === 'Space') {
      if (down) this.actions.press()
      else this.actions.release()
      return
    }
    if (e.code === 'KeyQ' && down) this.actions.point()
    if (e.code === 'KeyB' && down) this.actions.drop()
    if (e.code === 'KeyL' && down) this.actions.sheet()
    if (/^Digit[1-9]$/.test(e.code) && down) this.actions.pick(Number(e.code.at(-1)) - 1)
    if (down) this.keys.add(e.code)
    else this.keys.delete(e.code)
  }

  /** A finger that dragged on something else, in px. */
  drag(dx: number, dy: number) {
    if (this.enabled) this.look(dx, dy, 0.0062)
  }

  private look(dx: number, dy: number, speed: number) {
    this.yaw -= dx * speed
    this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch - dy * speed))
  }

  private down(e: PointerEvent) {
    if (!this.enabled) return
    if (e.pointerType === 'mouse') this.grab()
    e.preventDefault()
    const moving = [...this.pointers.values()].some((p) => p.role === 'move')
    const role = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 && !moving ? 'move' : 'look'
    this.pointers.set(e.pointerId, { role, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY })
    if (role === 'move') this.moveStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
    hold(this.canvas, e)
  }

  private moved(e: PointerEvent) {
    const p = this.pointers.get(e.pointerId)
    if (!p || this.locked) return
    if (p.role === 'look') {
      this.look(e.clientX - p.x, e.clientY - p.y, e.pointerType === 'mouse' ? 0.004 : 0.0062)
    } else {
      let dx = (e.clientX - p.ox) / REACH
      let dy = (e.clientY - p.oy) / REACH
      const size = Math.hypot(dx, dy)
      if (size > 1) {
        dx /= size
        dy /= size
      }
      const run = size > (this.stick.run ? RUN_UNTIL : RUN_FROM)
      this.stick = size < 0.12 ? { x: 0, y: 0, run: false } : { x: dx, y: -dy, run }
      const shown = REACH * (run ? RUN_UNTIL : 1)
      this.moveStick({ x: p.ox, y: p.oy, dx: dx * shown, dy: dy * shown })
    }
    p.x = e.clientX
    p.y = e.clientY
  }

  private up(e: PointerEvent) {
    const p = this.pointers.get(e.pointerId)
    this.pointers.delete(e.pointerId)
    if (p?.role === 'move') this.moveStick(null)
  }

  private moveStick(at: { x: number; y: number; dx: number; dy: number } | null) {
    if (!at) this.stick = { x: 0, y: 0, run: false }
    if (!this.base || !this.knob) return
    this.base.classList.toggle('on', !!at)
    this.base.classList.toggle('run', this.stick.run)
    if (!at) return
    this.base.style.transform = `translate(${at.x}px, ${at.y}px)`
    this.knob.style.transform = `translate(${at.dx}px, ${at.dy}px)`
  }
}

/** Keeps the finger on the element it came down on. A finger already gone makes the browser refuse, and the press must count anyway. */
export function hold(on: Element, e: PointerEvent) {
  try {
    on.setPointerCapture(e.pointerId)
  } catch {
    // Too quick to hold.
  }
}
