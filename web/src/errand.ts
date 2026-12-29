import * as THREE from 'three'
import { bake } from './bake'
import type { Prank } from './mischief'
import { nameTag } from './models'
import { STORY } from './plan'
import { scene, strike } from './stage'
import type { Task, Thing } from './types'

// The errand of the impostor: what is left of the time, the prank that takes shape in front of them, and the ones that
// everybody finds later.

/** errandHold, in errand.go. */
const HOLD = 6

/** The time runs here between two messages, because the server only sends one when something changes. */
export class Errand {
  task: Task | undefined

  set(t: Task | undefined) {
    this.task = t && { ...t }
  }

  /** Seconds with the button down, from 0 to 1. */
  get part() {
    return this.task?.prank ? Math.min(1, this.task.held / HOLD) : 0
  }

  tick(dt: number, stopped: boolean) {
    const t = this.task
    if (!t?.prank || stopped) return
    if (!t.still) t.left = Math.max(0, t.left - dt)
    if (t.busy) t.held = Math.min(HOLD, t.held + dt)
  }

  /** What the action button finds there. */
  things(pranks: Record<string, Prank>): Thing[] {
    const t = this.task
    if (!t?.prank || !pranks[t.prank]) return []
    return [{ id: `prank-${t.prank}`, kind: 'prank', label: pranks[t.prank].task, f: t.f, x: t.x, y: t.y, z: t.z }]
  }
}

/** The pranks in the house, and the sign over the next one, that only the impostor sees. */
export class PrankShow {
  private made = new Map<string, THREE.Group>()
  private gem: THREE.Mesh
  private bell = new THREE.Group()

  constructor(private pranks: Record<string, Prank>) {
    this.gem = stone(0.15)
    this.gem.visible = this.bell.visible = false
    const tag = nameTag('O sino', '#eab13c')
    tag.material.depthTest = false
    tag.renderOrder = 10
    tag.position.y = 0.42
    this.bell.add(stone(0.15), tag)
    scene.add(this.gem, this.bell)
  }

  strike() {
    strike(this.gem, this.bell, ...this.made.values())
    this.made.clear()
  }

  private shape(id: string) {
    const old = this.made.get(id)
    if (old) return old
    const p = this.pranks[id]
    const g = new THREE.Group()
    g.add(p.make())
    bake(g)
    g.position.set(p.x, p.f * STORY + p.y, p.z)
    g.rotation.set(0, p.turn ?? 0, p.lean ?? 0, 'YXZ')
    this.made.set(id, g)
    scene.add(g)
    return g
  }

  /** `sees` tells which floors are drawn now, and `bell` is where the bell waits, once the butler has told it. */
  draw(dt: number, done: string[], errand: Errand, floor: number, sees: (f: number) => boolean, bell?: Thing) {
    const { task, part } = errand
    const making = task?.prank && part > 0 && !done.includes(task.prank) ? task.prank : ''
    for (const id of done) if (this.pranks[id]) this.shape(id)
    if (making && this.pranks[making]) this.shape(making)
    for (const [id, g] of this.made) {
      const p = this.pranks[id]
      g.visible = (done.includes(id) || id === making) && sees(p.f)
      g.scale.setScalar((p.size ?? 1) * (id === making ? 0.3 + 0.7 * part : 1))
    }
    const next = task?.prank ? this.pranks[task.prank] : undefined
    this.gem.visible = !!next && next.f === floor
    if (next) this.gem.position.set(next.x, next.f * STORY + next.y + 0.75, next.z)
    this.gem.rotation.y += dt * 2
    this.bell.visible = !!bell && bell.f === floor
    if (bell) this.bell.position.set(bell.x, bell.f * STORY + bell.y + 0.45, bell.z)
    this.bell.children[0].rotation.y += dt * 2
  }
}

/** Goes through the walls, like the ones of the hiding places. */
function stone(size: number) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(size), new THREE.MeshBasicMaterial({ color: 0xeab13c, depthTest: false, fog: false, transparent: true }))
  m.renderOrder = 10
  return m
}
