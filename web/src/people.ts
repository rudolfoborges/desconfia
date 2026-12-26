import * as THREE from 'three'
import { hasModel } from './assets'
import { emptyHands } from './carried'
import { characterOf } from './characters'
import { Guest } from './guest'
import { Doll, nameTag, peekingEyes } from './models'
import type { Plan } from './plan'
import type { Scenery } from './scenarios'
import { camera, scene, towards } from './stage'
import type { PlayerState, State } from './types'

interface Mate {
  doll: Doll | Guest
  /** Leva o boneco até a altura do piso; a queda e o passo mexem só no boneco. */
  lift: THREE.Group
  eyes: THREE.Group
  tag: THREE.Sprite
  /** A altura do nome com a cabeça de tamanho normal. */
  top: number
  state: PlayerState
}

/** Os bonecos de todo mundo da sala. */
export class People {
  private mates = new Map<number, Mate>()

  /** Acompanha quem entrou, saiu ou trocou de personagem. */
  sync(players: PlayerState[]) {
    for (const p of players) {
      let mate = this.mates.get(p.id)
      if (mate && mate.state.character !== p.character) {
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
    // Enquanto o modelo de alguém não chega, entra o boneco de blocos na cor dele.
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

  /** O soluço de alguém: o boneco pula. */
  hop(id: number) {
    const doll = this.mates.get(id)?.doll
    if (doll instanceof Guest) doll.hop()
  }

  point(id: number) {
    this.mates.get(id)?.doll.point()
  }

  /** Onde o boneco está desenhado agora, para a voz sair do lugar certo. */
  at(id: number) {
    return this.mates.get(id)?.doll.root.position
  }

  draw(dt: number, phase: State['phase'], you: number, plan: Plan, look: Scenery, sees: (f: number) => boolean) {
    let i = 0
    for (const [id, mate] of this.mates) {
      const p = mate.state
      if (phase !== 'playing') {
        // Fora da partida, todo mundo se reúne no hall; no fim, dança.
        if (mate.doll instanceof Guest) mate.doll.dress(emptyHands, '', phase === 'over' && p.bell)
        const [x, z] = look.lobby.seats[i++ % look.lobby.seats.length]
        const moved = towards(mate.doll.root, x, z, -0.35, dt)
        mate.lift.position.y = 0
        mate.lift.visible = p.on
        mate.tag.scale.set(1.5, 0.28, 1)
        mate.eyes.visible = false
        mate.doll.update(dt, phase === 'over' ? 3.2 : moved, false)
        continue
      }
      const seen = id !== you && !p.hide && !p.closet && sees(p.f)
      mate.lift.visible = seen
      mate.eyes.visible = id !== you && !!p.hide && sees(p.f)
      if (mate.eyes.visible) this.peek(mate, plan, look)
      if (mate.doll instanceof Guest) {
        mate.doll.dress(p, p.soup, p.bell)
        mate.tag.position.y = mate.top + mate.doll.tall
      }
      mate.tag.material.depthTest = !p.bell // de quem anda com o sino, o nome atravessa a parede
      if (!seen) continue
      const moved = towards(mate.doll.root, p.x, p.z, p.yaw, dt)
      const { x, z } = mate.doll.root.position
      mate.lift.position.y += (plan.height({ x, z, f: p.f }) - mate.lift.position.y) * Math.min(1, dt * 16)
      // De perto, o nome encolhe para não tapar a tela.
      const away = Math.hypot(mate.doll.root.position.x - camera.position.x, mate.doll.root.position.z - camera.position.z)
      const near = Math.min(1, Math.max(0.3, away / 3.5))
      mate.doll.root.visible = away > 0.55 || Math.abs(mate.lift.position.y - camera.position.y) > 2.5 // colado no nariz, some
      mate.tag.scale.set(1.5 * near, 0.28 * near, 1)
      mate.doll.update(dt, moved, p.fall || !p.on)
    }
  }

  /** De quem está escondido só aparecem os olhos. */
  private peek({ eyes, state: p }: Mate, plan: Plan, look: Scenery) {
    const spot = plan.house.objects.find((o) => o.id === p.hide)
    if (!spot) return
    const { yaw, y = 0.6, ahead = 0 } = look.nooks[spot.id]
    eyes.position.set(spot.x - Math.sin(yaw) * (ahead + 0.05), plan.height(spot) + y, spot.z - Math.cos(yaw) * (ahead + 0.05))
    eyes.rotation.y = yaw
    eyes.scale.y = Math.sin((performance.now() / 1000) * 1.7 + p.id) > 0.97 ? 0.1 : 1 // pisca
  }
}
