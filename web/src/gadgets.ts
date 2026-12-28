import * as THREE from 'three'
import { piece } from './assets'
import { ball, box, color, paint, part, tube } from './models'
import type { Spot, ThingState } from './types'

// Peças que se mexem: relógio, alavanca, cofre, quadro de luz, arca, porta e armário.
// Como os móveis, nascem com a frente para +z. O que gira leva userData.moves, para ficar fora da junção de malhas.

/** O que a casa está fazendo agora. */
export interface Mood {
  dt: number
  time: number
  /** Where this person is. */
  me: Spot
  /** Enigmas já resolvidos. */
  done: Set<string>
  lever: boolean
  /** Ponteiros do relógio, em minutos desde o meio-dia. */
  hands: number
  /** O porão e o sótão têm luz. */
  lit: boolean
  /** Alguém está girando o gramofone. */
  disc: boolean
  /** Alguém está levando a bandeja. */
  tray: boolean
  /** Quantas pessoas seguram o que se leva em dupla. */
  loads: number
  /** As peças que mudam de cara durante a partida, pelo id. */
  things: Map<string, ThingState>
  /** What is open now, by id, and what this plot took out of the house. */
  doors: string[]
}

export interface Gadget {
  update(m: Mood): void
  /** Leva um susto: treme, espirra, solta faísca ou canta. */
  startle?(): void
}

const gold = () => paint(color.mustard, 0.15)
const iron = () => paint(color.iron)
const dark = () => paint(color.woodDark)
const wood = () => paint(color.wood)
const light = () => paint(color.woodLight)
const hole = () => paint(0x160d1c)

export function moving(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.userData.moves = true
  parent.add(g)
  return g
}

/** Pieces that show up and go away, or change, without the rest: bake.ts joins everything that is not in a group of its own. */
export function alone(parent: THREE.Object3D, ...pieces: THREE.Object3D[]) {
  const g = moving(parent)
  g.add(...pieces)
  return g
}

/** A piece of a model that turns: the origin it brings from the file is its axis. */
export function hinged(parent: THREE.Object3D, file: string, name: string) {
  const p = piece(file, name)
  const g = moving(parent, ...p.position.toArray())
  p.position.set(0, 0, 0)
  g.add(p)
  return g
}

export const ease = (from: number, to: number, rate: number) => from + (to - from) * Math.min(1, rate)

type Maker = (w: number, h: number, d: number, g: THREE.Group) => Gadget

export const gadgets: Record<string, Maker> = {
  relogio(_w, _h, _d, g) {
    g.add(piece('relogio'))
    const face = new THREE.Group()
    face.position.set(-0.011, 2.026, 0.172) // o centro do mostrador do modelo
    face.scale.setScalar(0.7)
    face.add(part(new THREE.CircleGeometry(0.33, 24), paint(color.bone, 0.35)))
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      face.add(part(box(i % 3 ? 0.014 : 0.026, 0.05, 0.01), dark(), [Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0.006], [0, 0, -a]))
    }
    g.add(face)
    const hour = moving(face)
    hour.add(part(box(0.034, 0.18, 0.012), dark(), [0, 0.08, 0.015]))
    const minute = moving(face)
    minute.add(part(box(0.02, 0.27, 0.012), dark(), [0, 0.12, 0.025]))
    const pendulum = moving(g, -0.01, 1.5, 0.02) // dentro do vão
    pendulum.scale.setScalar(0.8)
    pendulum.add(part(box(0.02, 0.62, 0.02), gold(), [0, -0.31, 0.02]), part(tube(0.11, 0.11, 0.03, 8), gold(), [0, -0.66, 0.02], [Math.PI / 2, 0, 0]))
    // O cuco atravessa a madeira, logo acima do mostrador
    const bird = moving(g)
    bird.add(part(ball(0.15), paint(0x58b7a4)), part(new THREE.ConeGeometry(0.06, 0.18, 4), gold(), [0, 0, 0.2], [Math.PI / 2, 0, 0]))
    for (const x of [-0.07, 0.07]) bird.add(part(ball(0.05), paint(color.bone, 0.4), [x, 0.08, 0.11]), part(ball(0.022, 0), dark(), [x, 0.08, 0.158]))
    bird.visible = false
    let [shown, call, swing] = [0, 0, 0]
    return {
      startle: () => (call = 3),
      update({ dt, time, done, hands }) {
        let diff = hands - shown
        if (diff > 360) diff -= 720
        if (diff < -360) diff += 720
        shown = (shown + diff * Math.min(1, dt * 12) + 720) % 720
        hour.rotation.z = -(shown / 720) * Math.PI * 2
        minute.rotation.z = -((shown % 60) / 60) * Math.PI * 2
        swing = ease(swing, done.has('relogio') ? 0.12 : 0, dt * 0.8) // parado até acertarem a hora; mais que isso bate na madeira
        pendulum.rotation.z = Math.sin(time * 2.6) * swing
        call = Math.max(0, call - dt)
        bird.visible = call > 0
        const out = Math.min(1, (3 - call) * 6, call * 6)
        bird.position.set(Math.sin(time * 19) * 0.09 * out, 2.36, -0.1 + out * 0.95)
        bird.rotation.z = Math.sin(time * 24) * 0.4
      },
    }
  },

  alavanca(w, _h, d, g) {
    g.add(part(box(w + 0.2, 0.74, d), iron(), [0, 1.15, 0]), part(box(0.14, 0.6, 0.02), hole(), [0, 1.15, d / 2 + 0.005]))
    for (const x of [-1, 1]) for (const y of [0.86, 1.44]) g.add(part(ball(0.04, 0), gold(), [x * (w / 2 + 0.02), y, d / 2 + 0.01]))
    const arm = moving(g, 0, 1.1, d / 2 - 0.02)
    arm.add(part(ball(0.08), gold()), part(tube(0.028, 0.045, 0.55, 6), gold(), [0, 0.27, 0]), part(ball(0.1), paint(color.wine, 0.3), [0, 0.58, 0]))
    arm.rotation.x = 0.4
    return { update: ({ dt, lever }) => void (arm.rotation.x = ease(arm.rotation.x, lever ? 2.1 : 0.4, dt * 14)) }
  },

  cofre(_w, _h, _d, g) {
    const door = hinged(g, 'cofre', 'porta')
    g.add(piece('cofre', 'corpo'))
    return { update: ({ dt, done }) => void (door.rotation.y = ease(door.rotation.y, done.has('cofre') ? -1.9 : 0, dt * 5)) }
  },

  disjuntor(_w, h, d, g) {
    const [base, z] = [h - 1.3, 0.125 - d / 2] // costas na parede
    const panel = piece('disjuntor')
    panel.position.set(0, base, z)
    g.add(panel)
    // Os canos nascem da moldura, que é mais baixa dos lados.
    for (const [x, y] of [[-0.3, h - 0.13], [0, h - 0.03], [0.3, h - 0.13]]) g.add(part(tube(0.035, 0.035, 3.2 - y, 5), iron(), [x, y + (3.2 - y) / 2, z]))
    const keys = [0xe0533d, 0xeab13c, 0x4fc4ac, 0x8c9dff]
    keys.forEach((c, i) => g.add(part(box(0.16, 0.26, 0.09), paint(c, 0.35), [-0.35 + i * 0.235, base + 0.5, z + 0.01], [i % 2 ? 0.4 : -0.4, 0, 0])))
    // Uma lâmpada por quadro. Com a luz religada, fica verde.
    const lamp = new THREE.MeshLambertMaterial({ color: 0x5a2020, emissive: 0xff3b1f, emissiveIntensity: 0.8 })
    const bulb = moving(g, 0, base + 0.86, z + 0.01)
    bulb.add(new THREE.Mesh(ball(0.075), lamp))
    let zap = 0
    return {
      startle: () => (zap = 0.9),
      update({ dt, time, lit: on }) {
        zap = Math.max(0, zap - dt)
        lamp.emissive.set(zap ? 0xbfe0ff : on ? 0x3dff8a : 0xff3b1f)
        lamp.emissiveIntensity = zap ? 2 + Math.sin(time * 90) * 2 : on ? 1.1 : 0.5 + Math.sin(time * 4) * 0.35
        bulb.scale.setScalar(1 + zap * 0.8)
      },
    }
  },

  arca(_w, _h, _d, g) {
    g.add(piece('arca', 'corpo'))
    const letter = piece('carta') // só aparece quando a tampa abre
    letter.position.set(0.1, 0.24, 0.05)
    letter.rotation.set(-Math.PI / 2, 0, 0.3)
    letter.scale.setScalar(1.7)
    g.add(letter)
    // As rodinhas dos desenhos ficam na frente.
    for (let i = 0; i < 6; i++) g.add(part(tube(0.085, 0.085, 0.06, 8), i % 2 ? iron() : gold(), [-0.5 + i * 0.2, 0.32, 0.45], [Math.PI / 2, 0, 0]))
    const lid = hinged(g, 'arca', 'tampa')
    let sneeze = 0
    return {
      startle: () => (sneeze = 1.4),
      update({ dt, time, done }) {
        sneeze = Math.max(0, sneeze - dt)
        // Puxa o ar devagar e solta de uma vez.
        const puff = sneeze > 0.8 ? (1.4 - sneeze) * 0.5 : sneeze * (0.9 + Math.sin(time * 40) * 0.25)
        lid.rotation.x = ease(lid.rotation.x, done.has('arca') ? -1.7 : -puff, dt * (sneeze ? 25 : 4))
      },
    }
  },

  armario(_w, _h, _d, g) {
    const c = moving(g)
    c.add(piece('armario'))
    let shake = 0
    return {
      startle: () => (shake = 0.7),
      update({ dt, time }) {
        shake = Math.max(0, shake - dt)
        c.rotation.z = Math.sin(time * 45) * 0.05 * shake
        c.position.y = Math.abs(Math.sin(time * 32)) * 0.05 * shake
      },
    }
  },

  fogao(w, h, d, g) {
    g.add(piece('fogao'), part(tube(0.12, 0.12, 3.2 - h, 7), iron(), [w / 2 - 0.25, h + (3.2 - h) / 2, -d / 2 + 0.16]))
    const stew = piece('fogao', 'caldeirao')
    const rest = stew.position.y
    let boil = 0
    const pot = moving(g, ...stew.position.toArray())
    stew.position.set(0, 0, 0)
    pot.add(stew)
    return {
      startle: () => (boil = 2.2),
      // De tempos em tempos, algo lá dentro tenta sair. Quem prova a sopa irrita o que for.
      update({ dt, time }) {
        boil = Math.max(0, boil - dt)
        const push = Math.max(0, Math.sin(time * 0.7) - 0.8) * 5 + Math.min(1, boil) * 1.6
        pot.rotation.z = Math.sin(time * 34) * 0.05 * push
        pot.position.y = rest + Math.abs(Math.sin(time * 23)) * 0.03 * push
      },
    }
  },

  bau(w, h, d, g) {
    g.add(part(box(w, h * 0.65, d), wood(), [0, h * 0.325, 0]), part(new THREE.CylinderGeometry(d / 2, d / 2, w, 8, 1, false, 0, Math.PI), light(), [0, h * 0.62, 0], [0, 0, Math.PI / 2]))
    for (const x of [-0.4, 0.4]) g.add(part(box(0.08, h * 0.68, d + 0.03), gold(), [x, h * 0.34, 0]))
    return { update() {} }
  },
}

/** Porta trancada. A dobradiça fica no canto, e a folha abre para longe da escada que ela fecha. */
export function doorLeaf(g: THREE.Group, size: number, h: number, hinge: 1 | -1, swing: number) {
  const leaf = moving(g, (hinge * size) / 2, 0, 0)
  leaf.add(part(box(size - 0.04, h, 0.09), wood(), [(-hinge * size) / 2, h / 2, 0]))
  for (const z of [-0.05, 0.05]) {
    for (const y of [0.62, 1.62]) leaf.add(part(box(size - 0.4, 0.8, 0.03), light(), [(-hinge * size) / 2, y, z]))
    leaf.add(part(ball(0.055, 0), gold(), [-hinge * (size - 0.16), 1.08, z * 1.9]), part(box(0.05, 0.12, 0.02), hole(), [-hinge * (size - 0.16), 0.92, z * 1.15]))
  }
  // Corrente e cadeado, que somem quando a porta abre.
  const chain = moving(leaf)
  for (const z of [-0.08, 0.08]) {
    for (const r of [0.35, -0.35]) chain.add(part(box(size - 0.1, 0.07, 0.03), iron(), [(-hinge * size) / 2, 1.15, z], [0, 0, r]))
    chain.add(part(box(0.24, 0.24, 0.08), gold(), [(-hinge * size) / 2, 1.1, z * 1.2]), part(new THREE.TorusGeometry(0.085, 0.025, 5, 10, Math.PI), iron(), [(-hinge * size) / 2, 1.22, z * 1.2]))
  }
  return (open: boolean, dt: number) => {
    chain.visible = !open
    leaf.rotation.y = ease(leaf.rotation.y, open ? swing : 0, dt * 2.2)
  }
}
