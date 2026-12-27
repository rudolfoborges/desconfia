import * as THREE from 'three'
import { image } from './assets'
import { bake } from './bake'
import { Killer } from './killer'
import { ball, box, color, paint, part, tube } from './models'
import { lettering } from './props'
import type { Scenery } from './scenarios'
import { surface, tiledBox } from './surfaces'
import { venues } from './venues'

// The lobby: a small old theater, with a poster of each place and the killer selling the tickets.
// The camera looks to +z, so the left of the screen is on +x.

const WALL = 5.2 // where the back wall is
const [WIDE, TALL] = [1.16, 1.62] // of a poster
const STEP = 1.42 // from one poster to the next
const TOP = 5

interface Poster {
  g: THREE.Group
  paper: THREE.MeshLambertMaterial
  /** Two sets, that take turns. */
  bulbs: [THREE.MeshLambertMaterial, THREE.MeshLambertMaterial]
  /** How much it stands out, from 0 to 1. */
  glow: number
}

/** Breaks a sentence in lines that fit. */
function fold(p: CanvasRenderingContext2D, text: string, width: number) {
  const lines = ['']
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim()
    if (p.measureText(longer).width <= width) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  return lines
}

function print(id: string) {
  const { name, pitch } = venues[id]
  const c = document.createElement('canvas')
  c.width = 384
  c.height = Math.round((384 * TALL) / WIDE)
  const p = c.getContext('2d')!
  p.fillStyle = '#f1e6cf'
  p.fillRect(0, 0, c.width, c.height)
  p.drawImage(image(`capa-${id}`), 14, 14, 356, 356)
  p.textAlign = 'center'
  p.fillStyle = '#8e2740'
  p.font = '400 78px Rakkas, serif'
  p.fillText(name, 192, 434, 356)
  p.fillStyle = '#2a1a2e'
  p.font = '600 25px "Bricolage Grotesque Variable", sans-serif'
  fold(p, pitch, 340).forEach((line, i) => p.fillText(line, 192, 472 + i * 29))
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1 })
}

const bulb = () => new THREE.MeshLambertMaterial({ color: 0x8a7040, emissive: 0xffc765, emissiveIntensity: 0.2, flatShading: true })

/** Bulbs all around a rectangle, one of each set at a time. */
function ring(g: THREE.Group, w: number, h: number, z: number, gap: number, sets: THREE.Material[]) {
  const [nx, ny] = [Math.round(w / gap), Math.round(h / gap)]
  let n = 0
  const put = (x: number, y: number) => g.add(part(ball(0.036, 0), sets[n++ % sets.length], [x, y, z]))
  for (let i = 0; i < nx; i++) put(-w / 2 + (i * w) / nx, h / 2)
  for (let i = 0; i < ny; i++) put(w / 2, h / 2 - (i * h) / ny)
  for (let i = 0; i < nx; i++) put(w / 2 - (i * w) / nx, -h / 2)
  for (let i = 0; i < ny; i++) put(-w / 2, -h / 2 + (i * h) / ny)
}

export class Foyer {
  readonly root = new THREE.Group()
  /** From where it is seen, and where the group waits. */
  readonly stand: Scenery['lobby'] = {
    camera: [-0.42, 2.6, 0],
    look: [-0.42, 1.8, WALL],
    seats: [[0.15, 3.1], [-0.53, 3.3], [0.84, 3.35], [-1.2, 3.1], [1.5, 3.15], [-1.88, 3.4]],
  }
  private posters = new Map<string, Poster>()
  private sign: [THREE.MeshLambertMaterial, THREE.MeshLambertMaterial] = [bulb(), bulb()]
  private seller = new Killer()
  private time = 0

  constructor() {
    const still = new THREE.Group()
    this.room(still)
    this.booth(still)
    this.marquee(still)
    bake(still)
    this.root.add(still)
    Object.keys(venues).forEach((id, i, all) => this.hang(id, ((all.length - 1) / 2 - i) * STEP))
    // As many lights as a house has, or everything that is in both would have to be prepared again.
    for (const [x, z, power] of [[1.6, 2.6, 17], [-2, 3, 15]]) {
      const light = new THREE.PointLight(0xffdcb0, power, 15, 1.5)
      light.position.set(x, 3.5, z)
      this.root.add(light)
    }
    this.root.add(new THREE.HemisphereLight(0xb9a6e6, 0x6b4a63, 1.5))
  }

  private room(g: THREE.Group) {
    g.add(part(tiledBox(14, 0.1, 12, 2), surface('piso'), [0, -0.05, 1]))
    g.add(part(tiledBox(5.4, 0.03, 9, 1.6), surface('carpete', { tint: 0xd98a94 }), [0, 0.015, 1.6]))
    g.add(part(tiledBox(14, TOP, 0.2, 2.2), surface('papel-hall'), [0, TOP / 2, WALL + 0.1]))
    for (const s of [-1, 1]) g.add(part(tiledBox(0.2, TOP, 12, 2.2), surface('papel-hall'), [s * 6, TOP / 2, 0]))
    g.add(part(box(14, 0.1, 12), paint(0x2a1c33), [0, TOP + 0.05, 1]))
    g.add(part(box(14, 0.95, 0.1), paint(color.wood), [0, 0.475, WALL - 0.05]), part(box(14, 0.07, 0.17), paint(color.woodLight), [0, 0.98, WALL - 0.07]))
    for (let x = -5.6; x <= 5.6; x += 0.8) g.add(part(box(0.62, 0.62, 0.04), paint(color.woodDark), [x, 0.48, WALL - 0.12]))
    // The rope that keeps the queue in order. There is no queue.
    const posts = [2.75, 1.9, 1.05]
    for (const x of posts) {
      g.add(part(tube(0.025, 0.03, 0.86, 7), paint(color.mustard, 0.12), [x, 0.43, 4.35]), part(tube(0.13, 0.16, 0.05, 9), paint(color.mustard, 0.12), [x, 0.03, 4.35]), part(ball(0.055), paint(color.mustard, 0.12), [x, 0.9, 4.35]))
    }
    for (const i of [0, 1]) {
      const sag = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(posts[i] + (posts[i + 1] - posts[i]) * t, 0.8 - Math.sin(t * Math.PI) * 0.2, 4.35)))
      g.add(part(new THREE.TubeGeometry(sag, 8, 0.03, 5), paint(color.wine, 0.1)))
    }
    for (const x of [4.35, -5.3]) {
      g.add(part(tube(0.26, 0.18, 0.42, 8), paint(color.mustard, 0.05), [x, 0.21, 4.6]))
      for (let i = 0; i < 7; i++) g.add(part(new THREE.ConeGeometry(0.075, 1.15, 4), paint(i % 2 ? color.bottle : 0x3d7a5e), [x + Math.sin(i * 0.9) * 0.2, 0.92, 4.6 + Math.cos(i * 0.9) * 0.2], [Math.cos(i * 0.9) * 0.5, 0, -Math.sin(i * 0.9) * 0.5]))
    }
  }

  /** The ticket office. Whoever buys here does not ask for the way back. */
  private booth(g: THREE.Group) {
    const b = new THREE.Group()
    b.position.set(-3.75, 0, 4.1)
    b.rotation.y = Math.PI - 0.52
    const [w, d] = [1.7, 1.2]
    b.add(part(box(w, 1.05, 0.1), paint(color.wine), [0, 0.525, d / 2]), part(box(w + 0.16, 0.08, 0.36), paint(color.woodLight), [0, 1.09, d / 2 + 0.04]))
    for (const s of [-1, 1]) {
      b.add(part(box(0.1, 3, 0.1), paint(color.mustard, 0.1), [(s * w) / 2, 1.5, d / 2]), part(box(0.1, 1.05, d), paint(color.wine), [(s * w) / 2, 0.525, 0]))
      b.add(part(box(0.09, 0.78, 0.03), paint(color.mustard, 0.08), [s * 0.5, 0.52, d / 2 + 0.06]))
    }
    b.add(part(box(w + 0.3, 0.62, 0.16), paint(color.woodDark), [0, 3.02, d / 2 + 0.02]), part(tube(0.5, 1.15, 0.4, 4), paint(color.wine), [0, 3.5, 0.2], [0, Math.PI / 4, 0]))
    const sign = lettering('BILHETERIA\nsó ida', 1.7, 0.5, { back: '#2a1a2e', front: '#eab13c' })
    sign.position.set(0, 3.02, d / 2 + 0.11)
    const price = lettering('INTEIRA: a alma\nMEIA: meia alma', 0.62, 0.3, { back: '#f1e6cf', front: '#8e2740' })
    price.position.set(-0.46, 1.3, d / 2 + 0.12)
    price.rotation.x = -0.2
    b.add(sign, price)
    for (let i = 0; i < 3; i++) b.add(part(box(0.2, 0.012, 0.09), paint(i % 2 ? color.mustard : color.bone, 0.15), [0.42 + i * 0.05, 1.14 + i * 0.013, d / 2 + 0.06], [0, i * 0.5, 0]))
    g.add(b)
    const { root } = this.seller
    this.seller.dress()
    this.seller.visible = true
    this.seller.lamp.intensity = 7
    // He looks to -z, and the counter is on +z.
    const him = new THREE.Group()
    him.position.copy(b.position)
    him.rotation.y = b.rotation.y + Math.PI
    root.position.set(0, 0, 0.1)
    him.add(root)
    this.root.add(him)
  }

  private marquee(g: THREE.Group) {
    const m = new THREE.Group()
    m.position.set(0, 4.34, WALL - 0.16)
    m.rotation.y = Math.PI
    m.add(part(box(3.3, 0.66, 0.2), paint(color.wine), [0, 0, 0]), part(box(3.44, 0.8, 0.12), paint(color.mustard, 0.1), [0, 0, -0.06]))
    const sign = lettering('EM CARTAZ', 2.9, 0.46, { back: '#8e2740', front: '#f1e6cf' })
    sign.position.z = 0.11
    m.add(sign)
    ring(m, 3.12, 0.55, 0.12, 0.2, this.sign)
    g.add(m)
  }

  private hang(id: string, x: number) {
    const g = new THREE.Group()
    g.position.set(x, 3, WALL - 0.07)
    g.rotation.y = Math.PI
    const [paper, bulbs] = [print(id), [bulb(), bulb()] as Poster['bulbs']]
    g.add(part(box(WIDE + 0.16, TALL + 0.16, 0.06), paint(color.mustard, 0.08)), part(new THREE.PlaneGeometry(WIDE, TALL), paper, [0, 0, 0.035]))
    ring(g, WIDE + 0.09, TALL + 0.09, 0.05, 0.19, bulbs)
    bake(g)
    g.userData.venue = id
    this.posters.set(id, { g, paper, bulbs, glow: 0 })
    this.root.add(g)
  }

  /** The poster under the finger or the mouse. */
  hit(ray: THREE.Raycaster): string | undefined {
    return ray.intersectObjects([...this.posters.values()].map((p) => p.g), true)[0]?.object.parent?.userData.venue
  }

  update(dt: number, pick: string) {
    this.time += dt
    const beat = Math.floor(this.time * 3) % 2
    this.sign.forEach((m, i) => (m.emissiveIntensity = i === beat ? 1.3 : 0.35))
    for (const [id, p] of this.posters) {
      p.glow += ((id === pick ? 1 : 0) - p.glow) * Math.min(1, dt * 7)
      // With nothing picked, all of them ask for attention. After that, only one does.
      p.paper.emissiveIntensity = pick ? 0.02 + p.glow * 0.3 : 0.14
      p.paper.color.setScalar(pick ? 0.42 + p.glow * 0.58 : 0.9)
      p.bulbs.forEach((m, i) => (m.emissiveIntensity = id === pick ? (i === beat ? 1.5 : 0.4) : pick ? 0.05 : 0.45))
      p.g.scale.setScalar(1 + p.glow * 0.09)
      p.g.position.z = WALL - 0.07 - p.glow * 0.14
    }
    this.seller.update(dt, 0, false)
  }
}
