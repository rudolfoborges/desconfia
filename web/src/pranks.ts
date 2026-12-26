import * as THREE from 'three'
import { ball, color, paint, part, tube } from './models'
import type { Plan } from './plan'
import { camera, scene } from './stage'
import type { PeelState } from './types'

// O que as pessoas usam para aprontar umas com as outras: a fruteira e a casca de banana.

const yellow = () => paint(0xdc9a12, 0.1)

/** Uma aba da casca: sai do cabinho, cai e se espalha no chão. */
function flap(length: number) {
  const steps = [[0, 0.1, 0.02], [0.3, 0.115, 0.036], [0.62, 0.05, 0.042], [0.86, 0.016, 0.032], [1, 0.022, 0.006]]
  const points: number[] = []
  const at = ([t, y, w]: number[], side: number) => [t * length, y - Math.abs(side) * 0.014, w * side]
  for (let i = 1; i < steps.length; i++) {
    const [a, b] = [steps[i - 1], steps[i]]
    // A quina no meio dá o facetado, como no resto da casa.
    for (const side of [-1, 1]) points.push(...at(a, 0), ...at(a, side), ...at(b, side), ...at(a, 0), ...at(b, side), ...at(b, 0))
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geo.computeVertexNormals()
  return geo
}

const both = (c: number, glow: number) => {
  const m = paint(c, glow).clone()
  m.side = THREE.DoubleSide
  return m
}
let skin: THREE.MeshLambertMaterial | undefined

/** Uma casca aberta, com o cabinho para cima. */
export function peelModel() {
  const g = new THREE.Group()
  skin ??= both(0xdc9a12, 0.1)
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(flap(0.2 + (i % 2) * 0.03), skin)
    f.rotation.y = i * 1.57 + (i % 3) * 0.14
    g.add(f)
  }
  g.add(part(tube(0.012, 0.024, 0.06, 5), yellow(), [0, 0.12, 0], [0.2, 0, 0.15]), part(tube(0.013, 0.013, 0.014, 5), paint(0x5a4420), [-0.006, 0.152, 0.007]))
  return g
}

/** Fruteira com um cacho de bananas por cima do resto. */
export function fruitBowl() {
  const g = new THREE.Group()
  g.add(part(tube(0.27, 0.15, 0.1, 10), paint(color.iron), [0, 0.07, 0]), part(tube(0.12, 0.16, 0.03, 8), paint(color.iron), [0, 0.015, 0]))
  for (const [c, r, x, z] of [[0xb23350, 0.075, -0.13, 0.08], [0xd9772e, 0.08, 0.1, 0.12], [0x6f8f3a, 0.07, -0.08, -0.12], [0xb23350, 0.07, 0.15, -0.04]]) g.add(part(ball(r), paint(c), [x, 0.15, z]))
  for (let i = 0; i < 4; i++) {
    const b = part(new THREE.TorusGeometry(0.15, 0.03, 5, 6, 2), yellow(), [0, 0.13, (i - 1.5) * 0.05], [(i - 1.5) * 0.28, (i - 1.5) * 0.18, 0.55])
    b.scale.set(1, 0.85, 1)
    g.add(b)
  }
  return g
}

/** As cascas largadas no chão, e a que está na mão de quem olha. */
export class Peels {
  private floor: THREE.Group[] = []
  private hand = peelModel()

  constructor() {
    this.hand.position.set(0.24, -0.225, -0.42)
    this.hand.rotation.set(0.5, 0.4, -0.2)
    this.hand.scale.setScalar(0.5)
    this.hand.visible = false
    camera.add(this.hand)
  }

  draw(list: PeelState[], holding: boolean, plan: Plan, sees: (f: number) => boolean) {
    this.hand.visible = holding
    this.hand.position.y = -0.225 + Math.sin(performance.now() / 420) * 0.004
    while (this.floor.length < list.length) {
      const g = peelModel()
      g.scale.setScalar(1.15)
      scene.add(g)
      this.floor.push(g)
    }
    this.floor.forEach((g, i) => {
      const c = list[i]
      g.visible = !!c && sees(c.f)
      if (!g.visible) return
      g.position.set(c.x, plan.height(c) + 0.008, c.z)
      g.rotation.y = c.x * 7 + c.z * 3 // cada uma cai de um jeito, sempre o mesmo
    })
  }
}
