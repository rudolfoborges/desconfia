import * as THREE from 'three'
import { image } from './assets'
import { Tray } from './carried'
import { ball, box, color, paint, part, tube } from './models'
import { paper, stroke } from './paper'
import type { PlotLook, Prop } from './scenarios'

// O segundo enredo da mansão, O jantar do general: o que ele põe na casa e as seis pistas.

const gold = () => paint(color.mustard, 0.2)
const bone = () => paint(color.bone, 0.3)
const wood = () => paint(color.wood)
const dark = () => paint(color.woodDark)
const ink = () => paint(0x20141f)

function moving(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.userData.moves = true
  parent.add(g)
  return g
}

/** Os convidados, na ordem das opções do crime. O retrato é web/public/img/convidado-<id>.jpg. */
export const guestFace: Record<string, string> = {
  'o general': 'general', 'a soprano': 'soprano', 'o dentista': 'dentista', 'a sogra': 'sogra', 'o bispo': 'bispo', 'o mágico': 'magico',
}

/** O plano da mesa: a maquete com uma ficha para cada convidado. */
function seatingPlan(g: THREE.Group): Prop {
  g.add(part(box(0.86, 0.03, 0.5), dark(), [0, 0.015, 0]), part(box(0.8, 0.012, 0.44), paint(color.bottle, 0.15), [0, 0.034, 0]), part(box(0.62, 0.05, 0.13), wood(), [0, 0.06, -0.06]))
  Object.values(guestFace).forEach((id, i) => {
    const map = new THREE.Texture(image(`convidado-${id}`))
    map.colorSpace = THREE.SRGBColorSpace
    map.needsUpdate = true
    const face = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 })
    const x = -0.3 + i * 0.12
    const lean = (i % 3) * 0.12 - 0.1 // ninguém para quieto na cadeira
    g.add(part(box(0.1, 0.012, 0.05), gold(), [x, 0.045, 0.1], [0, lean, 0]), part(box(0.1, 0.12, 0.012), dark(), [x, 0.108, 0.1], [-0.25, lean, 0]), part(new THREE.PlaneGeometry(0.09, 0.11), face, [x, 0.109, 0.108], [-0.25, lean, 0]))
  })
  return { y: 0.8, turn: Math.PI } // de frente para quem entra no quarto
}

/** O gramofone gira e treme a corneta enquanto alguém roda a manivela. */
function gramophone(g: THREE.Group): Prop {
  g.add(part(box(0.5, 0.2, 0.44), wood(), [0, 0.1, 0]), part(box(0.56, 0.04, 0.5), paint(color.woodLight), [0, 0.02, 0]), part(box(0.54, 0.03, 0.48), paint(color.woodLight), [0, 0.21, 0]))
  for (const x of [-0.14, 0.14]) g.add(part(ball(0.022, 0), gold(), [x, 0.1, 0.225]))
  const disc = moving(g, -0.03, 0.235, 0.02)
  disc.add(part(tube(0.19, 0.19, 0.012, 18), paint(0x17101c, 0.1), [0, 0, 0]), part(tube(0.07, 0.07, 0.016, 12), paint(color.wine, 0.3), [0, 0, 0]), part(box(0.05, 0.018, 0.012), bone(), [0.035, 0, 0]), part(ball(0.012, 0), gold(), [0, 0.014, 0]))
  // Para dar para ver que gira.
  for (const a of [0.4, 2.5, 4.4]) disc.add(part(box(0.1, 0.014, 0.006), paint(0x3a2f45, 0.2), [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13], [0, -a, 0]))
  g.add(part(tube(0.016, 0.02, 0.3, 6), gold(), [0.17, 0.36, -0.17]))
  const horn = moving(g, 0.17, 0.5, -0.17)
  const bell = new THREE.LatheGeometry([[0.02, 0], [0.035, 0.12], [0.07, 0.24], [0.15, 0.36], [0.29, 0.44]].map(([r, y]) => new THREE.Vector2(r, y)), 9)
  const brass = paint(color.mustard, 0.25).clone()
  brass.side = THREE.DoubleSide
  const mouth = new THREE.Group()
  mouth.rotation.set(1.05, 0, 0.35)
  mouth.add(new THREE.Mesh(bell, brass), part(new THREE.TorusGeometry(0.29, 0.014, 4, 9), paint(color.wine, 0.2), [0, 0.44, 0], [Math.PI / 2, 0, 0]))
  horn.add(mouth)
  const arm = moving(g, 0.17, 0.27, -0.13)
  arm.add(part(tube(0.01, 0.01, 0.26, 5), gold(), [-0.07, 0, 0.09], [Math.PI / 2, 0, 0.65]))
  const crank = moving(g, 0.27, 0.1, 0.05)
  crank.add(part(tube(0.012, 0.012, 0.08, 5), gold(), [0.03, 0, 0], [0, 0, Math.PI / 2]), part(box(0.016, 0.13, 0.016), gold(), [0.07, 0.05, 0]), part(tube(0.018, 0.018, 0.07, 6), wood(), [0.1, 0.11, 0], [0, 0, Math.PI / 2]))
  let spin = 0
  return {
    y: 0.8,
    gadget: {
      update({ dt, time, disc: on }) {
        spin += ((on ? 1 : 0) - spin) * Math.min(1, dt * 2)
        disc.rotation.y -= dt * 5 * spin
        crank.rotation.x += dt * 6 * spin
        const shout = Math.max(0, Math.sin(time * 5)) * spin
        horn.scale.setScalar(1 + shout * 0.13)
        horn.rotation.z = Math.sin(time * 9) * 0.05 * spin
      },
    },
  }
}

/** Do piano, que é móvel da casa, saem as notas. */
function pianoNotes(g: THREE.Group): Prop {
  const tints = [0xeab13c, 0x58b7a4, 0xe0533d, 0x8c9dff]
  const notes = Array.from({ length: 4 }, (_, i) => {
    const n = moving(g)
    n.add(part(ball(0.06), paint(tints[i], 0.8)), part(box(0.02, 0.24, 0.02), paint(tints[i], 0.8), [0.05, 0.13, 0]), part(box(0.1, 0.05, 0.02), paint(tints[i], 0.8), [0.09, 0.23, 0], [0, 0, -0.4]))
    n.visible = false
    return { n, age: 9 }
  })
  let next = 0
  return {
    y: 1,
    gadget: {
      startle() {
        notes[next++ % notes.length].age = 0
      },
      update({ dt, time }) {
        notes.forEach(({ n }, i) => {
          const age = (notes[i].age += dt)
          n.visible = age < 1.6
          if (!n.visible) return
          n.position.set((i - 1.5) * 0.3 + Math.sin(time * 4 + i) * 0.08, 0.2 + age * 0.7, 0)
          n.rotation.set(0, 0, Math.sin(time * 6 + i) * 0.35)
          n.scale.setScalar(Math.min(1, age * 8, (1.6 - age) * 3))
        })
      },
    },
  }
}

/** A bandeja espera em cima dos caixotes da adega, e some quando alguém a leva. */
function waitingTray(g: THREE.Group): Prop {
  const tray = new Tray()
  g.add(tray.root)
  return { y: 0.43, gadget: { update: ({ done, tray: out }) => void (tray.root.visible = !out && !done.has('brinde')) } }
}

/** O lugar da bandeja na mesa: uma toalhinha, e as taças depois do brinde. */
function tableSpot(g: THREE.Group): Prop {
  g.add(part(tube(0.3, 0.3, 0.008, 12), bone(), [-0.2, 0.006, -0.12]))
  const star = moving(g, -0.2, 0.3, -0.12)
  star.add(part(new THREE.OctahedronGeometry(0.06), paint(color.mustard, 0.9)))
  const tray = new Tray()
  tray.root.position.set(-0.2, 0.012, -0.12)
  g.add(tray.root)
  return {
    turn: 0,
    y: 0.82,
    gadget: {
      update({ time, done, tray: out }) {
        tray.root.visible = done.has('brinde')
        star.visible = out && !tray.root.visible // só chama atenção quando a bandeja está a caminho
        star.rotation.y = time * 2
        star.position.y = 0.3 + Math.sin(time * 3) * 0.04
      },
    },
  }
}

const clues: PlotLook['clues'] = {
  cartao(g) {
    g.rotation.y = -0.4
    const card = new THREE.Group()
    card.rotation.x = -0.5
    card.add(part(box(0.34, 0.2, 0.012), bone(), [0, 0.08, 0]), part(box(0.34, 0.2, 0.012), paint(0xd8cbb0, 0.2), [0, 0.06, -0.1], [0.9, 0, 0]))
    for (const [w, y] of [[0.2, 0.12], [0.24, 0.08], [0.14, 0.04]]) card.add(part(box(w, 0.014, 0.008), paint(color.wine, 0.4), [-0.02, y, 0.01]))
    // O canto que falta foi rasgado com os dentes.
    for (const [x, y] of [[0.15, 0.17], [0.11, 0.18], [0.165, 0.13]]) card.add(part(ball(0.035, 0), ink(), [x, y, 0.004]))
    g.add(card)
  },
  guardanapo(g) {
    g.rotation.z = 0.16
    g.add(paper(0.52, 0.52), part(box(0.5, 0.5, 0.014), paint(0xb23350, 0.25), [0, 0, 0.005]), part(box(0.42, 0.42, 0.02), bone(), [0, 0, 0.006]))
    for (let i = 0; i < 5; i++) g.add(stroke(0.3 - (i % 3) * 0.05, (i % 2) * 0.03 - 0.02, 0.13 - i * 0.065, Math.sin(i * 3) * 0.08, color.night))
    g.add(part(tube(0.05, 0.05, 0.01, 8), paint(0xb9552c, 0.3), [0.13, -0.13, 0.016], [Math.PI / 2, 0, 0])) // molho
  },
  disco(g) {
    g.rotation.z = -0.08
    g.add(part(tube(0.27, 0.27, 0.014, 18), paint(0x17101c, 0.15), [0.17, 0.02, 0], [Math.PI / 2, 0, 0]), part(tube(0.08, 0.08, 0.018, 12), paint(color.mustard, 0.4), [0.17, 0.02, 0], [Math.PI / 2, 0, 0]))
    g.add(part(box(0.58, 0.58, 0.03), paint(0x3f3566, 0.35), [-0.04, 0, 0.01]), part(ball(0.11), bone(), [-0.04, 0.06, 0.03]), part(box(0.12, 0.06, 0.06), bone(), [-0.04, -0.05, 0.03]))
    for (const s of [-1, 1]) g.add(part(ball(0.03, 0), ink(), [-0.04 + s * 0.045, 0.07, 0.13]))
    g.add(stroke(0.4, -0.04, -0.17, 0, color.mustard), stroke(0.26, -0.04, -0.22, 0, color.mustard))
  },
  partitura(g) {
    g.rotation.z = 0.05
    g.add(paper(0.5, 0.66))
    for (const row of [0.2, 0.02, -0.16]) {
      for (let i = 0; i < 4; i++) g.add(part(box(0.42, 0.006, 0.006), ink(), [0, row + i * 0.026, 0.014]))
      for (let i = 0; i < 5; i++) {
        const [x, y] = [-0.17 + i * 0.085, row + ((i * 7 + row * 50) % 4) * 0.026]
        g.add(part(ball(0.018, 0), ink(), [x, y, 0.018]), part(box(0.006, 0.07, 0.006), ink(), [x + 0.015, y + 0.035, 0.018]))
      }
    }
    g.add(part(tube(0.09, 0.09, 0.008, 9), paint(color.wine, 0.3), [0.12, -0.2, 0.014], [Math.PI / 2, 0, 0]), part(tube(0.03, 0.03, 0.008, 7), paint(color.wine, 0.3), [0.02, -0.27, 0.014], [Math.PI / 2, 0, 0]))
  },
  rotulo(g) {
    g.rotation.z = -0.06
    const glass = () => paint(0x2f7a5c, 0.25)
    g.add(part(tube(0.17, 0.17, 0.5, 9), glass(), [0, -0.1, 0]), part(tube(0.06, 0.17, 0.14, 9), glass(), [0, 0.22, 0]), part(tube(0.05, 0.055, 0.18, 8), glass(), [0, 0.37, 0]), part(tube(0.058, 0.058, 0.09, 8), paint(color.wine, 0.3), [0, 0.43, 0]))
    g.add(part(box(0.28, 0.3, 0.02), bone(), [0, -0.1, 0.17]))
    for (const [w, y] of [[0.2, 0], [0.22, -0.06], [0.16, -0.12], [0.2, -0.18]]) g.add(part(box(w, 0.02, 0.01), paint(color.wine, 0.5), [0, y, 0.184]))
  },
  cardapio(g) {
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group()
      leaf.position.x = s * 0.01
      leaf.rotation.y = -s * 0.35
      leaf.add(part(box(0.36, 0.56, 0.02), paint(color.wine, 0.25), [s * 0.18, 0, 0]), part(box(0.3, 0.5, 0.022), bone(), [s * 0.18, 0, 0.003]))
      for (let i = 0; i < 6; i++) leaf.add(part(box(0.22 - (i % 2) * 0.05, 0.014, 0.008), ink(), [s * 0.18, 0.18 - i * 0.065, 0.018]))
      for (const tilt of [0.8, -0.8]) leaf.add(part(box(0.5, 0.022, 0.008), paint(0xe0533d, 0.6), [s * 0.18, 0.02, 0.024], [0, 0, tilt]))
      g.add(leaf)
    }
  },
}

export const dinner: PlotLook = {
  start: 'comeco-jantar',
  letter: { from: 'do caldeirão', after: 'a sopa do general ficar pronta' },
  props: { lugares: seatingPlan, gramofone: gramophone, piano: pianoNotes, bandeja: waitingTray, 'mesa-posta': tableSpot },
  clues,
}
