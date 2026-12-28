import * as THREE from 'three'

export const color = {
  night: 0x1d1426,
  wood: 0x5b3328,
  woodDark: 0x3a2024,
  woodLight: 0x7d4a35,
  mustard: 0xeab13c,
  bone: 0xf1e6cf,
  wine: 0x8e2740,
  bottle: 0x2c5a49,
  iron: 0x4a4656,
}

const cache = new Map<string, THREE.MeshLambertMaterial>()
/** How much each plain colour glows. A copy, that somebody may change, is not here. */
export const glows = new WeakMap<THREE.Material, number>()

/** Material facetado; o mesmo pedido devolve o mesmo material. */
export function paint(c: THREE.ColorRepresentation, glow = 0): THREE.MeshLambertMaterial {
  const key = `${new THREE.Color(c).getHexString()}:${glow}`
  let m = cache.get(key)
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color: c, flatShading: true })
    if (glow) {
      m.emissive.set(c)
      m.emissiveIntensity = glow
    }
    glows.set(m, glow)
    cache.set(key, m)
  }
  return m
}

/** Every plain colour in one material: the vertices bring the colour, and in the alpha, how much it glows. See bake.ts. */
class Coat extends THREE.MeshLambertMaterial {
  constructor() {
    super({ vertexColors: true, flatShading: true, emissive: 0xffffff })
  }

  // In the class, and not in the only one there is, because a clone has to come with it.
  onBeforeCompile = (shader: { fragmentShader: string }) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb * vColor.a;')
  }
}
export const coat = new Coat()

type Spot = [number, number, number]

export function part(geo: THREE.BufferGeometry, mat: THREE.Material, [x, y, z]: Spot = [0, 0, 0], [rx, ry, rz]: Spot = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  return mesh
}

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
export const ball = (r: number, detail = 1) => new THREE.IcosahedronGeometry(r, detail)
export const tube = (top: number, bottom: number, h: number, sides = 6) => new THREE.CylinderGeometry(top, bottom, h, sides)

function eyes(r: number, gap: number, y: number, z: number) {
  const g = new THREE.Group()
  const pupils: THREE.Mesh[] = []
  for (const side of [-1, 1]) {
    const size = side < 0 ? r : r * 0.86 // um olho maior que o outro
    g.add(part(ball(size, 2), paint(color.bone, 0.35), [side * gap, y, z]))
    const pupil = part(ball(size * 0.45, 1), paint(0x120b18), [side * gap, y, z - size * 0.8])
    g.add(pupil)
    pupils.push(pupil)
  }
  return { group: g, pupils, r }
}

/** Boneco de retalhos: tudo balança atrasado em relação ao corpo. */
export class Doll {
  root = new THREE.Group()
  private body = new THREE.Group()
  private head = new THREE.Group()
  private arms: THREE.Group[] = []
  private legs: THREE.Group[] = []
  private look: ReturnType<typeof eyes>
  private swing = { x: 0, vx: 0, z: 0, vz: 0 }
  private last = new THREE.Vector3()
  private phase = Math.random() * 9
  private tip = 0
  private pointing = 0

  constructor(tint: string) {
    const cloth = paint(tint)
    const patch = paint(new THREE.Color(tint).offsetHSL(0.45, -0.1, -0.08))
    const skin = paint(0xb79a72)
    this.body.add(part(tube(0.17, 0.27, 0.62, 7), cloth, [0, 0.72, 0]))
    this.body.add(part(box(0.15, 0.16, 0.04), patch, [0.08, 0.68, -0.235], [0.1, 0, 0.2]))
    for (const side of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(side * 0.2, 0.98, 0)
      arm.add(part(tube(0.05, 0.065, 0.5, 5), cloth, [0, -0.25, 0]))
      arm.add(part(ball(0.09), skin, [0, -0.54, 0]))
      this.body.add(arm)
      this.arms.push(arm)
      const leg = new THREE.Group()
      leg.position.set(side * 0.11, 0.44, 0)
      leg.add(part(tube(0.07, 0.06, 0.38, 5), skin, [0, -0.2, 0]))
      leg.add(part(box(0.13, 0.09, 0.24), patch, [0, -0.4, -0.05]))
      this.root.add(leg)
      this.legs.push(leg)
    }
    this.head.position.set(0, 1.06, 0)
    this.head.add(part(ball(0.26, 1), skin, [0, 0.22, 0]))
    this.head.add(part(box(0.2, 0.025, 0.02), paint(0x2a1a2e), [0, 0.1, -0.235]))
    for (const x of [-0.07, 0, 0.07]) this.head.add(part(box(0.018, 0.07, 0.02), paint(0x2a1a2e), [x, 0.1, -0.24]))
    // Touca de dormir com pompom
    this.head.add(part(new THREE.ConeGeometry(0.22, 0.4, 7), cloth, [0.03, 0.56, 0.05], [0.25, 0, -0.35]))
    this.head.add(part(ball(0.07), paint(color.bone), [0.17, 0.74, 0.1]))
    this.look = eyes(0.095, 0.1, 0.26, -0.21)
    this.head.add(this.look.group)
    this.body.add(this.head)
    this.root.rotation.order = 'YXZ' // cai para onde está olhando
    this.root.add(this.body)
  }

  point() {
    this.pointing = 1.8
  }

  update(dt: number, moving: number, fallen: boolean) {
    const speed = Math.min(moving, 4.5)
    this.phase += dt * (2 + speed * 2.6)
    const stride = Math.min(speed / 2.4, 1.4)
    // Empurrão contrário ao movimento, para os braços e a cabeça chegarem atrasados.
    const v = this.root.position.clone().sub(this.last).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.root.rotation.y)
    this.last.copy(this.root.position)
    const push = (axis: 'x' | 'z', velocity: 'vx' | 'vz', force: number) => {
      this.swing[velocity] += (-this.swing[axis] * 70 - this.swing[velocity] * 6 + force) * dt
      this.swing[axis] = Math.max(-1.6, Math.min(1.6, this.swing[axis] + this.swing[velocity] * dt))
    }
    push('z', 'vz', (v.z / Math.max(dt, 0.001)) * 14)
    push('x', 'vx', (v.x / Math.max(dt, 0.001)) * 14 + Math.sin(this.phase) * 6 * stride)

    this.tip += ((fallen ? 1 : 0) - this.tip) * Math.min(1, dt * 14)
    this.body.rotation.set(-this.swing.z * 0.18, 0, Math.sin(this.phase) * 0.16 * stride)
    this.body.position.y = Math.abs(Math.sin(this.phase)) * 0.07 * stride + Math.sin(this.phase * 0.7) * 0.008
    this.head.rotation.set(this.swing.z * 0.3, 0, -Math.sin(this.phase + 0.7) * 0.2 * stride - this.swing.x * 0.2)
    this.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(this.phase + i * Math.PI) * 0.8 * stride))
    this.pointing = Math.max(0, this.pointing - dt)
    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1
      const flail = Math.sin(this.phase * 1.3 + i * 2.2) * 0.5 * stride
      arm.rotation.set(-this.swing.z * 0.9 + flail + this.tip * 2.6, 0, side * (0.22 + stride * 0.35 + this.tip) + this.swing.x * 0.4)
      if (i && this.pointing > 0) arm.rotation.set(1.5, 0, 0.1)
    })
    this.look.pupils.forEach((p, i) => {
      p.position.x = (i ? 1 : -1) * 0.1 + Math.max(-0.035, Math.min(0.035, this.swing.x * 0.06))
      p.position.y = 0.26 + Math.max(-0.035, Math.min(0.035, -this.swing.z * 0.05 + Math.sin(this.phase * 0.4) * 0.012))
    })
    this.root.rotation.x = -this.tip * 1.5
    this.root.position.y = this.tip * 0.16
  }
}

/** Só os olhos aparecem de quem está escondido. */
export function peekingEyes() {
  const e = eyes(0.085, 0.1, 0, 0)
  return e.group
}

export function nameTag(text: string, tint: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const c = canvas.getContext('2d')!
  c.font = '600 52px "Bricolage Grotesque Variable", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 12
  c.lineJoin = 'round'
  c.strokeStyle = '#1d1426'
  c.strokeText(text, 256, 50, 490)
  c.fillStyle = tint
  c.fillText(text, 256, 50, 490)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }))
  sprite.scale.set(1.5, 0.28, 1)
  return sprite
}
