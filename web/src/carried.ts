import * as THREE from 'three'
import { bake } from './bake'
import { ball, box, color, paint, part, tube } from './models'
import { peelModel } from './pranks'
import { camera } from './stage'

// O que se leva nas mãos: a casca de banana, os ingredientes da sopa e a bandeja de taças do brinde.

const gold = () => paint(color.mustard, 0.25)
const bone = () => paint(color.bone, 0.25)
const dark = () => paint(0x20141f, 0.1)
const cone = (r: number, h: number, sides = 6) => new THREE.ConeGeometry(r, h, sides)

/** Os ingredientes, com uns 40 cm e a base no zero, pelo id do servidor. */
const drawings: Record<string, (g: THREE.Group) => void> = {
  dentadura(g) {
    const gum = () => paint(0xd9576b, 0.25)
    for (const [y, tilt] of [[0.05, 0], [0.19, -0.5]]) {
      const jaw = new THREE.Group()
      jaw.position.set(0, y, y ? 0.03 : 0)
      jaw.rotation.x = tilt
      jaw.add(part(new THREE.TorusGeometry(0.14, 0.045, 5, 9, Math.PI), gum(), [0, 0, 0], [Math.PI / 2, 0, 0]))
      for (let i = 0; i < 7; i++) {
        const a = 0.3 + (i / 6) * (Math.PI - 0.6)
        jaw.add(part(box(0.052, 0.07, 0.04), bone(), [Math.cos(a) * 0.15, tilt ? -0.035 : 0.045, Math.sin(a) * 0.15], [0, Math.PI / 2 - a, 0]))
      }
      g.add(jaw)
    }
  },
  abacaxi(g) {
    const body = part(ball(0.15), paint(0xd98a1f, 0.25), [0, 0.17, 0])
    body.scale.y = 1.2
    g.add(body)
    for (let i = 0; i < 14; i++) {
      const [a, y] = [i * 2.4, 0.06 + (i / 13) * 0.24]
      const r = 0.15 * Math.sqrt(Math.max(0.15, 1 - ((y - 0.17) / 0.18) ** 2))
      g.add(part(cone(0.02, 0.04, 4), paint(0x8a5a1c), [Math.cos(a) * r, y, Math.sin(a) * r], [0, -a, -Math.PI / 2]))
    }
    for (let i = 0; i < 7; i++) g.add(part(cone(0.035, 0.2, 4), paint(0x4f8f3a, 0.2), [Math.cos(i * 0.9) * 0.05, 0.4 + (i % 2) * 0.03, Math.sin(i * 0.9) * 0.05], [Math.sin(i * 0.9) * 0.5, 0, -Math.cos(i * 0.9) * 0.5]))
  },
  pato(g) {
    const yellow = () => paint(0xf2c230, 0.25)
    const body = part(ball(0.16), yellow(), [0, 0.13, 0])
    body.scale.set(0.9, 0.8, 1.2)
    g.add(body, part(ball(0.1), yellow(), [0, 0.31, 0.1]), part(cone(0.07, 0.12, 4), yellow(), [0, 0.2, -0.19], [-0.9, 0, 0]))
    g.add(part(box(0.1, 0.025, 0.1), paint(0xe0702c, 0.25), [0, 0.29, 0.22]))
    for (const s of [-1, 1]) g.add(part(ball(0.022), dark(), [s * 0.055, 0.35, 0.17]), part(box(0.03, 0.09, 0.16), paint(0xdca51f, 0.2), [s * 0.15, 0.15, -0.02], [0.2, 0, s * 0.2]))
  },
  meia(g) {
    const red = () => paint(0xb23350, 0.25)
    g.add(part(tube(0.075, 0.07, 0.24, 7), red(), [0, 0.24, -0.06]), part(ball(0.08), red(), [0, 0.09, -0.04]), part(tube(0.07, 0.06, 0.2, 7), red(), [0, 0.075, 0.07], [Math.PI / 2, 0, 0]), part(ball(0.065), bone(), [0, 0.07, 0.17]))
    for (const y of [0.2, 0.29]) g.add(part(tube(0.078, 0.076, 0.03, 7), bone(), [0, y, -0.06]))
    g.add(part(tube(0.085, 0.085, 0.04, 7), bone(), [0, 0.36, -0.06]))
    // O dedo saiu pelo buraco.
    g.add(part(ball(0.034), paint(0xe0a88a, 0.25), [0.02, 0.09, 0.235]), part(box(0.05, 0.05, 0.02), paint(0x2c5a49, 0.2), [0.05, 0.13, 0.02], [0.5, 0.4, 0.3]))
  },
  bigode(g) {
    const hair = () => paint(0xe9e0cc, 0.3)
    for (const s of [-1, 1]) {
      let [x, y] = [s * 0.03, 0.13]
      for (const [r, dx, dy] of [[0.055, 0.05, -0.02], [0.05, 0.05, -0.02], [0.04, 0.045, 0.01], [0.03, 0.035, 0.035], [0.02, 0.01, 0.04], [0.012, -0.015, 0.03]]) {
        g.add(part(ball(r), hair(), [x, y, 0]))
        x += s * dx
        y += dy
      }
    }
    g.add(part(box(0.2, 0.05, 0.1), paint(color.wood), [0, 0.025, 0]), part(tube(0.012, 0.012, 0.09, 5), paint(color.wood), [0, 0.07, -0.02])) // um bigode desses merece pedestal
  },
  coroa(g) {
    g.add(part(new THREE.CylinderGeometry(0.17, 0.15, 0.12, 10, 1, true), both(color.mustard), [0, 0.08, 0]), part(tube(0.165, 0.165, 0.035, 10), gold(), [0, 0.02, 0]), part(ball(0.13), paint(0x7a2038, 0.15), [0, 0.11, 0]))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const [x, z] = [Math.cos(a) * 0.165, Math.sin(a) * 0.165]
      g.add(part(cone(0.055, 0.14, 4), gold(), [x, 0.2, z]), part(ball(0.026, 0), paint([0x58b7a4, 0xb23350][i % 2], 0.5), [x, 0.285, z]))
    }
  },
  caveira(g) {
    const head = part(ball(0.15), bone(), [0, 0.22, 0])
    head.scale.set(1, 0.95, 1.1)
    g.add(head, part(box(0.16, 0.09, 0.14), bone(), [0, 0.07, 0.05]))
    for (const s of [-1, 1]) g.add(part(ball(0.045), dark(), [s * 0.06, 0.21, 0.13]))
    g.add(part(cone(0.02, 0.04, 3), dark(), [0, 0.15, 0.16]))
    for (const x of [-0.05, -0.017, 0.017, 0.05]) g.add(part(box(0.006, 0.05, 0.01), dark(), [x, 0.07, 0.123]))
    // Levou o regime longe demais: ainda está com a fita métrica.
    g.add(part(tube(0.163, 0.163, 0.03, 10), paint(0x58b7a4, 0.25), [0, 0.29, 0], [0.15, 0, 0.1]))
  },
  'guarda-chuva'(g) {
    const top = new THREE.Group()
    top.add(part(new THREE.ConeGeometry(0.27, 0.15, 8, 1, true), both(0x2c7a68), [0, 0.36, 0]), part(tube(0.012, 0.012, 0.46, 5), paint(color.wood), [0, 0.22, 0]), part(new THREE.TorusGeometry(0.04, 0.013, 5, 7, Math.PI), paint(color.wood), [0.04, 0, 0], [0, 0, Math.PI]), part(cone(0.012, 0.06, 5), gold(), [0, 0.46, 0]))
    for (let i = 0; i < 8; i += 2) top.add(part(box(0.09, 0.008, 0.05), bone(), [Math.cos(i * 0.785 + 0.39) * 0.17, 0.352, Math.sin(i * 0.785 + 0.39) * 0.17], [0, -i * 0.785 - 0.39, -0.5]))
    top.position.y = 0.04
    top.rotation.z = 0.25
    g.add(top)
  },
}

const sides = new Map<number, THREE.MeshLambertMaterial>()
/** Folha fina, pintada dos dois lados. */
function both(c: number) {
  let m = sides.get(c)
  if (!m) {
    m = paint(c, 0.25).clone()
    m.side = THREE.DoubleSide
    sides.set(c, m)
  }
  return m
}

/** Um ingrediente. O que não tiver desenho vira uma caixinha, para nunca sumir da casa. */
export function itemModel(id: string) {
  const g = new THREE.Group()
  if (drawings[id]) drawings[id](g)
  else g.add(part(box(0.25, 0.25, 0.25), gold(), [0, 0.125, 0]))
  bake(g)
  return g
}

/** A bandeja do brinde, com cinco taças. `tilt` a entorta conforme ela balança, de 0 a 1. */
export class Tray {
  root = new THREE.Group()
  private glasses: THREE.Group[] = []
  private shown = 0
  private clock = 0

  constructor() {
    const plate = new THREE.Group()
    const silver = () => paint(0xb9b3c9, 0.2)
    plate.add(part(tube(0.27, 0.24, 0.025, 14), silver(), [0, 0.0125, 0]), part(new THREE.TorusGeometry(0.262, 0.014, 4, 16), silver(), [0, 0.03, 0], [Math.PI / 2, 0, 0]))
    for (const s of [-1, 1]) plate.add(part(new THREE.TorusGeometry(0.05, 0.012, 4, 8), gold(), [s * 0.3, 0.02, 0], [Math.PI / 2, 0, 0]))
    this.root.add(plate)
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group()
      const a = i * 1.257
      g.position.set(i ? Math.cos(a) * 0.15 : 0, 0.025, i ? Math.sin(a) * 0.15 : 0)
      g.userData.home = g.position.clone()
      g.userData.moves = true
      g.add(part(tube(0.035, 0.04, 0.01, 8), bone(), [0, 0.005, 0]), part(tube(0.008, 0.008, 0.08, 5), bone(), [0, 0.05, 0]), part(tube(0.045, 0.02, 0.09, 8), paint(0x8e2740, 0.35), [0, 0.13, 0]), part(tube(0.047, 0.046, 0.02, 8), bone(), [0, 0.182, 0]))
      this.root.add(g)
      this.glasses.push(g)
    }
    bake(this.root)
  }

  tilt(dt: number, sway: number) {
    this.clock += dt * (4 + sway * 7)
    this.shown += (sway - this.shown) * Math.min(1, dt * 10)
    const s = this.shown
    this.root.rotation.z = Math.sin(this.clock) * 0.42 * s
    this.root.rotation.x = Math.sin(this.clock * 0.77 + 1) * 0.3 * s
    this.glasses.forEach((g, i) => {
      const home = g.userData.home as THREE.Vector3
      g.position.set(home.x - Math.sin(this.clock) * 0.07 * s, home.y, home.z + Math.sin(this.clock * 0.77 + 1) * 0.05 * s)
      g.rotation.z = Math.sin(this.clock * 1.3 + i * 1.7) * 0.3 * s
    })
  }
}

/** O que uma pessoa tem nas mãos agora. */
export interface Load {
  peel: boolean
  item?: string
  tray?: boolean
  sway?: number
}

export const emptyHands: Load = { peel: false }

/** As mãos de alguém: guarda os modelos e mostra só o que a pessoa leva. */
export class Hands {
  root = new THREE.Group()
  private peel = peelModel()
  private tray?: Tray
  private item?: THREE.Group
  private itemId = ''

  constructor() {
    this.root.add(this.peel)
    this.show(0, emptyHands)
  }

  show(dt: number, load: Load) {
    this.peel.visible = load.peel
    if ((load.item ?? '') !== this.itemId) {
      this.itemId = load.item ?? ''
      this.item?.removeFromParent()
      this.item = this.itemId ? itemModel(this.itemId) : undefined
      if (this.item) this.root.add(this.item)
    }
    if (load.tray && !this.tray) this.root.add((this.tray = new Tray()).root)
    if (!this.tray) return
    this.tray.root.visible = !!load.tray
    if (load.tray) this.tray.tilt(dt, load.sway ?? 0)
  }
}

/** As mãos de quem está olhando, na frente da câmera. */
export class OwnHands {
  private hands = new Hands()

  constructor() {
    camera.add(this.hands.root)
  }

  draw(dt: number, load: Load) {
    const { root } = this.hands
    this.hands.show(dt, load)
    const breath = Math.sin(performance.now() / 420) * 0.004
    if (load.tray) {
      root.position.set(0, -0.36 + breath, -0.55)
      root.rotation.set(0.12, 0, 0)
      root.scale.setScalar(0.8)
    } else if (load.item) {
      root.position.set(0.27, -0.33 + breath, -0.5)
      root.rotation.set(0.1, Math.PI + 0.5, 0)
      root.scale.setScalar(0.6)
    } else {
      root.position.set(0.24, -0.225 + breath, -0.42)
      root.rotation.set(0.5, 0.4, -0.2)
      root.scale.setScalar(0.5)
    }
  }
}
