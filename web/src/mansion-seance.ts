import * as THREE from 'three'
import { moving } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, danceTile, dark, gold, ink, letterBoard, openBook, photoBook, wood } from './props'
import type { PlotLook, Prop } from './scenarios'
import type { Thing } from './types'

// The plot `seance` of the mansion: what it puts in the house and its six clues.

const wax = () => paint(0xe9dfc8, 0.25)

/** A candle that melts fast: it gets shorter as its time runs out. */
export function candle(g: THREE.Group, o: Thing): Prop {
  g.add(part(tube(0.11, 0.08, 0.025, 10), gold(), [0, 0.0125, 0]), part(new THREE.TorusGeometry(0.03, 0.008, 4, 8), gold(), [0.12, 0.025, 0]))
  const stick = moving(g, 0, 0.02, 0)
  stick.add(part(tube(0.038, 0.045, 0.3, 8), wax(), [0, 0.15, 0]), part(ball(0.02), wax(), [0.04, 0.2, 0.01]), part(ball(0.016), wax(), [-0.035, 0.26, 0.02]))
  const fire = moving(g, 0, 0.36, 0)
  fire.add(part(new THREE.ConeGeometry(0.035, 0.12, 6), paint(0xffb52e, 1.4), [0, 0.05, 0]), part(ball(0.03), paint(0xfff0b8, 1.4), [0, 0.01, 0]))
  const star = moving(g, 0, 0.52, 0)
  star.add(part(new THREE.OctahedronGeometry(0.05), paint(color.mustard, 0.9)))
  return {
    turn: 0,
    gadget: {
      update({ time, things, done }) {
        const left = done.has('candles') ? 10 : (things.get(o.id)?.n ?? 0)
        const tall = left ? 0.4 + left * 0.06 : 1
        stick.scale.y = tall
        fire.visible = left > 0
        star.visible = !left
        star.rotation.y = time * 2
        fire.position.y = 0.04 + 0.3 * tall
        const flick = 1 + Math.sin(time * 19 + o.x * 5) * 0.14
        fire.scale.set(flick, (left > 2 ? 1.25 : 0.7) * flick, flick) // at the end, the flame gives a warning
      },
    },
  }
}

/** The crystal ball. When the ghost answers, the face comes against the glass. */
function crystalBall(g: THREE.Group): Prop {
  g.add(part(box(0.5, 0.02, 0.5), paint(0x5b2a6e, 0.2), [0, 0.01, 0], [0, 0.6, 0]), part(tube(0.12, 0.17, 0.09, 9), gold(), [0, 0.065, 0]))
  for (let i = 0; i < 3; i++) g.add(part(ball(0.035), gold(), [Math.cos(i * 2.1) * 0.15, 0.03, Math.sin(i * 2.1) * 0.15]))
  const glass = new THREE.MeshLambertMaterial({ color: 0x8c9dff, emissive: 0x5a4bd0, emissiveIntensity: 0.5, transparent: true, opacity: 0.55, depthWrite: false })
  const face = moving(g, 0, 0.3, 0)
  blob(face, 0xe6ecff, 0, 0, 0, 0.13, 0.15, 0.1, 0.6)
  for (const s of [-1, 1]) face.add(part(ball(0.03), ink(), [s * 0.045, 0.035, 0.085]))
  face.add(part(ball(0.034), ink(), [0, -0.05, 0.08]))
  const ghost = moving(g, 0, 0.3, 0)
  ghost.add(new THREE.Mesh(ball(0.21, 2), glass))
  let talk = 0
  return {
    turn: 0,
    gadget: {
      startle: () => (talk = 2.2),
      update({ dt, time, done }) {
        talk = Math.max(0, talk - dt)
        const awake = done.has('ghost') ? 0 : 0.25 + Math.min(1, talk) * 0.75
        face.scale.setScalar(Math.max(0.01, awake * (0.9 + Math.sin(time * (talk ? 21 : 2)) * 0.08)))
        face.rotation.y = Math.sin(time * 0.8) * (talk ? 0.2 : 1.6)
        glass.emissiveIntensity = 0.35 + awake * 0.6 + Math.sin(time * 3) * 0.12
      },
    },
  }
}

/** The grimoire, that grinds its teeth between the pages. */
function grimoire(g: THREE.Group): Prop {
  const book = moving(g)
  book.rotation.x = 0.25
  openBook(book, 0x5b2a6e, 0.52, 0.4)
  for (let i = 0; i < 9; i++) book.add(part(new THREE.ConeGeometry(0.018, 0.05, 4), bone(), [-0.24 + i * 0.06, 0.03, 0.215], [Math.PI / 2, 0, 0]))
  const eye = moving(book, 0, 0.07, -0.2)
  eye.add(part(ball(0.055), bone()), part(ball(0.028), paint(0x9b2f2f, 0.5), [0, 0.02, 0.04]), part(ball(0.014), ink(), [0, 0.028, 0.062]))
  return {
    turn: Math.PI, // the barrel is at the back of the cellar, and whoever reads looks at the carpet
    gadget: {
      update({ time }) {
        eye.rotation.y = Math.sin(time * 0.7) * 0.9
        eye.scale.y = Math.sin(time * 1.3) > 0.97 ? 0.15 : 1
        book.position.y = Math.max(0, Math.sin(time * 1.9)) * 0.015
      },
    },
  }
}

const clues: PlotLook['clues'] = {
  candlestick(g) {
    const brass = () => paint(0xc99a3a, 0.25)
    g.add(part(tube(0.05, 0.13, 0.05, 9), brass(), [0, 0.025, 0]), part(tube(0.02, 0.03, 0.24, 7), brass(), [0, 0.16, 0]), part(new THREE.TorusGeometry(0.13, 0.014, 4, 9, Math.PI), brass(), [0, 0.3, 0], [0, 0, Math.PI]))
    for (const x of [-0.13, 0, 0.13]) g.add(part(tube(0.035, 0.02, 0.04, 7), brass(), [x, x ? 0.31 : 0.29, 0]), part(tube(0.02, 0.022, x ? 0.1 : 0.05, 6), wax(), [x, x ? 0.37 : 0.33, 0]))
    for (const [x, t] of [[-0.03, 0.5], [0.01, -0.3], [0.05, 0.4]]) g.add(part(box(0.05, 0.008, 0.008), ink(), [x, 0.035, 0.115], [-0.5, 0, t]))
  },
  wax(g) {
    for (const [x, z, r] of [[0, 0, 0.17], [0.13, 0.06, 0.1], [-0.12, 0.08, 0.09], [0.02, -0.13, 0.1]]) g.add(part(tube(r, r * 1.08, 0.022, 9), paint(0xb23350, 0.3), [x, 0.011, z]))
    g.add(part(tube(0.05, 0.075, 0.09, 8), paint(0xb23350, 0.3), [-0.02, 0.06, -0.09]), part(tube(0.004, 0.004, 0.04, 4), ink(), [-0.02, 0.12, -0.09]))
    for (let i = 0; i < 3; i++) g.add(part(box(0.2 - i * 0.04, 0.006, 0.012), bone(), [0.02, 0.026, 0.01 + i * 0.045], [0, 0.1, 0]))
  },
  'blurry-photo'(g) {
    g.rotation.z = -0.05
    g.add(part(box(0.72, 0.54, 0.05), dark()), part(box(0.62, 0.44, 0.054), paint(0xb9a88a, 0.35), [0, 0, 0.002]))
    for (const [x, c] of [[-0.18, 0x5a4a5e], [0, 0x6a5238], [0.18, 0x3f5a55]]) {
      blob(g, c, x, -0.13, 0.03, 0.08, 0.1, 0.02)
      blob(g, 0xd8b48e, x, 0.0, 0.03, 0.05, 0.06, 0.02, 0.3)
    }
    // The figure, right in the middle, trying to show up.
    blob(g, 0xeef3ff, 0.09, 0.12, 0.028, 0.08, 0.09, 0.02, 0.7)
    g.add(part(box(0.03, 0.16, 0.01), paint(0xeef3ff, 0.7), [0.2, 0.13, 0.035], [0, 0, -0.6]))
    for (const s of [-1, 1]) g.add(part(ball(0.012), ink(), [0.09 + s * 0.025, 0.13, 0.05]))
  },
  sheet(g) {
    g.rotation.y = Math.PI
    const cloth = paint(0xf4f7ff, 0.35)
    g.add(part(new THREE.SphereGeometry(0.26, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), cloth, [0, 0.12, 0]), part(tube(0.26, 0.42, 0.85, 9), cloth, [0, -0.3, 0]))
    for (let i = 0; i < 9; i++) g.add(part(new THREE.ConeGeometry(0.13, 0.16, 4), cloth, [Math.cos(i * 0.7) * 0.32, -0.76, Math.sin(i * 0.7) * 0.32], [Math.PI, 0, 0]))
    for (const s of [-1, 1]) g.add(part(ball(0.05), ink(), [s * 0.09, 0.14, 0.225]))
    g.add(part(ball(0.035), ink(), [0.01, 0.02, 0.27]), part(tube(0.012, 0.012, 1.1, 4), wood(), [0, 0.9, 0]))
    for (let i = 0; i < 4; i++) g.add(part(box(0.09, 0.02, 0.01), paint(color.wine, 0.4), [-0.16 + i * 0.11, -0.6, 0.405], [-0.18, 0, (i % 2) * 0.3 - 0.15]))
  },
  'ballet-shoe'(g) {
    g.rotation.y = -0.5
    blob(g, 0xe79ab0, 0, 0.05, 0.05, 0.065, 0.05, 0.15, 0.3)
    blob(g, 0x7a3550, 0, 0.085, -0.01, 0.045, 0.025, 0.085, 0.1)
    // The ribbons went up by themselves.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(part(box(0.018, 0.1, 0.008), paint(0xe79ab0, 0.4), [s * (0.05 + Math.sin(i * 1.5) * 0.03), 0.12 + i * 0.085, -0.05], [0, 0, s * Math.cos(i * 1.5) * 0.45]))
    g.add(part(box(0.1, 0.09, 0.01), bone(), [0, 0.13, 0.0], [-0.5, 0.2, 0.1]))
  },
  tracks(g) {
    const chalk = () => paint(0xf1e6cf, 0.6)
    for (let i = 0; i < 5; i++) {
      const [x, z, r] = [(i % 2 ? 0.13 : -0.13) + Math.sin(i) * 0.05, 0.5 - i * 0.25, (i % 2 ? -0.3 : 0.3) + i * 0.15]
      const foot = new THREE.Group()
      foot.position.set(x, -0.04, z)
      foot.rotation.y = r
      blob(foot, 0xf1e6cf, 0, 0, -0.03, 0.055, 0.006, 0.085, 0.6)
      blob(foot, 0xf1e6cf, 0, 0, 0.09, 0.04, 0.006, 0.045, 0.6)
      for (let k = 0; k < 4; k++) foot.add(part(ball(0.013), chalk(), [-0.04 + k * 0.026, 0, -0.135 + Math.abs(k - 1) * 0.012]))
      g.add(foot)
    }
  },
}

export const seance: PlotLook = {
  start: 'intro-seance',
  letter: { from: 'do falecido', after: 'a palavra do tabuleiro aparecer' },
  verbs: { ball: 'Chamar o falecido' },
  props: {
    candle: candle, ball: crystalBall, album: photoBook(0x46568a), grimoire: grimoire, tile: danceTile,
    board: letterBoard({ w: 0.86, h: 0.5, flat: true, back: '#c79257', front: '#000', pointer: color.mustard }),
  },
  panels: {
    ball: { title: 'A bola de cristal', text: 'Pergunte ao falecido. Ele mente quando quer, e só quem está com o álbum aberto percebe.', leave: 'Desligar do além' },
    album: { title: 'O álbum dos falecidos', text: 'Os rostos só aparecem aqui, e o aviso de quando ele mente. Conte tudo! Toque em um retrato para riscar.', leave: 'Fechar o álbum', dead: true },
    grimoire: { title: 'O grimório', text: 'Os passos só aparecem aqui. Alguém no tapete precisa parar em cima de cada desenho, nesta ordem.', leave: 'Fechar o grimório' },
    board: { title: 'O tabuleiro', text: 'Escrevam a palavra das páginas. O ponteiro só anda com duas mãos ou mais, e marca a letra em que parar.', leave: 'Tirar a mão' },
  },
  clues,
}
