import * as THREE from 'three'
import { handBell } from './bell'
import { piece } from './assets'
import { bake } from './bake'
import { itemModel } from './carried'
import { bucket, cruiseGadgets } from './cruise-furniture'
import { flame, makers, shelfBelow } from './furniture'
import { doorLeaf, gadgets, type Gadget, type Mood } from './gadgets'
import { liftCabin, liftGate } from './lift'
import { color, paint, part } from './models'
import { STORY } from './plan'
import { fruitBowl } from './pranks'
import type { PlotLook } from './scenarios'
import type { Box, House, Plot, Spot, Thing } from './types'

/** Quantas luzes de verdade a casa acende ao mesmo tempo: as mais perto de quem olha. */
const REAL_LIGHTS = 3

interface Lamp extends Spot {
  power: number
  /** Só acende depois que a luz do porão volta. */
  late: boolean
}

/** Uma peça que anda pela casa. `home` é onde ela fica depois que o enigma dela é resolvido. */
interface Walker {
  id: string
  g: THREE.Group
  f: number
  rest: number
  home?: Thing
}

/** O que a casa precisa saber a cada quadro. */
export interface Scene extends Omit<Mood, 'dt' | 'time' | 'lit'> {
  me: Spot
  dark: boolean
  doors: string[]
  /** Onde a cabine do elevador está, em andares, e em qual a porta está aberta. */
  lift: { at: number; open?: number }
  /** A altura do piso em um ponto, no mundo. */
  ground(p: Spot): number
}

/** Drawn along the axes of the house, whatever is near. */
const unturned = new Set(['corrimao', 'biombo', 'pilar', 'varal', 'bulwark', 'pool', 'deck-bar', 'funnel', 'engine', 'buffet', 'crate'])

/** What the house itself keeps in place, in any plot. */
const standing: Partial<Record<Thing['kind'], () => THREE.Object3D>> = { fruteira: fruitBowl, bucket }

/** Para que lado ficam as costas de um móvel: a parede mais perto. Devolve o giro da frente. */
function facing(b: Box, house: House) {
  const [w, d] = [b.x2 - b.x1, b.z2 - b.z1]
  const near = { north: Infinity, south: Infinity, west: Infinity, east: Infinity }
  for (const o of house.boxes) {
    if (!(o.kind === 'parede' || o.kind === 'bulwark') || o.f !== b.f || o.y > 0) continue
    if (o.x1 < b.x2 && o.x2 > b.x1) {
      if (o.z2 <= b.z1 + 0.01) near.north = Math.min(near.north, b.z1 - o.z2)
      if (o.z1 >= b.z2 - 0.01) near.south = Math.min(near.south, o.z1 - b.z2)
    }
    if (o.z1 < b.z2 && o.z2 > b.z1) {
      if (o.x2 <= b.x1 + 0.01) near.west = Math.min(near.west, b.x1 - o.x2)
      if (o.x1 >= b.x2 - 0.01) near.east = Math.min(near.east, o.x1 - b.x2)
    }
  }
  // Móvel comprido encosta sempre pelo lado comprido. Nos outros, ele só desempata no canto.
  const long = Math.max(w, d) > 2 * Math.min(w, d)
  const bed = b.kind === 'cama-hotel' // a cama encosta pela cabeceira, que é o lado curto
  const bias = (w >= d === !bed ? 1 : -1) * (long || bed ? 100 : 0.12)
  const options: [number, number][] = [
    [near.north - bias, 0], [near.south - bias, Math.PI], [near.west + bias, Math.PI / 2], [near.east + bias, -Math.PI / 2],
  ]
  return options.sort((p, q) => p[0] - q[0])[0][1]
}

/**
 * Quem lê pode estar colado na estante, e um livro a um braço de distância ficaria dentro dela.
 * Então ele vem para bem perto do olho e encolhe na mesma medida: na tela, o tamanho é o mesmo.
 */
const IN_HAND = 0.35

const smooth = (t: number) => t * t * (3 - 2 * t)

export class HouseView {
  root = new THREE.Group()
  private floors = new Map<number, THREE.Group>()
  private finds = new Map<number, THREE.Group>()
  private found = new Map<string, THREE.Group>()
  private clues = new Map<string, { f: number; g: THREE.Group; star: THREE.Object3D }>()
  /** Os móveis que se mexem, que são da casa e servem a qualquer enredo. */
  private machines: { kind: string; f: number; x: number; z: number; gadget: Gadget }[] = []
  /** As peças do enredo da partida, uma camada por andar. */
  private props = new Map<number, THREE.Group>()
  private propGadgets: Gadget[] = []
  private findGadgets: Gadget[] = []
  /** As peças que andam pela casa. */
  private walkers: Walker[] = []
  /** Onde o que se leva em dupla precisa chegar. */
  private stand?: Thing
  private cast?: PlotLook
  private gates: { f: number; move: ReturnType<typeof liftGate> }[] = []
  private cabin?: THREE.Group
  /** O enigma que acende o porão e o sótão. */
  private light = ''
  private byId = new Map<string, Gadget>()
  /** O que está na mão de quem lê. */
  private held?: { g: THREE.Object3D; id: string; from: THREE.Vector3; turn: THREE.Quaternion; to: THREE.Vector3; face: THREE.Quaternion; t: number; back: boolean }
  /** What goes away with a box that this plot takes out of the way. */
  private leaving: { id: string; o: THREE.Object3D }[] = []
  private doors: { id: string; swing: (open: boolean, dt: number) => void }[] = []
  private lamps: Lamp[] = []
  private pool: { light: THREE.PointLight; lamp?: Lamp; level: number }[] = []
  private ambient = new THREE.HemisphereLight(0xb9a6e6, 0x6b4a63, 1)
  private power = 1
  private time = 0

  constructor(readonly house: House) {
    for (const f of house.floors) {
      const g = new THREE.Group()
      const [finds, props] = [new THREE.Group(), new THREE.Group()]
      finds.userData.moves = props.userData.moves = true
      g.position.y = f.f * STORY
      g.add(finds, props)
      this.finds.set(f.f, finds)
      this.props.set(f.f, props)
      this.floors.set(f.f, g)
      this.root.add(g)
    }
    for (let i = 0; i < REAL_LIGHTS; i++) {
      const light = new THREE.PointLight(0xffdcb0, 0, 15, 1.5)
      this.pool.push({ light, level: 0 })
      this.root.add(light)
    }
    this.root.add(this.ambient)
    for (const b of house.boxes) this.furnish(b)
    for (const o of house.objects) {
      const piece = standing[o.kind]?.()
      if (!piece) continue
      piece.position.set(o.x, o.kind === 'bucket' ? 0 : o.y, o.z)
      piece.rotation.y = o.x * 5
      this.add(o.f, piece)
    }
  }

  /** Põe um enfeite em um andar, com a altura contada a partir do piso dele. */
  floorOf = (f: number) => this.floors.get(f)!
  add = (f: number, ...objects: THREE.Object3D[]) => void this.floors.get(f)!.add(...objects)

  /** Something that is only there with that box. */
  belongs(id: string, o: THREE.Object3D) {
    this.leaving.push({ id, o })
  }

  private furnish(b: Box) {
    if (b.kind === 'parede' || b.kind === 'lado-escada') return
    const g = new THREE.Group()
    g.position.set((b.x1 + b.x2) / 2, 0, (b.z1 + b.z2) / 2)
    const [w, d] = [b.x2 - b.x1, b.z2 - b.z1]
    this.add(b.f, g)
    if (b.kind === 'porta-elevador') {
      this.gates.push({ f: b.f, move: liftGate(g, w, b.h) })
      if (this.cabin) return
      const [x1, x2, z1, z2] = [b.x1 - 0.3, b.x2 + 0.3, 0.15, b.z1]
      this.cabin = liftCabin(x2 - x1, z2 - z1)
      this.cabin.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2)
      bake(this.cabin)
      this.root.add(this.cabin)
      return
    }
    if (b.kind === 'porta') {
      const stair = this.house.stairs.find((s) => (s.f === b.f || s.f === b.f - 1) && s.x1 < b.x2 + 0.5 && s.x2 > b.x1 - 0.5 && s.z1 < b.z2 && s.z2 > b.z1)
      g.rotation.y = Math.PI / 2 // de frente para x; o comprimento da folha corre em z
      const away = stair && (stair.x1 + stair.x2) / 2 > g.position.x ? -1 : 1
      const hinge = g.position.z < 10 ? 1 : -1 // do lado da parede de fora
      this.doors.push({ id: b.id!, swing: doorLeaf(g, d, b.h, hinge, hinge * away * 1.4) })
      return
    }
    if (b.id) {
      g.userData.moves = true // it may not be in this plot
      this.leaving.push({ id: b.id, o: g })
    }
    const turn = unturned.has(b.kind) ? 0 : facing(b, this.house)
    g.rotation.y = turn
    const [fw, fd] = Math.abs(Math.sin(turn)) > 0.5 ? [d, w] : [w, d]
    const maker = gadgets[b.kind] ?? cruiseGadgets[b.kind]
    if (!maker) {
      makers[b.kind]?.(fw, b.h, fd, g)
      return
    }
    this.machines.push({ kind: b.kind, f: b.f, x: g.position.x, z: g.position.z, gadget: maker(fw, b.h, fd, g) })
  }

  /** Lustre no teto, ou uma lâmpada pendurada nos andares sem luxo. */
  lamp(f: number, x: number, z: number, power: number, { bare = false, late = false } = {}) {
    const g = new THREE.Group()
    g.position.set(x, 2.62, z)
    g.add(part(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), paint(color.iron), [0, 0.32, 0]))
    if (bare) g.add(part(new THREE.CylinderGeometry(0.05, 0.2, 0.14, 7), paint(color.iron), [0, 0.06, 0]), part(new THREE.IcosahedronGeometry(0.08, 1), late ? this.lateBulb : flame, [0, -0.04, 0]))
    else {
      g.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), paint(color.mustard, 0.1)))
      for (let i = 0; i < 6; i++) g.add(part(new THREE.ConeGeometry(0.045, 0.16, 5), flame, [Math.cos(i * 1.047) * 0.36, 0.12, Math.sin(i * 1.047) * 0.36]))
    }
    this.lamps.push({ f, x, z, power, late })
    this.add(f, g)
  }

  private lateBulb = new THREE.MeshLambertMaterial({ color: 0x8a7a55, emissive: 0xffc765, emissiveIntensity: 0 })

  /** Junta as malhas. Chame depois de enfeitar tudo. */
  settle() {
    for (const g of this.floors.values()) bake(g)
  }

  setFinds(list: Thing[]) {
    for (const g of this.finds.values()) g.clear()
    this.found.clear()
    this.findGadgets = []
    this.walkers = []
    this.held = undefined
    list.forEach((o, i) => {
      const g = new THREE.Group()
      g.position.set(o.x, o.y, o.z)
      if (o.kind === 'marca') this.scribble(g, o)
      else if (o.kind === 'carta') this.letter(g, o, i)
      else if (o.kind === 'sino') this.bell(g, o)
      else if (o.kind === 'ingrediente') this.item(g, o, i)
      else if (this.cast?.props[o.kind]) this.drawn(g, o)
      else this.book(g, o, i)
      this.finds.get(o.f)!.add(g)
      this.found.set(o.id, g)
    })
  }

  /** Onde a base de uma peça encosta: no tampo do móvel embaixo dela, no chão ou, na parede, no próprio ponto. */
  private rest(o: Thing) {
    if (o.y <= 0.15) return 0
    const tops = this.house.boxes.filter((b) => b.f === o.f && o.x > b.x1 && o.x < b.x2 && o.z > b.z1 && o.z < b.z2).map((b) => b.y + b.h)
    const under = Math.max(...tops.filter((t) => t <= o.y + 0.06))
    return o.y - under < 0.35 ? under : o.y
  }

  /** Um achado que o enredo desenha: vela, ladrilho, enfeite de quarto. */
  private drawn(g: THREE.Group, o: Thing) {
    g.userData.fixed = true
    const { turn, y = this.rest(o), gadget, roams } = this.cast!.props[o.kind]!(g, o)
    if (roams) this.walkers.push({ id: o.id, g, f: o.f, rest: y, home: o.kind === 'caixao' ? this.stand : undefined })
    g.position.y = y
    if (turn === undefined) this.faceRoom(g, o)
    else g.rotation.y = turn
    bake(g)
    if (!gadget) return
    this.findGadgets.push(gadget)
    this.byId.set(o.id, gadget)
  }

  private bell(g: THREE.Group, o: Thing) {
    g.add(handBell())
    const shelf = this.shelfAt(o)
    g.position.y = shelf || o.y - 0.06
  }

  /** Um ingrediente no chão, com uma estrela pequena para não passar por enfeite. */
  private item(g: THREE.Group, o: Thing, i: number) {
    g.userData.fixed = true
    const body = itemModel(o.id)
    body.rotation.y = i * 1.9
    const star = part(new THREE.OctahedronGeometry(0.05), paint(color.mustard, 0.9), [0, 0.62, 0])
    g.add(body, star)
  }

  /** Um ingrediente mudou de lugar. Sem ponto, ele está com alguém ou na sopa. `y` é contado do piso do andar. */
  moveItem(id: string, at?: Spot & { y: number }) {
    const g = this.found.get(id)
    if (!g) return
    g.visible = !!at
    if (!at) return
    g.position.set(at.x, at.y, at.z)
    this.finds.get(at.f)!.add(g)
  }

  /** O sino tocou e sumiu do lugar. */
  drop(id: string) {
    this.found.get(id)?.clear()
    this.found.delete(id)
  }

  private book(g: THREE.Group, o: Thing, i: number) {
    const covers = [0xa8364f, 0x58b7a4, color.mustard, 0x8fa3e8, 0xd98452]
    for (const name of ['capa', 'miolo']) {
      const mesh = glowing(piece('livro', name), 0.28, name === 'capa' ? covers[i % covers.length] : 0xffffff)
      mesh.position.y = -0.18 // o modelo tem a base no zero, e o achado gira pelo meio
      g.add(mesh)
    }
    const shelf = this.shelfAt(o)
    if (!shelf) return void g.rotation.set(-Math.PI / 2, 0, i % 2 ? 0.5 : -0.4)
    // Em pé na prateleira, com a lombada para fora e meio puxado.
    this.faceRoom(g, o, 'estante')
    g.translateZ(-0.03)
    g.position.y = shelf + 0.18
    g.rotateY(Math.PI / 2)
    g.rotateX(i % 2 ? 0.1 : -0.08)
  }

  private letter(g: THREE.Group, o: Thing, i: number) {
    g.add(glowing(piece('carta'), 0.3))
    const shelf = this.shelfAt(o)
    if (!shelf) {
      g.position.y -= 0.03 // o envelope é mais fino que a folga do lugar
      return void g.rotation.set(-Math.PI / 2, 0, i * 1.3)
    }
    // Encostada nos livros, na beira da prateleira.
    this.faceRoom(g, o, 'estante')
    g.translateZ(-0.05)
    g.position.y = shelf + 0.12
    g.rotateX(-0.15)
  }

  /** A altura da prateleira logo abaixo de um achado. Zero se ele não estiver em uma estante. */
  private shelfAt(o: Thing) {
    const b = this.house.boxes.find((b) => b.kind === 'estante' && b.f === o.f && gap(b, o) < 0.2)
    return b && o.y > 1.2 ? shelfBelow(b.h, o.y) : 0
  }

  /** Traz um livro ou uma carta até a mão de quem lê. Devolve false se for algo que não sai do lugar. */
  take(id: string, eye: THREE.Camera) {
    const g = this.found.get(id)
    if (!g || g.userData.fixed) return false
    this.putBack()
    this.settleHeld(1e3)
    const to = eye.localToWorld(new THREE.Vector3(0, -0.04, -0.62).multiplyScalar(IN_HAND))
    this.held = { g, id, from: g.position.clone(), turn: g.quaternion.clone(), to: g.parent!.worldToLocal(to), face: eye.quaternion.clone(), t: 0, back: false }
    return true
  }

  putBack() {
    if (this.held) this.held.back = true
  }

  private settleHeld(dt: number) {
    const h = this.held
    if (!h) return
    h.t = Math.max(0, Math.min(1, h.t + (h.back ? -dt : dt) / 0.34))
    const ease = smooth(h.t)
    h.g.position.lerpVectors(h.from, h.to, ease)
    h.g.scale.setScalar(1 + (IN_HAND - 1) * ease)
    // Só vira de frente depois de sair do meio dos outros livros.
    h.g.quaternion.slerpQuaternions(h.turn, h.face, smooth(Math.max(0, h.t - 0.35) / 0.65))
    if (!h.back || h.t > 0) return
    this.held = undefined
    this.markRead(h.id)
  }

  /** Troca as peças e as pistas da casa pelas do enredo desta partida. */
  setPlot(plot: Plot, look: PlotLook) {
    this.light = plot.light
    this.cast = look
    this.propGadgets = []
    this.stand = plot.objects.find((o) => o.kind === 'velorio')
    this.byId.clear()
    for (const { g } of this.clues.values()) discard(g)
    this.clues.clear()
    for (const layer of this.props.values()) for (const g of [...layer.children]) discard(g)
    // Da casa, só interessa o que o enredo quer desenhar, como os hóspedes nas camas.
    for (const o of [...this.house.objects, ...plot.objects]) {
      if (o.kind === 'pista') {
        this.addClue(o, look.clues[o.id])
        continue
      }
      const draw = look.props[o.kind]
      if (!draw) continue
      const g = new THREE.Group()
      const { turn, y = this.rest(o), gadget } = draw(g, o)
      g.position.set(o.x, y, o.z)
      if (turn === undefined) this.faceRoom(g, o)
      else g.rotation.y = turn
      bake(g)
      this.props.get(o.f)!.add(g)
      if (!gadget) continue
      this.propGadgets.push(gadget)
      this.byId.set(o.id, gadget)
    }
    // Cada máquina responde pelo objeto mais perto dela: há dois quadros de luz e vários armários.
    for (const m of this.machines) {
      const far = (o: Spot) => Math.hypot(o.x - m.x, o.z - m.z)
      const own = [...this.house.objects, ...plot.objects]
        .filter((o) => o.f === m.f && (o.kind === m.kind || o.id === m.kind || (o.kind === 'caldeirao' && m.kind === 'fogao')))
        .sort((p, q) => far(p) - far(q))[0]
      if (own) this.byId.set(own.id, m.gadget)
    }
  }

  /** Uma pista do crime, que só entra na casa quando showClues mandar. */
  private addClue(o: Thing, draw: (g: THREE.Group) => void) {
    const g = new THREE.Group()
    g.position.set(o.x, o.y, o.z)
    if (o.y > 1) this.faceRoom(g, o)
    draw(g)
    bake(g)
    // Uma estrela por cima, para achar de longe.
    const star = part(new THREE.OctahedronGeometry(0.09), paint(color.mustard, 0.9))
    g.add(star)
    this.clues.set(o.id, { f: o.f, g, star })
  }

  /** As pistas que estão soltas na casa agora. */
  showClues(ids: string[]) {
    for (const [id, c] of this.clues) {
      if (ids.includes(id)) this.finds.get(c.f)!.parent!.add(c.g)
      else c.g.removeFromParent()
    }
  }

  /** Vira uma peça de parede, ou de estante, para dentro do cômodo. */
  private faceRoom(g: THREE.Group, o: Thing, against = 'parede') {
    let best = Infinity
    for (const b of this.house.boxes) {
      if (b.kind !== against || b.f !== o.f || b.y > 0) continue
      const [dx, dz] = [o.x - Math.max(b.x1, Math.min(o.x, b.x2)), o.z - Math.max(b.z1, Math.min(o.z, b.z2))]
      const d = Math.hypot(dx, dz)
      if (d >= best || d === 0) continue
      best = d
      g.rotation.y = Math.atan2(dx, dz)
    }
  }

  /** Um rabisco de giz. O desenho certo só aparece para quem lê. */
  private scribble(g: THREE.Group, o: Thing) {
    g.userData.fixed = true
    this.faceRoom(g, o)
    g.add(part(new THREE.PlaneGeometry(0.62, 0.62), chalk()))
    g.position.y = 1.55
  }

  /** Achado já lido por você perde o brilho. */
  markRead(id: string) {
    const g = this.found.get(id)
    if (!g || g.userData.read) return
    g.userData.read = true
    g.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) return
      const m = (mesh.material as THREE.MeshLambertMaterial).clone()
      m.emissiveIntensity = 0
      m.color.multiplyScalar(0.55)
      m.opacity *= 0.55
      mesh.material = m
    })
  }

  wasRead = (id: string) => !!this.found.get(id)?.userData.read

  /** Um susto na peça com esse id: o armário treme, o cuco sai, o quadro faísca, a arca espirra. */
  startle(id: string) {
    this.byId.get(id)?.startle?.()
  }

  /** O que dá para ver agora, para o raio de "apontar". */
  get visible() {
    return [...this.floors.values()].filter((g) => g.visible)
  }

  sees(f: number) {
    return this.floors.get(f)?.visible ?? false
  }

  update(dt: number, s: Scene) {
    this.time += dt
    this.settleHeld(dt)
    const { me } = s
    for (const [f, g] of this.floors) {
      g.visible = f === me.f || this.house.stairs.some((t) => (t.f === f || t.f + 1 === f) && (t.f === me.f || t.f + 1 === me.f) && gap(t, me) < 11)
    }

    this.power += ((s.dark ? 0 : 1) - this.power) * Math.min(1, dt * (s.dark ? 7 : 2.5))
    // Uma piscada antes de apagar e outra ao acender
    const flicker = this.power > 0.04 && this.power < 0.9 ? (Math.sin(this.time * 47) > 0 ? 1 : 0.25) : 1
    const breath = 1 + Math.sin(this.time * 9) * 0.03 + Math.sin(this.time * 23) * 0.02
    const lit = !this.light || s.done.has(this.light)
    flame.emissiveIntensity = 1.2 * this.power * flicker
    this.lateBulb.emissiveIntensity = lit ? 1.2 * this.power * flicker : 0
    this.shine(dt, me, lit, this.power * flicker * breath)
    const gloom = !lit && this.lamps.some((l) => l.f === me.f && l.late) ? 0.4 : 1
    this.ambient.intensity += (0.4 + 1.5 * this.power * gloom - this.ambient.intensity) * Math.min(1, dt * 6)

    const mood: Mood = { ...s, dt, time: this.time, lit }
    for (const { gadget } of this.machines) gadget.update(mood)
    for (const gadget of this.propGadgets) gadget.update(mood)
    for (const gadget of this.findGadgets) gadget.update(mood)
    for (const w of this.walkers) this.roam(w, dt, s)
    for (const { star } of this.clues.values()) {
      star.position.y = 0.62 + Math.sin(this.time * 3) * 0.06
      star.rotation.y = this.time * 2
    }
    for (const d of this.doors) d.swing(s.doors.includes(d.id), dt)
    for (const l of this.leaving) l.o.visible = !s.doors.includes(l.id)
    if (!this.cabin) return
    const all = this.house.floors.map((f) => f.f)
    for (const { f, move } of this.gates) move(dt, s.lift.open === f, s.lift.at, Math.min(...all), Math.max(...all))
    this.cabin.position.y = s.lift.at * STORY
  }

  /** Leva uma peça que anda até onde o servidor disse, sem pular. Trocar de andar troca também a camada em que ela aparece. */
  private roam(w: Walker, dt: number, s: Scene) {
    const arrived = w.home && s.done.has(w.id) ? { ...w.home, yaw: Math.PI / 2 } : undefined
    const t = s.things.get(w.id) ?? arrived
    if (!t) return
    const { g } = w
    if (t.f !== w.f) {
      g.position.y += (w.f - t.f) * STORY
      w.f = t.f
      this.props.get(t.f)!.add(g)
    }
    const goal = s.ground(t) - t.f * STORY + (arrived ? arrived.y : w.rest)
    if (Math.hypot(t.x - g.position.x, t.z - g.position.z) > 3) g.position.set(t.x, goal, t.z)
    const pull = Math.min(1, dt * 12)
    g.position.x += (t.x - g.position.x) * pull
    g.position.z += (t.z - g.position.z) * pull
    g.position.y += (goal - g.position.y) * pull
    g.rotation.y += Math.atan2(Math.sin(t.yaw - g.rotation.y), Math.cos(t.yaw - g.rotation.y)) * pull
  }

  /** Leva as poucas luzes de verdade para os lustres mais próximos, apagando uma antes de mudar de lugar. */
  private shine(dt: number, me: Spot, lit: boolean, power: number) {
    const near = this.lamps
      .filter((l) => l.f === me.f && (lit || !l.late))
      .sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))
      .slice(0, this.pool.length)
    const idle = near.filter((l) => !this.pool.some((p) => p.lamp === l))
    for (const p of this.pool) {
      const stays = !!p.lamp && near.includes(p.lamp)
      p.level = Math.max(0, Math.min(1, p.level + (stays ? dt : -dt) * 4))
      if (!stays && p.level === 0) {
        p.lamp = idle.shift()
        if (p.lamp) p.light.position.set(p.lamp.x, p.lamp.f * STORY + 2.35, p.lamp.z)
      }
      p.light.intensity = p.lamp ? p.lamp.power * p.level * power : 0
    }
  }
}

/** O achado brilha um pouco, para se destacar no escuro. A cópia do material é só dele, porque perde o brilho quando é lido. */
function glowing(o: THREE.Object3D, light: number, tint: THREE.ColorRepresentation = 0xffffff) {
  o.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) return
    const m = (mesh.material as THREE.MeshLambertMaterial).clone()
    m.color.set(tint)
    m.emissive.set(tint)
    m.emissiveMap = m.map
    m.emissiveIntensity = light
    mesh.material = m
    mesh.frustumCulled = true
  })
  return o
}

/** Tira uma peça da cena e devolve a memória das malhas dela. Os materiais são de todos. */
function discard(g: THREE.Object3D) {
  g.removeFromParent()
  g.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose())
}

function gap(r: { x1: number; x2: number; z1: number; z2: number }, p: Spot) {
  return Math.hypot(p.x - Math.max(r.x1, Math.min(p.x, r.x2)), p.z - Math.max(r.z1, Math.min(p.z, r.z2)))
}

let chalkMaterial: THREE.MeshLambertMaterial | undefined
function chalk() {
  if (chalkMaterial) return chalkMaterial
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const p = c.getContext('2d')!
  p.strokeStyle = '#f1e6cf'
  p.lineCap = 'round'
  p.lineWidth = 6
  p.beginPath()
  // Uma espiral torta com uma interrogação no meio.
  for (let a = 0; a < 17; a += 0.25) p.lineTo(64 + Math.cos(a) * (58 - a * 1.6) + Math.sin(a * 5) * 2.5, 64 + Math.sin(a) * (54 - a * 1.4))
  p.stroke()
  p.font = '700 58px "Bricolage Grotesque Variable", sans-serif'
  p.textAlign = 'center'
  p.fillStyle = '#eab13c'
  p.fillText('?', 64, 84)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return (chalkMaterial = new THREE.MeshLambertMaterial({ map, transparent: true, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35, depthWrite: false }))
}
