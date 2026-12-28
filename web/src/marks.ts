import * as THREE from 'three'
import { characterOf } from './characters'
import { nameTag } from './models'
import type { Plan } from './plan'
import { scene, strike } from './stage'
import type { PlayerState, Spot, State } from './types'

// Notices that go through walls: what somebody pointed at and the hiding places of this blackout.

function gem(tint: THREE.ColorRepresentation, size: number) {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(size),
    new THREE.MeshBasicMaterial({ color: tint, depthTest: false, fog: false, transparent: true }),
  )
  m.renderOrder = 10
  return m
}

function label(text: string, tint: string, y: number) {
  const tag = nameTag(text, tint)
  tag.material.depthTest = false
  tag.renderOrder = 10
  tag.position.y = y
  return tag
}

/** One for each person: pointing again takes the mark along. */
export class Pointers {
  private marks = new Map<number, { group: THREE.Group; until: number }>()

  place(who: PlayerState, name: string, text: string, at: THREE.Vector3) {
    this.drop(who.id)
    const { tint } = characterOf(who.character)
    const group = new THREE.Group()
    group.add(gem(tint, 0.13), label(`${name}: ${text || 'olha aqui'}`, tint, 0.38))
    group.position.copy(at)
    scene.add(group)
    this.marks.set(who.id, { group, until: performance.now() + 5000 })
  }

  private drop(id: number) {
    const old = this.marks.get(id)
    if (old) scene.remove(old.group)
    this.marks.delete(id)
  }

  draw(dt: number) {
    for (const [id, m] of this.marks) {
      m.group.children[0].rotation.y += dt * 3
      if (performance.now() > m.until) this.drop(id)
    }
  }
}

/** Shows the open hiding places of this floor, through the walls. The way to them is on the screen, in Ui.updateShelters. */
export class HideMarks {
  private marks = new Map<string, { at: Spot; g: THREE.Group; stone: THREE.Mesh }>()

  constructor(plan: Plan) {
    for (const o of plan.house.objects) {
      if (o.kind !== 'esconderijo') continue
      const g = new THREE.Group()
      const stone = gem(0xeab13c, 0.2)
      g.add(stone, label(shelterName(o), '#eab13c', 0.46))
      g.position.set(o.x, plan.height(o) + Math.max(1.25, o.y + 0.5), o.z)
      g.visible = false
      this.marks.set(o.id, { at: o, g, stone })
      scene.add(g)
    }
  }

  strike() {
    strike(...[...this.marks.values()].map((m) => m.g))
    this.marks.clear()
  }

  draw(dt: number, s: State, me: Spot) {
    for (const [id, { at, g, stone }] of this.marks) {
      g.visible = s.phase === 'playing' && at.f === me.f && s.hides.includes(id) && !s.players.some((p) => p.hide === id)
      if (!g.visible) continue
      // From afar the sign grows, or nobody could read it on a phone.
      g.scale.setScalar(Math.max(1, Math.hypot(at.x - me.x, at.z - me.z) / 5))
      stone.rotation.y += dt * 2.4
    }
  }
}

/** "embaixo da cama" becomes "Cama". */
export function shelterName(o: { label: string }) {
  const name = o.label.replace(/^(embaixo|atrás|dentro|entre) (da|do|os) /, '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}
