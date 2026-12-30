import * as THREE from 'three'
import { hasModel } from './assets'
import { emptyHands } from './carried'
import { characterOf } from './characters'
import { Guest } from './guest'
import { Doll, nameTag, peekingEyes } from './models'
import type { Plan } from './plan'
import type { Scenery } from './scenarios'
import { Ghost } from './sheet'
import { camera, scene, towards } from './stage'
import type { PlayerState, Spot, State } from './types'

/** How high the head of somebody can go. */
const ROOF = 3.45

interface Mate {
  doll: Doll | Guest
  /** Takes the doll to the height of the floor; the fall and the step only move the doll. */
  lift: THREE.Group
  eyes: THREE.Group
  tag: THREE.Sprite
  /** The height of the name over a head of the usual size. */
  top: number
  state: PlayerState
}

/** The dolls of everybody in the room. */
export class People {
  private mates = new Map<number, Mate>()
  /** There is only one sheet in the house. */
  private ghost = new Ghost()
  private spot = new THREE.Vector3()
  private pops: { id: number; sprite: THREE.Sprite; age: number }[] = []
  /** At the end, the crown waits for the ranking: on somebody's head, it would tell who the saboteur was. */
  coronation = true
  /** Who is lying on something that rolls, and the thing. Face down, and head first. */
  aboard?: { id: number; on: THREE.Object3D; feet: number; top: number }
  /** The colour of the bracelet of each one, in the quarantine, or 0. */
  bracelet: (id: number) => number = () => 0
  /** Who is in the chair of the doctor, or 0. */
  patient = 0
  /** Who is laughing at the generator. */
  merry: (id: number) => boolean = () => false
  /** How far over the floor somebody is, on the jelly. */
  lift: (id: number, at: Spot, dt: number) => number = () => 0
  /** What a puzzle puts in the hand of somebody: a ticket, the rubber heart. */
  grip: (id: number) => string | undefined = () => undefined

  constructor() {
    scene.add(this.ghost.root)
  }

  /** Follows who came in, left or changed characters. */
  sync(players: PlayerState[]) {
    for (const p of players) {
      let mate = this.mates.get(p.id)
      if (mate && (mate.state.character !== p.character || mate.state.name !== p.name)) { // the name goes away when somebody is blocked
        this.remove(p.id, mate)
        mate = undefined
      }
      if (!mate) this.mates.set(p.id, (mate = this.create(p)))
      mate.state = p
    }
    for (const [id, mate] of this.mates) if (!players.some((p) => p.id === id)) this.remove(id, mate)
  }

  private create(p: PlayerState): Mate {
    const { tint, height } = characterOf(p.character)
    // While the model of somebody does not arrive, a doll of blocks in the same color takes its place.
    const doll = hasModel(p.character) ? new Guest(p.character) : new Doll(tint)
    const tag = nameTag(p.name, tint)
    const top = Math.max(2.15, height + 0.25)
    tag.position.y = top
    doll.root.add(tag)
    doll.root.position.set(p.x, 0, p.z)
    doll.root.rotation.y = p.yaw
    const lift = new THREE.Group()
    lift.add(doll.root)
    const eyes = peekingEyes()
    scene.add(lift, eyes)
    return { doll, lift, eyes, tag, top, state: p }
  }

  private remove(id: number, mate: Mate) {
    scene.remove(mate.lift, mate.eyes)
    this.mates.delete(id)
  }

  /** The hiccup of somebody: the doll jumps. */
  hop(id: number) {
    const mate = this.mates.get(id)
    if (mate?.state.sheet) this.ghost.hop()
    else if (mate?.doll instanceof Guest) mate.doll.hop()
  }

  /** A gesture of the consultation. */
  mime(id: number, gesture: number) {
    const mate = this.mates.get(id)
    if (mate?.state.sheet) this.ghost.hop()
    else if (mate?.doll instanceof Guest) mate.doll.act(gesture)
  }

  /** The bandage caught this one against a column. */
  tie(id: number, end: number, seconds: number) {
    const mate = this.mates.get(id)
    if (mate?.doll instanceof Guest) mate.doll.tie(end, seconds)
  }

  sneeze(id: number) {
    const mate = this.mates.get(id)
    if (mate?.state.sheet) this.ghost.hop()
    else if (mate?.doll instanceof Guest) mate.doll.sneeze()
  }

  /** Where the head of a patient is, for the germ. Nobody in a hiding place or under the sheet is given away. */
  head(id: number) {
    const mate = this.mates.get(id)
    if (!mate || !mate.lift.visible || mate.state.sheet) return
    const { x, z } = mate.doll.root.position
    return { x, y: mate.lift.position.y + mate.top - 0.45, z }
  }

  /** Points that jump over the head of whoever made them. */
  pop(id: number, points: number) {
    const sprite = nameTag(`${points < 0 ? '−' : '+'}${Math.abs(points)}`, points < 0 ? '#ff8d78' : '#ffd25e')
    sprite.visible = false
    scene.add(sprite)
    this.pops.push({ id, sprite, age: 0 })
  }

  private float(dt: number, you: number, sees: (f: number) => boolean) {
    this.pops = this.pops.filter((p) => {
      const mate = this.mates.get(p.id)
      p.age += dt
      if (!mate || p.age > 1.7) {
        scene.remove(p.sprite)
        p.sprite.material.map?.dispose()
        p.sprite.material.dispose()
        return false
      }
      const { x, z } = mate.doll.root.position
      const rise = 1 - (1 - Math.min(1, p.age / 0.5)) ** 3
      const away = Math.min(1, Math.max(0.35, Math.hypot(x - camera.position.x, z - camera.position.z) / 3.5))
      p.sprite.visible = p.id !== you && sees(mate.state.f)
      p.sprite.position.set(x, mate.lift.position.y + mate.top + (0.15 + rise * 0.4) * away, z)
      p.sprite.scale.set(3.2 * away, 0.6 * away, 1)
      p.sprite.material.opacity = Math.min(1, (1.7 - p.age) / 0.4)
      return true
    })
  }

  /** For each seat of the lobby, if somebody is in it. */
  get present() {
    return [...this.mates.values()].map(({ state: p }) => p.on && !p.reading)
  }

  /** Everybody who is drawn, to cast a shadow. */
  get bodies() {
    return [...[...this.mates.values()].map((m) => m.doll.root), this.ghost.root]
  }

  point(id: number) {
    this.mates.get(id)?.doll.point()
  }

  /** Where the doll is drawn now, for the voice to come from the right place. */
  at(id: number) {
    return this.mates.get(id)?.doll.root.position
  }

  /** `seats` are for the lobby and for the party at the end; the rest is for the match, inside a house. */
  draw(dt: number, phase: State['phase'], you: number, seats: Scenery['lobby']['seats'], sees: (f: number) => boolean, plan?: Plan, look?: Scenery) {
    let i = 0
    let veiled = false
    const line = seats.slice(0, this.mates.size).map(([x]) => x).sort((a, b) => b - a) // from the left of the screen
    this.float(dt, you, sees)
    for (const [id, mate] of this.mates) {
      const p = mate.state
      if (mate.doll instanceof Guest) mate.doll.crowned(!!p.crown && (this.coronation || phase !== 'over'))
      if (phase !== 'playing') {
        // Out of the match, everybody meets in the hall; at the end, they dance.
        const [x, z] = seats[i++ % seats.length]
        // In the lobby, everybody is a suspect.
        if (mate.doll instanceof Guest) mate.doll.dress(phase === 'lobby' ? { peel: false, slate: line.indexOf(x) + 1 } : emptyHands, '', phase === 'over' && p.bell)
        if (mate.doll instanceof Guest) {
          mate.doll.wear(0)
          mate.doll.sit(false)
          mate.doll.laugh(false)
        }
        const moved = towards(mate.doll.root, x, z, phase === 'lobby' ? 0 : -0.35, dt)
        mate.lift.position.y = 0
        mate.lift.visible = p.on && !!p.reading === (phase === 'over') // some are still at the party, and some have left
        mate.tag.scale.set(1.5, 0.28, 1)
        mate.eyes.visible = false
        mate.doll.root.visible = true
        mate.doll.update(dt, phase === 'over' ? 3.2 : moved, false)
        continue
      }
      const seen = id !== you && !p.hide && !p.closet && sees(p.f)
      mate.lift.visible = seen
      mate.eyes.visible = id !== you && !!p.hide && sees(p.f)
      if (mate.eyes.visible) this.peek(mate, plan!, look!)
      if (mate.doll instanceof Guest) {
        const item = this.grip(id)
        mate.doll.dress(item ? { ...p, item } : p, p.soup, p.bell, p.ill, p.shape, p.build)
        mate.doll.admit(!!p.gown)
        mate.doll.laugh(this.merry(id))
        mate.doll.wear(this.bracelet(id))
        mate.doll.sit(this.patient === id)
        mate.tag.position.y = mate.top + mate.doll.tall
      }
      mate.tag.material.depthTest = !p.bell // the name of whoever has the bell goes through the wall
      if (!seen) continue
      if (this.aboard?.id === id) {
        this.lie(mate, dt)
        continue
      }
      const moved = towards(mate.doll.root, p.x, p.z, p.yaw, dt)
      const { x, z } = mate.doll.root.position
      const up = this.lift(id, { x, z, f: p.f }, dt)
      const floor = plan!.height({ x, z, f: p.f })
      if (up) mate.lift.position.y = floor + Math.min(up, ROOF - mate.tag.position.y) // nobody goes through the ceiling
      else mate.lift.position.y += (floor - mate.lift.position.y) * Math.min(1, dt * 16)
      // From close, the name shrinks, to not cover the screen.
      const away = Math.hypot(mate.doll.root.position.x - camera.position.x, mate.doll.root.position.z - camera.position.z)
      const near = Math.min(1, Math.max(0.3, away / 3.5))
      mate.doll.root.visible = away > 0.55 || Math.abs(mate.lift.position.y - camera.position.y) > 2.5 // right against the nose, it goes away
      mate.tag.scale.set(1.5 * near, 0.28 * near, 1)
      if (p.sheet) {
        // Nobody is told who is in there: neither the name nor the body.
        const { root } = this.ghost
        veiled = mate.doll.root.visible
        mate.doll.root.visible = false
        this.ghost.update(dt, moved, p.fall || !p.on)
        root.position.set(x, root.position.y + mate.lift.position.y, z)
        root.rotation.y = mate.doll.root.rotation.y
        continue
      }
      mate.doll.update(dt, moved, p.fall || !p.on)
    }
    this.ghost.root.visible = veiled
  }

  private lie(mate: Mate, dt: number) {
    const { on, feet, top } = this.aboard!
    const { root } = mate.doll
    on.getWorldPosition(this.spot)
    root.position.x = this.spot.x + feet
    root.position.z = this.spot.z
    root.rotation.y = Math.PI / 2
    root.visible = true
    mate.lift.position.y = this.spot.y + top - 0.2
    mate.tag.scale.set(1.5, 0.28, 1)
    mate.doll.update(dt, 0, true)
  }

  /** Only the eyes show of whoever is hidden. */
  private peek({ eyes, state: p }: Mate, plan: Plan, look: Scenery) {
    const spot = plan.house.objects.find((o) => o.id === p.hide)
    if (!spot) return
    const { yaw, y = 0.6, ahead = 0 } = look.nooks[spot.id]
    eyes.position.set(spot.x - Math.sin(yaw) * (ahead + 0.05), plan.height(spot) + y, spot.z - Math.cos(yaw) * (ahead + 0.05))
    eyes.rotation.y = yaw
    eyes.scale.y = Math.sin((performance.now() / 1000) * 1.7 + p.id) > 0.97 ? 0.1 : 1 // blinks
  }
}
