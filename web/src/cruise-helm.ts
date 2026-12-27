import * as THREE from 'three'
import { waterAt } from './cruise-sea'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { STORY } from './plan'
import { blob, dark, gold, ink, iron, lettering, pale, wood } from './props'
import type { Prop } from './scenarios'
import type { Lookout, Thing } from './types'

// The helm: the wheel, the glass the gulls got to first, and the rocks ahead, which only the deck sees.

const DECK = 2
const ROCKS = 14

/** What the server last told somebody on the deck. Inside the bridge, nothing arrives. */
let sighted: { m: Lookout; at: number } | undefined
export const sight = (m: Lookout) => void (sighted = { m, at: performance.now() })

/** Every rock has been hit before. One of them kept a souvenir. */
function rock(g: THREE.Group, i: number) {
  const stone = new THREE.MeshLambertMaterial({ color: [0x6a5f86, 0x5d6488, 0x77688c][i % 3], emissive: 0x4a4470, emissiveIntensity: 0.75, flatShading: true, fog: false })
  const foam = new THREE.MeshBasicMaterial({ color: 0xd8f1f5, transparent: true, opacity: 0.7, fog: false, depthWrite: false })
  const bulk = part(new THREE.DodecahedronGeometry(1, 0), stone, [0, 0.12, 0], [0.3, i, 0.2])
  bulk.scale.set(0.92, 1.15, 0.92)
  g.add(bulk, part(new THREE.ConeGeometry(0.5, 1.2, 5), stone, [0.24, 0.85, -0.2], [0.1, i, -0.15]), part(new THREE.RingGeometry(0.85, 1.12, 14), foam, [0, 0.02, 0], [-Math.PI / 2, 0, 0]))
  const white = new THREE.MeshBasicMaterial({ color: 0xf6efdc, fog: false })
  const black = new THREE.MeshBasicMaterial({ color: 0x120b18, fog: false })
  // It looks at whoever is coming.
  for (const s of [-1, 1]) g.add(part(ball(0.17, 2), white, [0.88, 0.5, s * 0.24]), part(ball(0.08), black, [1.02, 0.46, s * 0.24]), part(box(0.06, 0.07, 0.36), stone, [0.98, 0.66, s * 0.24], [s * 0.3, 0, 0]))
  if (i % 4 !== 1) return
  const sign = lettering('Aqui jaz o\nInafundável I', 1.1, 0.42, { back: '#f1e6cf', front: '#b23350' })
  sign.position.set(1.06, 0.08, 0)
  sign.rotation.y = Math.PI / 2
  g.add(sign)
}

/** The gulls were thorough: splats and drips on a pane, painted because they are flat. */
function splattered(seed: number) {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [512, 320]
  const p = c.getContext('2d')!
  const roll = (n: number) => ((Math.sin((n + seed * 31) * 127.1) * 43758.5453) % 1 + 1) % 1
  const splat = (x: number, y: number, r: number, n: number) => {
    p.fillStyle = '#f4f0e6'
    p.beginPath()
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI * 2
      const far = r * (i % 2 ? 0.72 : 0.95 + roll(n + i % 26) * 0.55)
      p.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.9)
    }
    p.fill()
    // It ran down the glass.
    for (let i = 0; i < 4; i++) {
      const [w, down, dx] = [r * (0.1 + roll(n + i + 40) * 0.12), r * (0.9 + roll(n + i + 50) * 1.9), (i - 1.5) * r * 0.42]
      p.fillRect(x + dx - w / 2, y, w, down)
      p.beginPath()
      p.arc(x + dx, y + down, w * 0.85, 0, 7)
      p.fill()
    }
    p.fillStyle = '#8c8a5e'
    p.beginPath()
    p.ellipse(x + r * 0.1, y, r * 0.34, r * 0.24, roll(n) * 3, 0, 7)
    p.fill()
    p.fillStyle = '#5b5a3c'
    for (let i = 0; i < 3; i++) p.fillRect(x + (roll(n + i + 60) - 0.4) * r * 0.5, y + (roll(n + i + 70) - 0.5) * r * 0.3, r * 0.09, r * 0.09)
  }
  for (let n = 0; n < 11; n++) splat(40 + ((n * 157) % 440), 30 + ((n * 83) % 190), 44 + roll(n + 9) * 34, n * 7)
  for (let n = 0; n < 14; n++) {
    p.fillStyle = '#f4f0e6'
    p.beginPath()
    p.arc(roll(n + 200) * 512, roll(n + 230) * 320, 4 + roll(n + 260) * 9, 0, 7)
    p.fill()
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, transparent: true, depthWrite: false })
}

function droppings(g: THREE.Object3D, o: Thing) {
  for (const [i, z] of [4.5, 6, 7.5].entries()) g.add(part(new THREE.PlaneGeometry(1.46, 0.98), splattered(i + 1), [2.375 - o.x, 1.73, z - o.z], [0, Math.PI / 2, 0]))
}

function gull(g: THREE.Object3D) {
  blob(g, 0xf1f4f8, 0, 0.16, 0, 0.13, 0.12, 0.2, 0.3)
  blob(g, 0xf1f4f8, 0, 0.32, -0.12, 0.085, 0.085, 0.085, 0.3)
  for (const s of [-1, 1]) {
    blob(g, 0x8b93a8, s * 0.12, 0.18, 0.04, 0.035, 0.08, 0.17, 0.2)
    g.add(part(ball(0.02), ink(), [s * 0.05, 0.34, -0.19]), part(tube(0.012, 0.012, 0.1, 4), gold(), [s * 0.05, 0.03, 0]))
  }
  g.add(part(new THREE.ConeGeometry(0.03, 0.13, 5), paint(0xf0922c, 0.3), [0, 0.31, -0.24], [-Math.PI / 2, 0, 0]))
}

export function helm(g: THREE.Group, o: Thing): Prop {
  g.add(part(tube(0.2, 0.28, 0.14, 9), dark(), [-0.62, 0.07, 0]), part(tube(0.1, 0.14, 0.95, 8), wood(), [-0.62, 0.6, 0]), part(box(0.24, 0.24, 0.26), pale(), [-0.62, 1.12, 0]))
  const wheel = moving(g, -0.44, 1.14, 0)
  wheel.rotation.y = Math.PI / 2
  const spin = new THREE.Group()
  spin.add(part(new THREE.TorusGeometry(0.4, 0.035, 6, 20), pale()), part(tube(0.09, 0.09, 0.08, 10), gold(), [0, 0, 0], [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    spin.add(part(tube(0.018, 0.026, 0.58, 6), i ? wood() : paint(0xe0533d, 0.3), [-Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0], [0, 0, a]))
  }
  wheel.add(spin)
  const dirt = moving(g)
  droppings(dirt, o)
  const bird = moving(g, 2.7 - o.x, 1.02, 7.8 - o.z)
  bird.rotation.y = -Math.PI / 2
  gull(bird)

  // Outside: where to look from, and which side is which.
  for (const [text, z, tint] of [['Bombordo', 10.4, '#b23350'], ['Boreste', 1.6, '#2f8f6a'], ['Vigia: grite daqui', 6, '#23365c']] as const) {
    const sign = lettering(text, 1.7, 0.36, { back: tint, front: '#ffffff' })
    sign.position.set(0.19 - o.x, 0.78, z - o.z)
    sign.rotation.y = Math.PI / 2
    g.add(part(box(0.04, 0.42, 1.78), iron(), [0.16 - o.x, 0.78, z - o.z]), sign)
  }

  const rocks = Array.from({ length: ROCKS }, (_, i) => {
    const r = moving(g)
    rock(r, i)
    r.visible = false
    return r
  })
  const beacon = moving(g)
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false })
  const wall = new THREE.MeshBasicMaterial({ color: 0xb9a9c9, fog: false })
  const ray = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.22, fog: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  beacon.add(part(tube(0.7, 1.1, 6, 9), wall, [0, 3, 0]), part(tube(0.8, 0.8, 0.9, 9), lamp, [0, 6.4, 0]), part(new THREE.ConeGeometry(1, 0.9, 9), new THREE.MeshBasicMaterial({ color: 0xb23350, fog: false }), [0, 7.3, 0]))
  const rays = moving(beacon, 0, 6.4, 0)
  for (const s of [-1, 1]) rays.add(part(new THREE.ConeGeometry(1.5, 12, 10, 1, true), ray, [s * 6, 0, 0], [0, 0, (s * Math.PI) / 2]))
  let turned = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => (sighted = undefined),
      update({ dt, time, things, done }) {
        const t = things.get(o.id)
        turned = ease(turned, (t?.x ?? 0) * 2.6, dt * 6)
        spin.rotation.z = turned
        const over = done.has('helm')
        dirt.visible = !over
        bird.position.y = 1.02 + Math.abs(Math.sin(time * 2.1)) * 0.02
        bird.rotation.z = Math.sin(time * 0.9) * 0.06
        beacon.visible = over
        if (over) {
          beacon.position.set(-29 - o.x, waterAt(-29, 6) - DECK * STORY - 0.5, 0)
          rays.rotation.y = time * 1.1
        }
        const age = sighted ? (performance.now() - sighted.at) / 1000 : 9
        const list = age < 0.8 ? sighted!.m.rocks : []
        rocks.forEach((r, i) => {
          r.visible = i < list.length
          if (!r.visible) return
          const [x, z, size] = list[i]
          const [wx, wz] = [x + sighted!.m.sail * age, z - sighted!.m.side * age]
          r.position.set(wx - o.x, waterAt(wx, wz) - DECK * STORY - 0.3, wz - o.z)
          // They come out of the water when they show up, instead of out of nowhere.
          r.scale.set(size, size * Math.min(1, 0.05 + (x + 31.5) / 3.5), size)
        })
      },
    },
  }
}
