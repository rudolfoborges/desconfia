import * as THREE from 'three'
import { image } from './assets'
import { bake } from './bake'
import { Killer } from './killer'
import { ball, box, color, paint, part, tube } from './models'
import { lettering } from './props'
import type { Scenery } from './scenarios'
import { camera } from './stage'
import { surface, tiledBox } from './surfaces'
import { venues } from './venues'

// The lobby: the police station, where the whole group is a suspect. The places are the photos of the case,
// and the photographer of the police is very badly disguised.
// The camera looks to +z, so the left of the screen is on +x.

const WALL = 5.2 // where the back wall is
const TOP = 5.5
const [WIDE, TALL] = [0.96, 1.18] // of a photo
const STEP = 1.09 // from one photo to the next
const HANG = 3.62 // how high the pins are
const SPACE = 0.66 // from one suspect to the next
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

interface Photo {
  /** Hangs from the pin, that is at its origin. */
  g: THREE.Group
  paper: THREE.MeshLambertMaterial
  x: number
  tilt: number
  /** How much it stands out, from 0 to 1. */
  glow: number
}

function canvas(w: number, h: number, draw: (p: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

const sheet = (map: THREE.Texture, glow: number) => new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow })

/** A photo of the place, with the name written under it. */
const develop = (id: string) => sheet(canvas(320, 393, (p) => {
  p.fillStyle = '#f4ecda'
  p.fillRect(0, 0, 320, 393)
  p.drawImage(image(`capa-${id}`), 15, 15, 290, 290)
  p.textAlign = 'center'
  p.fillStyle = '#2a1a2e'
  p.font = '400 74px Rakkas, serif'
  p.fillText(venues[id].name, 160, 368, 290)
}), 0.1)

const cork = () => new THREE.MeshLambertMaterial({ map: canvas(256, 128, (p) => {
  p.fillStyle = '#a9743c'
  p.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 900; i++) {
    p.fillStyle = ['#8d5c2c', '#c08a4c', '#7a4d26'][i % 3]
    p.fillRect((i * 97.3) % 256, (i * 41.7 + (i % 7) * 13) % 128, 1 + (i % 3), 1 + (i % 2))
  }
}) })

/** Wanted: the one who is standing right in front of it. */
const wanted = () => sheet(canvas(256, 340, (p) => {
  const shape = (tint: string, ...at: number[]) => {
    p.fillStyle = tint
    p.beginPath()
    for (let i = 0; i < at.length; i += 2) p.lineTo(at[i], at[i + 1])
    p.fill()
  }
  shape('#e6d3a6', 0, 0, 256, 0, 256, 340, 0, 340)
  shape('#c9b183', 28, 74, 228, 74, 228, 264, 28, 264)
  shape('#2c4a35', 60, 264, 92, 214, 164, 214, 196, 264)
  shape('#f1e6cf', 92, 134, 164, 134, 160, 184, 132, 246, 124, 246, 96, 184)
  shape('#1b1220', 100, 158, 120, 154, 120, 178, 104, 180)
  shape('#1b1220', 156, 158, 136, 154, 136, 178, 152, 180)
  shape('#3f5a37', 42, 146, 214, 146, 178, 128, 164, 88, 126, 80, 94, 92, 80, 128)
  p.textAlign = 'center'
  p.fillStyle = '#8e2740'
  p.font = '400 56px Rakkas, serif'
  p.fillText('PROCURADO', 128, 56, 226)
  p.fillStyle = '#2a1a2e'
  p.font = '400 34px Rakkas, serif'
  p.fillText('ninguém sabe', 128, 298, 220)
  p.fillText('quem é', 128, 328, 220)
}), 0.12)

/** Somebody standing in the light, on the wall. */
const outline = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x1a0d1c, alphaMap: canvas(64, 160, (p) => {
  p.fillStyle = '#000'
  p.fillRect(0, 0, 64, 160)
  p.filter = 'blur(2px)'
  p.fillStyle = '#fff'
  p.beginPath()
  p.ellipse(32, 32, 19, 24, 0, 0, 7)
  p.ellipse(32, 92, 23, 38, 0, 0, 7)
  p.rect(16, 100, 12, 60)
  p.rect(36, 100, 12, 60)
  p.fill()
}) })

/** The cap of the police, that is much smaller than the hat under it. The front looks to -z. */
function cap() {
  const g = new THREE.Group()
  const blue = paint(0x2b3f8f, 0.12)
  g.add(part(tube(0.12, 0.115, 0.06, 10), paint(0x18214f, 0.1), [0, 0.03, 0]), part(tube(0.175, 0.125, 0.075, 10), blue, [0, 0.095, 0.01]), part(tube(0.13, 0.175, 0.03, 10), blue, [0, 0.147, 0.01]))
  g.add(part(tube(0.12, 0.12, 0.014, 10), paint(0x120d1c), [0, 0.012, -0.055], [-0.2, 0, 0]), part(tube(0.036, 0.036, 0.02, 5), paint(color.mustard, 0.5), [0, 0.1, -0.145], [Math.PI / 2 - 0.4, 0, 0]))
  return g
}

export class Foyer {
  readonly root = new THREE.Group()
  /** From where it is seen, and where the group stands against the wall. */
  readonly stand: Scenery['lobby'] = {
    camera: [-0.22, 1.96, 0.62],
    look: [-0.22, 1.96, WALL],
    seats: [-0.5, 0.5, -1.5, 1.5, -2.5, 2.5].map((n) => [n * SPACE, 4.32]),
  }
  private photos = new Map<string, Photo>()
  private shades: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = []
  private reading = new THREE.Group()
  private pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private ceiling = new THREE.Group()
  private cop = new Killer()
  private bulb = new THREE.MeshLambertMaterial({ color: 0xfff2d0, emissive: 0xfff2d0, emissiveIntensity: 0.4 })
  private time = 0
  /** Until the next photo of the group, in seconds, and what is left of the flash of the last one, from 1 to 0. */
  private wait = 5
  private flash = 0
  private pick = ''
  private chosen = false

  constructor() {
    const still = new THREE.Group()
    this.room(still)
    this.board(still)
    this.tripod(still)
    bake(still)
    this.root.add(still)
    this.pool = part(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ color: 0xffc765, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: canvas(64, 64, (p) => {
      const light = p.createRadialGradient(32, 32, 4, 32, 32, 32)
      light.addColorStop(0, '#fff')
      light.addColorStop(1, '#000')
      p.fillStyle = light
      p.fillRect(0, 0, 64, 64)
    }) }), [0, HANG - TALL / 2, WALL - 0.075], [0, Math.PI, 0]) as typeof this.pool
    this.root.add(this.pool)
    Object.keys(venues).forEach((id, i, all) => this.hang(id, ((all.length - 1) / 2 - i) * STEP, [0.045, -0.03, 0.02, -0.05][i % 4]))
    this.lamps()
    this.suspects()
    // As many lights as a house has, or everything that is in both would have to be prepared again.
    const main = new THREE.PointLight(0xffdca6, 24, 15, 1.5)
    main.position.set(0, -1.1, -1.5)
    this.ceiling.add(main)
    const side = new THREE.PointLight(0x9d8cff, 6, 12, 1.5)
    side.position.set(-3.4, 2.6, 1.6)
    this.root.add(side, new THREE.HemisphereLight(0xa08fd6, 0x4a3048, 1.15))
  }

  private room(g: THREE.Group) {
    g.add(part(tiledBox(14, 0.1, 9, 2), surface('piso-azulejo', { tint: 0x94809a }), [0, -0.05, 2]))
    g.add(part(box(14, TOP, 0.2), paint(0x1d3831), [0, TOP / 2, WALL + 0.1]))
    for (const s of [-1, 1]) g.add(part(box(0.2, TOP, 9), paint(0x1d3a33), [s * 5.6, TOP / 2, 2]))
    g.add(part(box(14, 0.1, 9), paint(0x1a1222), [0, TOP + 0.05, 2]))
    // Some of the stones do not have the color of the others.
    for (let i = 0; i < 16; i++) g.add(part(box(0.5 + (i % 3) * 0.16, 0.24, 0.02), paint(i % 2 ? 0x23443a : 0x182f2a), [5 - ((i * 2.37) % 10), 2.7 + ((i * 0.83) % 2), WALL - 0.005]))
    g.add(part(box(14, 1.1, 0.06), paint(0x33203f), [0, 0.55, WALL - 0.03]), part(box(14, 0.08, 0.13), paint(0x4c2f4d), [0, 1.13, WALL - 0.05]))
    for (let x = -5.4; x <= 5.4; x += 0.9) g.add(part(box(0.03, 1.05, 0.02), paint(0x241530), [x, 0.53, WALL - 0.065]))
    // How tall everybody is. The taller, the guiltier.
    const [w, h] = [4.7, 2.34]
    g.add(part(box(w + 0.1, h + 0.05, 0.05), paint(0x6d4d43), [0, h / 2, WALL - 0.085]), part(box(w, h, 0.05), paint(0xdcc79f, 0.05), [0, h / 2, WALL - 0.1]))
    for (let i = 0; i < 9; i++) g.add(part(box(i % 2 ? w - 1.24 : w - 0.1, i % 2 ? 0.014 : 0.026, 0.01), paint(0x5a4258), [i % 2 ? 0.52 : 0, 0.5 + i * 0.2, WALL - 0.127]))
    for (const [text, y] of [['inocente', 1.02], ['estranho', 1.42], ['suspeito', 1.82], ['culpado', 2.22]] as const) {
      const label = lettering(text, 0.64, 0.22, { back: '#dcc79f', front: '#6e1a32' })
      label.position.set(-w / 2 + 0.36, y, WALL - 0.13)
      label.rotation.y = Math.PI
      g.add(label)
    }
    const poster = part(new THREE.PlaneGeometry(0.72, 0.96), wanted(), [-3.02, 1.9, WALL - 0.02], [0, Math.PI, 0.05])
    g.add(poster)
  }

  /** The board of the case, with the thread that everybody uses and nobody understands. */
  private board(g: THREE.Group) {
    const n = Object.keys(venues).length
    const [w, h, y] = [n * STEP + 0.2, TALL + 0.36, HANG - TALL / 2]
    const wood = paint(color.woodLight, 0.06)
    const plate = part(new THREE.PlaneGeometry(w, h), cork(), [0, y, WALL - 0.06], [0, Math.PI, 0])
    g.add(plate)
    for (const s of [-1, 1]) {
      g.add(part(box(w + 0.2, 0.1, 0.12), wood, [0, y + (s * h) / 2, WALL - 0.06]), part(box(0.1, h, 0.12), wood, [(s * w) / 2 + s * 0.05, y, WALL - 0.06]))
      for (const t of [-1, 1]) g.add(part(tube(0.032, 0.032, 0.03, 6), paint(color.mustard, 0.15), [(s * w) / 2 + s * 0.05, y + (t * h) / 2, WALL - 0.13], [Math.PI / 2, 0, 0]))
    }
    const pins = Array.from({ length: n }, (_, i) => ((n - 1) / 2 - i) * STEP)
    const red = paint(0xc23a3f, 0.25)
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [pins[i], pins[i + 1]]
      const line = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(a + (b - a) * t, HANG - Math.sin(t * Math.PI) * (0.1 + (i % 2) * 0.05), WALL - 0.17)))
      g.add(part(new THREE.TubeGeometry(line, 8, 0.011, 4), red))
    }
  }

  private hang(id: string, x: number, tilt: number) {
    const g = new THREE.Group()
    g.position.set(x, HANG, WALL - 0.1)
    g.rotation.y = Math.PI
    const paper = develop(id)
    g.add(part(new THREE.PlaneGeometry(WIDE, TALL), paper, [0, 0.05 - TALL / 2, 0]), part(ball(0.036), paint(0xd2383f, 0.4), [0, 0, 0.05]))
    g.userData.venue = id
    this.photos.set(id, { g, paper, x, tilt, glow: 0 })
    this.root.add(g)
  }

  private lamps() {
    // The one that goes along the board, to the photo that everybody has to look at.
    const [iron, brass] = [paint(0x4a3138), paint(color.mustard, 0.1)]
    const r = this.reading
    r.position.set(0, HANG + 0.22, WALL - 0.1)
    r.add(part(box(0.16, 0.12, 0.14), brass, [0, 0, 0]), part(tube(0.018, 0.018, 0.42, 6), brass, [0, 0.18, -0.12], [-0.6, 0, 0]), part(tube(0.018, 0.018, 0.4, 6), brass, [0, 0.33, -0.4], [-1.45, 0, 0]))
    const head = new THREE.Group()
    head.position.set(0, 0.3, -0.62)
    head.rotation.x = -0.75
    head.add(part(tube(0.07, 0.2, 0.22, 8), iron), part(tube(0.05, 0.07, 0.07, 8), iron, [0, 0.14, 0]), part(tube(0.16, 0.16, 0.02, 8), paint(0xffe2a0, 1), [0, -0.105, 0]))
    r.add(head)
    bake(r)
    // And the one that makes anybody confess.
    const c = this.ceiling
    c.position.set(0, TOP, 4.2)
    c.add(part(tube(0.014, 0.014, 0.75, 5), paint(0x120d1c), [0, -0.37, 0]), part(tube(0.07, 0.4, 0.24, 9), paint(0x2f6a50, 0.1), [0, -0.78, 0]), part(tube(0.4, 0.4, 0.03, 9), paint(0x23503d, 0.1), [0, -0.905, 0]), part(tube(0.26, 0.22, 0.05, 9), paint(0xfff0c4, 1), [0, -0.93, 0]))
    this.root.add(r, c)
  }

  private suspects() {
    const dark = outline()
    this.stand.seats.forEach(([x], i) => {
      const s = part(new THREE.PlaneGeometry(0.72, 1.85), dark.clone(), [x + 0.13, 0.95, WALL - 0.135], [0, Math.PI, 0]) as Foyer['shades'][number]
      s.renderOrder = i
      s.material.opacity = 0
      this.shades.push(s)
      this.root.add(s)
    })
  }

  /** The photographer, and the camera that takes the whole group. */
  private tripod(g: THREE.Group) {
    const at = new THREE.Vector3(-2.16, 0, 3.95)
    const turn = Math.atan2(at.x - 0.3, at.z - 4.4) // from the camera to the group
    const c = new THREE.Group()
    c.position.copy(at)
    c.rotation.y = turn
    const [wood, brass, black] = [paint(color.woodLight), paint(color.mustard, 0.15), paint(0x1f1526)]
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      c.add(part(box(0.045, 1.42, 0.045), wood, [Math.sin(a) * 0.2, 0.68, Math.cos(a) * 0.2], [-Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24]))
    }
    c.add(part(box(0.3, 0.05, 0.3), wood, [0, 1.38, 0]), part(box(0.36, 0.34, 0.2), paint(color.wood), [0, 1.57, 0.1]), part(box(0.38, 0.05, 0.22), brass, [0, 1.76, 0.1]))
    for (let i = 0; i < 4; i++) c.add(part(box(0.3 - i * 0.03, 0.28 - i * 0.03, 0.035), black, [0, 1.57, -0.02 - i * 0.045]))
    c.add(part(tube(0.085, 0.085, 0.1, 10), brass, [0, 1.57, -0.23], [Math.PI / 2, 0, 0]), part(tube(0.06, 0.06, 0.02, 10), paint(0x6fa6c4, 0.5), [0, 1.57, -0.285], [Math.PI / 2, 0, 0]))
    // What he makes the flash with.
    c.add(part(tube(0.012, 0.012, 0.34, 5), brass, [0.22, 1.86, 0.05]))
    const dish = part(tube(0.13, 0.06, 0.06, 9), brass, [0.22, 2.03, 0.03], [-Math.PI / 2 + 0.2, 0, 0])
    const bulb = part(ball(0.055), this.bulb, [0.22, 2.03, -0.02])
    c.add(dish)
    g.add(c)
    const loose = new THREE.Group() // its light changes
    loose.position.copy(at)
    loose.rotation.y = turn
    loose.add(bulb)
    this.root.add(loose)

    const { root } = this.cop
    this.cop.dress()
    this.cop.disguise(cap())
    this.cop.visible = true
    root.position.set(at.x + Math.sin(turn) * 0.62, 0, at.z + Math.cos(turn) * 0.62)
    root.rotation.y = turn
    this.root.add(root)
  }

  /** The photo under the finger or the mouse. */
  hit(ray: THREE.Raycaster): string | undefined {
    return ray.intersectObjects([...this.photos.values()].map((p) => p.g), true)[0]?.object.parent?.userData.venue
  }

  /** `there` tells, for each seat, if somebody is standing in it. It says when the photographer takes the photo of a choice. */
  update(dt: number, pick: string, there: boolean[]) {
    let shot = false

    this.time += dt
    if (pick !== this.pick) {
      this.pick = pick
      if (pick) this.wait = 0.9
      this.chosen = !!pick
    }
    this.wait -= dt
    if (this.wait < 0) {
      this.wait = 11
      this.flash = calm ? 0 : 1
      shot = this.chosen
      this.chosen = false
    }
    this.flash = Math.max(0, this.flash - dt * 3.2)
    this.bulb.emissiveIntensity = 0.35 + this.flash * 3

    // With nothing picked, the lamp goes from photo to photo, asking for help.
    const all = [...this.photos.values()]
    const lit = this.photos.get(pick) ?? all[Math.floor(this.time / 1.7) % all.length]
    this.reading.position.x += (lit.x - this.reading.position.x) * Math.min(1, dt * 5)
    this.pool.position.x = this.reading.position.x
    const strength = pick ? 0.75 : 0.4
    this.pool.material.opacity += (strength - this.pool.material.opacity) * Math.min(1, dt * 4)
    for (const [id, p] of this.photos) {
      const near = Math.max(0, 1 - Math.abs(this.reading.position.x - p.x) / (STEP * 0.7))
      p.glow += ((id === pick ? 1 : 0) - p.glow) * Math.min(1, dt * 7)
      p.paper.emissiveIntensity = 0.05 + near * (pick ? 0.4 : 0.22)
      p.paper.color.setScalar(pick ? 0.45 + p.glow * 0.55 : 0.8)
      p.g.scale.setScalar(1 + p.glow * 0.1)
      p.g.rotation.z = p.tilt * (1 - p.glow) + (calm ? 0 : Math.sin(this.time * 1.3 + p.x * 3) * 0.008)
      p.g.position.z = WALL - 0.1 - p.glow * 0.06
    }
    if (!calm) this.ceiling.rotation.z = Math.sin(this.time * 0.9) * 0.05
    this.shades.forEach(({ material: m }, i) => (m.opacity += ((there[i] ? 0.42 : 0) - m.opacity) * Math.min(1, dt * 2)))
    this.cop.update(dt, 0, false, this.wait < 1.1 || this.wait > 10.4)
    // The light of his lantern goes to the camera for the flash, and comes back.
    this.cop.lamp.intensity = 3 + this.flash * 45
    if (this.flash) this.cop.lamp.position.set(0.1, 2, -0.95)

    // On a phone, the menu takes half of the screen: a long line pushes the photographer out of it.
    const { view } = camera
    const covered = view?.enabled ? (-2 * view.offsetX) / view.fullWidth : 0
    const { camera: eye, look, seats } = this.stand
    const line = seats.slice(0, there.length).map(([x]) => x)
    const x = covered > 0.45 && line.length > 4 ? (Math.max(...line) + Math.min(...line)) / 2 : -0.22
    eye[0] = look[0] += (x - look[0]) * Math.min(1, dt * 3)
    return shot
  }
}
