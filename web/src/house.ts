import * as THREE from 'three'
import { handBell } from './bell'
import { piece } from './assets'
import { bake } from './bake'
import { itemModel } from './carried'
import { bucket, cruiseGadgets } from './cruise-furniture'
import { hospitalGadgets } from './hospital-shelves'
import { flame, makers, shelfBelow } from './furniture'
import { doorLeaf, gadgets, type Gadget, type Mood } from './gadgets'
import { Gloom, type Dusk } from './gloom'
import { liftCabin, liftGate } from './lift'
import { box, color, paint, part, tube } from './models'
import { STORY } from './plan'
import { fruitBowl } from './pranks'
import type { PlotLook } from './scenarios'
import { strike, torch } from './stage'
import type { Box, House, Plot, Spot, Thing } from './types'

/** How many real lights the house has on at the same time: the closest ones to whoever looks. */
const REAL_LIGHTS = 3

interface Lamp extends Spot {
  power: number
  /** Only goes on after the light of the cellar is back. */
  late: boolean
  /** It fails now and then. */
  bad: boolean
}

/** A piece that goes around the house. `home` is where it stays after its puzzle is solved. */
interface Walker {
  id: string
  g: THREE.Group
  f: number
  rest: number
  home?: Thing
  quick?: boolean
}

/** What the house needs to know at each frame. */
export interface Scene extends Omit<Mood, 'dt' | 'time' | 'lit'> {
  me: Spot
  dark: boolean
  doors: string[]
  /** Where the cabin of the lift is, in floors, and on which one the door is open. */
  lift: { at: number; open?: number }
  /** The height of the floor at a point, in the world. */
  ground(p: Spot): number
}

/** Drawn along the axes of the house, whatever is near. */
const unturned = new Set(['handrail', 'folding-screen', 'column', 'clothesline', 'bulwark', 'pool', 'deck-bar', 'funnel', 'engine', 'buffet', 'crate'])

/** What the house itself keeps in place, in any plot. */
const standing: Partial<Record<Thing['kind'], () => THREE.Object3D>> = { 'fruit-bowl': fruitBowl, bucket }

/** Where the back of a piece of furniture goes: the closest wall. Returns the turn of the front. */
function facing(b: Box, house: House) {
  const [w, d] = [b.x2 - b.x1, b.z2 - b.z1]
  const near = { north: Infinity, south: Infinity, west: Infinity, east: Infinity }
  for (const o of house.boxes) {
    if (!(o.kind === 'wall' || o.kind === 'bulwark') || o.f !== b.f || o.y > 0) continue
    if (o.x1 < b.x2 && o.x2 > b.x1) {
      if (o.z2 <= b.z1 + 0.01) near.north = Math.min(near.north, b.z1 - o.z2)
      if (o.z1 >= b.z2 - 0.01) near.south = Math.min(near.south, o.z1 - b.z2)
    }
    if (o.z1 < b.z2 && o.z2 > b.z1) {
      if (o.x2 <= b.x1 + 0.01) near.west = Math.min(near.west, b.x1 - o.x2)
      if (o.x1 >= b.x2 - 0.01) near.east = Math.min(near.east, o.x1 - b.x2)
    }
  }
  // A long piece always has the long side against the wall. For the others, it only settles the corners.
  const long = Math.max(w, d) > 2 * Math.min(w, d)
  const bed = b.kind === 'hotel-bed' || b.kind === 'hospital-bed' // a bed has the headboard against the wall, which is the short side
  const bias = (w >= d === !bed ? 1 : -1) * (long || bed ? 100 : 0.12)
  const options: [number, number][] = [
    [near.north - bias, 0], [near.south - bias, Math.PI], [near.west + bias, Math.PI / 2], [near.east + bias, -Math.PI / 2],
  ]
  return options.sort((p, q) => p[0] - q[0])[0][1]
}

/** Whoever reads may be right against the bookcase, and a book an arm away would be inside of it. So it comes very close to the eye and shrinks as much: on the screen, the size is the same. */
const IN_HAND = 0.35

const smooth = (t: number) => t * t * (3 - 2 * t)

export class HouseView {
  root = new THREE.Group()
  private floors = new Map<number, THREE.Group>()
  private finds = new Map<number, THREE.Group>()
  private found = new Map<string, THREE.Group>()
  private clues = new Map<string, { f: number; g: THREE.Group; star: THREE.Object3D }>()
  /** The furniture that moves, which is of the house and works for any plot. */
  private machines: { kind: string; f: number; x: number; z: number; gadget: Gadget }[] = []
  /** The pieces of the plot of the match, one layer for each floor. */
  private props = new Map<number, THREE.Group>()
  private propGadgets: Gadget[] = []
  private findGadgets: Gadget[] = []
  /** The pieces that go around the house. */
  private walkers: Walker[] = []
  /** The same, for what the plot puts in the house. */
  private carts: Walker[] = []
  /** Where what is carried by two has to get to. */
  private stand?: Thing
  private cast?: PlotLook
  private gates: { f: number; move: ReturnType<typeof liftGate> }[] = []
  private cabin?: THREE.Group
  /** The puzzle that lights the cellar and the attic. */
  private light = ''
  private byId = new Map<string, Gadget>()
  /** What is in the hand of whoever reads. */
  private held?: { g: THREE.Object3D; id: string; from: THREE.Vector3; turn: THREE.Quaternion; to: THREE.Vector3; face: THREE.Quaternion; t: number; back: boolean }
  /** What goes away with a box that this plot takes out of the way. */
  private leaving: { id: string; o: THREE.Object3D }[] = []
  private doors: { id: string; swing: (open: boolean, dt: number) => void }[] = []
  private lamps: Lamp[] = []
  private pool: { light: THREE.PointLight | THREE.SpotLight; lamp?: Lamp; level: number }[] = []
  private ambient = new THREE.HemisphereLight(0xb9a6e6, 0x6b4a63, 1)
  private power = 1
  private time = 0
  private doorsBefore = ''
  /** Only where the light is darker, with shadows and a wet floor. */
  readonly gloom?: Gloom
  /** Whether nothing stands between two spots. Set by whoever knows the walls. */
  sight?: (a: Spot, b: Spot) => boolean

  constructor(readonly house: House, { gloomy }: { gloomy?: Dusk } = {}) {
    if (gloomy) {
      this.gloom = new Gloom(house, this.root, torch, gloomy)
      this.ambient.color.set(gloomy.sky)
      this.ambient.groundColor.set(gloomy.ground)
    }
    for (const f of house.floors) {
      const g = new THREE.Group()
      const [finds, props] = [new THREE.Group(), new THREE.Group()]
      finds.userData.moves = props.userData.moves = true
      g.position.y = f.f * STORY
      g.userData.floor = true
      g.add(finds, props)
      this.finds.set(f.f, finds)
      this.props.set(f.f, props)
      this.floors.set(f.f, g)
      this.root.add(g)
    }
    for (let i = 0; i < REAL_LIGHTS; i++) {
      const light = this.gloom?.light() ?? new THREE.PointLight(0xffdcb0, 0, 15, 1.5)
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

  /** Puts a decoration on a floor, with the height counted from that floor. */
  floorOf = (f: number) => this.floors.get(f)!
  add = (f: number, ...objects: THREE.Object3D[]) => void this.floors.get(f)!.add(...objects)

  /** Something that is only there with that box. */
  belongs(id: string, o: THREE.Object3D) {
    this.leaving.push({ id, o })
  }

  private furnish(b: Box) {
    if (b.kind === 'wall' || b.kind === 'stair-side') return
    const g = new THREE.Group()
    g.position.set((b.x1 + b.x2) / 2, 0, (b.z1 + b.z2) / 2)
    const [w, d] = [b.x2 - b.x1, b.z2 - b.z1]
    this.add(b.f, g)
    if (b.kind === 'elevator-door') {
      this.gates.push({ f: b.f, move: liftGate(g, w, b.h) })
      if (this.cabin) return
      const [x1, x2, z1, z2] = [b.x1 - 0.3, b.x2 + 0.3, 0.15, b.z1]
      this.cabin = liftCabin(x2 - x1, z2 - z1)
      this.cabin.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2)
      bake(this.cabin, !!this.gloom)
      this.root.add(this.cabin)
      return
    }
    if (b.kind === 'door') {
      const stair = this.house.stairs.find((s) => (s.f === b.f || s.f === b.f - 1) && s.x1 < b.x2 + 0.5 && s.x2 > b.x1 - 0.5 && s.z1 < b.z2 && s.z2 > b.z1)
      g.rotation.y = Math.PI / 2 // facing x; the length of the leaf runs along z
      const away = stair && (stair.x1 + stair.x2) / 2 > g.position.x ? -1 : 1
      const hinge = g.position.z < 10 ? 1 : -1 // on the side of the outer wall
      this.doors.push({ id: b.id!, swing: doorLeaf(g, d, b.h, hinge, hinge * away * 1.4) })
      return
    }
    if (b.kind in hospitalGadgets) {
      Object.assign(g.userData, { moves: true, id: b.id }) // it slides instead of going away
      this.machines.push({ kind: b.kind, f: b.f, x: g.position.x, z: g.position.z, gadget: hospitalGadgets[b.kind](w, b.h, d, g) })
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

  /** A chandelier, or a hanging bulb on the floors without luxury. */
  lamp(f: number, x: number, z: number, power: number, { bare = false, late = false, tube: kind = '' as '' | 'good' | 'bad' } = {}) {
    const g = new THREE.Group()
    g.position.set(x, 2.62, z)
    g.add(part(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), paint(color.iron), [0, 0.32, 0]))
    if (kind) {
      const bulb = kind === 'bad' ? badTube : goodTube
      for (const s of [-1, 1]) g.add(part(tube(0.028, 0.028, 1.2, 6), bulb, [0, 0.12, s * 0.07], [0, 0, Math.PI / 2]))
      g.add(part(box(1.3, 0.05, 0.3), paint(0x59625e), [0, 0.17, 0]))
      if (kind === 'bad') g.rotation.z = 0.12
    } else if (bare) g.add(part(new THREE.CylinderGeometry(0.05, 0.2, 0.14, 7), paint(color.iron), [0, 0.06, 0]), part(new THREE.IcosahedronGeometry(0.08, 1), late ? this.lateBulb : flame, [0, -0.04, 0]))
    else {
      g.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), paint(color.mustard, 0.1)))
      for (let i = 0; i < 6; i++) g.add(part(new THREE.ConeGeometry(0.045, 0.16, 5), flame, [Math.cos(i * 1.047) * 0.36, 0.12, Math.sin(i * 1.047) * 0.36]))
      if (this.gloom) g.add(part(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 8), flame, [0, -0.04, 0])) // the light goes down, and does not reach the plate
    }
    this.lamps.push({ f, x, z, power, late, bad: kind === 'bad' })
    this.add(f, g)
  }

  private lateBulb = new THREE.MeshLambertMaterial({ color: 0x8a7a55, emissive: 0xffc765, emissiveIntensity: 0 })

  /** Takes the house away. After this, it cannot be drawn again. */
  strike() {
    strike(this.root, ...[...this.clues.values()].map((c) => c.g))
    this.gloom?.strike()
  }

  /** Joins the meshes. Call it after everything is in place. */
  settle() {
    for (const g of this.floors.values()) bake(g, !!this.gloom)
  }

  setFinds(list: Thing[]) {
    this.gloom?.redraw()
    for (const g of this.finds.values()) g.clear()
    this.found.clear()
    this.findGadgets = []
    this.walkers = []
    this.held = undefined
    list.forEach((o, i) => {
      const g = new THREE.Group()
      g.position.set(o.x, o.y, o.z)
      if (o.kind === 'mark') this.scribble(g, o)
      else if (o.kind === 'letter') this.letter(g, o, i)
      else if (o.kind === 'bell') this.bell(g, o)
      else if (o.kind === 'ingredient') this.item(g, o, i)
      else if (this.cast?.props[o.kind]) this.drawn(g, o)
      else this.book(g, o, i)
      this.finds.get(o.f)!.add(g)
      this.found.set(o.id, g)
    })
  }

  /** Where the base of a piece stands: on the furniture under it, on the floor or, on a wall, at its own point. */
  private rest(o: Thing) {
    if (o.y <= 0.15) return 0
    const tops = this.house.boxes.filter((b) => b.f === o.f && o.x > b.x1 && o.x < b.x2 && o.z > b.z1 && o.z < b.z2).map((b) => b.y + b.h)
    const under = Math.max(...tops.filter((t) => t <= o.y + 0.06))
    return o.y - under < 0.35 ? under : o.y
  }

  /** A find that the plot draws: a candle, a tile, a decoration of a room. */
  private drawn(g: THREE.Group, o: Thing) {
    g.userData.fixed = true
    const { turn, y = this.rest(o), gadget, roams, quick } = this.cast!.props[o.kind]!(g, o)
    if (roams) this.walkers.push({ id: o.id, g, f: o.f, rest: y, quick, home: o.kind === 'coffin' ? this.stand : undefined })
    g.position.y = y
    if (turn === undefined) this.faceRoom(g, o)
    else g.rotation.y = turn
    bake(g, !!this.gloom)
    if (!gadget) return
    this.findGadgets.push(gadget)
    this.byId.set(o.id, gadget)
  }

  private bell(g: THREE.Group, o: Thing) {
    g.add(handBell())
    const shelf = this.shelfAt(o)
    g.position.y = shelf || o.y - 0.06
  }

  /** An ingredient on the floor, with a small star so that it does not pass for a decoration. */
  private item(g: THREE.Group, o: Thing, i: number) {
    g.userData.fixed = true
    const body = itemModel(o.id)
    body.rotation.y = i * 1.9
    const star = part(new THREE.OctahedronGeometry(0.05), paint(color.mustard, 0.9), [0, 0.62, 0])
    g.add(body, star)
  }

  /** An ingredient changed places. Without a point, somebody has it or it is in the soup. `y` is counted from the floor. */
  moveItem(id: string, at?: Spot & { y: number }) {
    const g = this.found.get(id)
    if (!g) return
    g.visible = !!at
    if (!at) return
    g.position.set(at.x, at.y, at.z)
    this.finds.get(at.f)!.add(g)
  }

  /** The bell rang and is gone from its place. */
  drop(id: string) {
    this.found.get(id)?.clear()
    this.found.delete(id)
  }

  private book(g: THREE.Group, o: Thing, i: number) {
    const covers = [0xa8364f, 0x58b7a4, color.mustard, 0x8fa3e8, 0xd98452]
    for (const name of ['cover', 'pages']) {
      const mesh = glowing(piece('book', name), 0.28, name === 'cover' ? covers[i % covers.length] : 0xffffff)
      mesh.position.y = -0.18 // the model has the base at zero, and a find turns around its middle
      g.add(mesh)
    }
    const shelf = this.shelfAt(o)
    if (!shelf) return void g.rotation.set(-Math.PI / 2, 0, i % 2 ? 0.5 : -0.4)
    // Standing on the shelf, with the spine out and half pulled.
    this.faceRoom(g, o, 'bookcase')
    g.translateZ(-0.03)
    g.position.y = shelf + 0.18
    g.rotateY(Math.PI / 2)
    g.rotateX(i % 2 ? 0.1 : -0.08)
  }

  private letter(g: THREE.Group, o: Thing, i: number) {
    g.add(glowing(piece('letter'), 0.3))
    const shelf = this.shelfAt(o)
    if (!shelf) {
      g.position.y -= 0.03 // the envelope is thinner than the gap of its place
      return void g.rotation.set(-Math.PI / 2, 0, i * 1.3)
    }
    // Leaning on the books, at the edge of the shelf.
    this.faceRoom(g, o, 'bookcase')
    g.translateZ(-0.05)
    g.position.y = shelf + 0.12
    g.rotateX(-0.15)
  }

  /** The height of the shelf right below a find. Zero if it is not in a bookcase. */
  private shelfAt(o: Thing) {
    const b = this.house.boxes.find((b) => b.kind === 'bookcase' && b.f === o.f && gap(b, o) < 0.2)
    return b && o.y > 1.2 ? shelfBelow(b.h, o.y) : 0
  }

  /** Brings a book or a letter to the hand of whoever reads. Returns false if it does not leave its place. */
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
    // It only turns to the front after it is out of the other books.
    h.g.quaternion.slerpQuaternions(h.turn, h.face, smooth(Math.max(0, h.t - 0.35) / 0.65))
    if (!h.back || h.t > 0) return
    this.held = undefined
    this.markRead(h.id)
  }

  /** Swaps the pieces and the clues in the house for the ones of the plot of this match. */
  setPlot(plot: Plot, look: PlotLook) {
    this.gloom?.redraw()
    this.light = plot.light
    this.cast = look
    this.propGadgets = []
    this.carts = []
    this.stand = plot.objects.find((o) => o.kind === 'bier')
    this.byId.clear()
    strike(...[...this.clues.values()].map((c) => c.g))
    this.clues.clear()
    for (const layer of this.props.values()) strike(...layer.children)
    // Of the house, only what the plot wants to draw matters, like the guests in the beds.
    for (const o of [...this.house.objects, ...plot.objects]) {
      if (o.kind === 'clue') {
        this.addClue(o, look.clues[o.id])
        continue
      }
      const draw = look.props[o.kind]
      if (!draw) continue
      const g = new THREE.Group()
      const { turn, y = this.rest(o), gadget, roams, quick } = draw(g, o)
      if (roams) this.carts.push({ id: o.id, g, f: o.f, rest: y, quick })
      g.position.set(o.x, y, o.z)
      if (turn === undefined) this.faceRoom(g, o)
      else g.rotation.y = turn
      bake(g, !!this.gloom)
      this.props.get(o.f)!.add(g)
      if (!gadget) continue
      this.propGadgets.push(gadget)
      this.byId.set(o.id, gadget)
    }
    // Each machine answers for the object closest to it: there are two fuse boxes and many wardrobes.
    for (const m of this.machines) {
      const far = (o: Spot) => Math.hypot(o.x - m.x, o.z - m.z)
      const own = [...this.house.objects, ...plot.objects]
        .filter((o) => o.f === m.f && (o.kind === m.kind || o.id === m.kind || (o.kind === 'cauldron' && m.kind === 'stove')))
        .sort((p, q) => far(p) - far(q))[0]
      if (own) this.byId.set(own.id, m.gadget)
    }
  }

  /** A clue of the crime, that only enters the house when showClues says so. */
  private addClue(o: Thing, draw: (g: THREE.Group) => void) {
    const g = new THREE.Group()
    g.position.set(o.x, o.y, o.z)
    if (o.y > 1) this.faceRoom(g, o)
    draw(g)
    bake(g, !!this.gloom)
    // A star over it, to be found from afar.
    const star = part(new THREE.OctahedronGeometry(0.09), paint(color.mustard, 0.9))
    g.add(star)
    this.clues.set(o.id, { f: o.f, g, star })
  }

  /** The clues that are loose in the house now. */
  showClues(ids: string[]) {
    for (const [id, c] of this.clues) {
      if (ids.includes(id)) this.finds.get(c.f)!.parent!.add(c.g)
      else c.g.removeFromParent()
    }
  }

  /** Turns a piece of a wall, or of a bookcase, to the inside of the room. */
  private faceRoom(g: THREE.Group, o: Thing, against = 'wall') {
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

  /** A chalk scribble. The right drawing only shows to whoever reads it. */
  private scribble(g: THREE.Group, o: Thing) {
    g.userData.fixed = true
    this.faceRoom(g, o)
    g.add(part(new THREE.PlaneGeometry(0.62, 0.62), chalk()))
    g.position.y = 1.55
  }

  /** A find this person has already read stops glowing. */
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

  /** A scare in the piece with this id: the wardrobe shakes, the cuckoo comes out, the fuse box sparks, the chest sneezes. */
  startle(id: string) {
    this.byId.get(id)?.startle?.()
  }

  /** What can be seen now, for the ray that points. */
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
    // A blink before it goes off and another when it comes back
    const flicker = this.power > 0.04 && this.power < 0.9 ? (Math.sin(this.time * 47) > 0 ? 1 : 0.25) : 1
    const breath = 1 + Math.sin(this.time * 9) * 0.03 + Math.sin(this.time * 23) * 0.02
    const lit = !this.light || s.done.has(this.light)
    flame.emissiveIntensity = 1.2 * this.power * flicker
    this.lateBulb.emissiveIntensity = lit ? 1.2 * this.power * flicker : 0
    goodTube.emissiveIntensity = 1.5 * this.power * flicker
    badTube.emissiveIntensity = 1.5 * this.power * flicker * stutter(this.time)
    this.shine(dt, me, lit, this.power * flicker * breath)
    const gloom = !lit && this.lamps.some((l) => l.f === me.f && l.late) ? 0.4 : 1
    const [out, on] = this.gloom?.dusk.day ?? [0, 0]
    const day = this.gloom ? out + (on - out) * this.power * gloom : 0.4 + 1.5 * this.power * gloom
    this.ambient.intensity += (day - this.ambient.intensity) * Math.min(1, dt * 6)
    if (this.gloom) {
      const doors = s.doors.join()
      if (doors !== this.doorsBefore) this.gloom.redraw()
      this.doorsBefore = doors
      this.gloom.update(dt, me, this.power)
    }

    const mood: Mood = { ...s, dt, time: this.time, lit }
    for (const { gadget } of this.machines) gadget.update(mood)
    for (const gadget of this.propGadgets) gadget.update(mood)
    for (const gadget of this.findGadgets) gadget.update(mood)
    for (const w of this.walkers) this.roam(w, dt, s)
    for (const w of this.carts) this.roam(w, dt, s)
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

  /** Where something of the plot that moves is drawn now. */
  cart(id: string) {
    return this.carts.find((c) => c.id === id)?.g
  }

  /** Takes a piece to where the server said, without a jump. Changing floors also changes the layer it is drawn in. */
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
    const pull = Math.min(1, dt * (w.quick ? 20 : 12))
    g.position.x += (t.x - g.position.x) * pull
    g.position.z += (t.z - g.position.z) * pull
    g.position.y += (goal - g.position.y) * pull
    g.rotation.y += Math.atan2(Math.sin(t.yaw - g.rotation.y), Math.cos(t.yaw - g.rotation.y)) * pull
  }

  /** Takes the few real lights to the closest chandeliers, putting one out before it moves. */
  private shine(dt: number, me: Spot, lit: boolean, power: number) {
    const far = new Map(this.lamps.filter((l) => l.f === me.f && (lit || !l.late)).map((l) => [l, Math.hypot(l.x - me.x, l.z - me.z)]))
    let near = [...far.keys()].sort((p, q) => far.get(p)! - far.get(q)!)
    if (this.gloom && this.sight) {
      // Here a wall does stop the light, so a lamp in the next room is a waste. One that is on stays a little longer, not to blink at each door.
      near = near.slice(0, 9)
      for (const l of near) far.set(l, far.get(l)! + (this.sight(me, l) ? 0 : 7) - (this.pool.some((p) => p.lamp === l) ? 1.2 : 0))
      near.sort((p, q) => far.get(p)! - far.get(q)!)
    }
    near = near.slice(0, this.pool.length)
    const idle = near.filter((l) => !this.pool.some((p) => p.lamp === l))
    for (const p of this.pool) {
      const stays = !!p.lamp && near.includes(p.lamp)
      p.level = Math.max(0, Math.min(1, p.level + (stays ? dt : -dt) * 4))
      if (!stays && p.level === 0) {
        p.lamp = idle.shift()
        if (p.lamp && this.gloom) this.gloom.place(p.light, p.lamp.x, p.lamp.f * STORY + 2.35, p.lamp.z)
        else if (p.lamp) p.light.position.set(p.lamp.x, p.lamp.f * STORY + 2.35, p.lamp.z)
      }
      p.light.intensity = p.lamp ? p.lamp.power * (this.gloom?.dusk.glare ?? 1) * p.level * power * (p.lamp.bad ? stutter(this.time) : 1) : 0
    }
  }
}

const coldTube = () => new THREE.MeshLambertMaterial({ color: 0xdff5ea, emissive: 0xcff5e2, emissiveIntensity: 1.5 })
const [goodTube, badTube] = [coldTube(), coldTube()]

/** A tube at the end of its life: fine for a while, and then it blinks. Never more than three times a second. */
function stutter(time: number) {
  return Math.sin(time * 0.9) + Math.sin(time * 2.3 + 1) > 1.15 && Math.sin(time * 17) < 0 ? 0.12 : 1
}

/** A find glows a little, to stand out in the dark. The copy of the material is its own, because it stops glowing once it is read. */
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
