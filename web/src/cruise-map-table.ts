import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { box, paint, part, tube } from './models'
import { bone, dark, gold, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The table of the salon where the map is put together, face down.

const MOST = 7 // pieces, for the biggest group

/** The island, for when the map is whole. */
function chart() {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [512, 256]
  const p = c.getContext('2d')!
  p.fillStyle = '#e6cf98'
  p.fillRect(0, 0, 512, 256)
  p.fillStyle = '#7fb5bd'
  p.fillRect(16, 16, 480, 224)
  const land = (tint: string, grow: number) => {
    p.fillStyle = tint
    p.beginPath()
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2
      const r = 1 + Math.sin(a * 3 + 1) * 0.14 + Math.sin(a * 5) * 0.08
      p.lineTo(256 + Math.cos(a) * (168 * r + grow), 128 + Math.sin(a) * (74 * r + grow))
    }
    p.fill()
  }
  land('#efdca6', 14)
  land('#8fae62', -8)
  p.setLineDash([14, 10])
  p.lineWidth = 6
  p.strokeStyle = '#a3352f'
  p.beginPath()
  p.moveTo(120, 150)
  p.bezierCurveTo(180, 60, 230, 200, 340, 118)
  p.stroke()
  p.setLineDash([])
  p.lineWidth = 11
  for (const s of [-1, 1]) {
    p.beginPath()
    p.moveTo(356 - 18, 110 - 18 * s)
    p.lineTo(356 + 18, 110 + 18 * s)
    p.stroke()
  }
  p.fillStyle = '#20141f'
  p.font = '400 34px Rakkas, serif'
  p.fillText('Ilha Nenhuma', 150, 222)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 })
}

export function mapTable(g: THREE.Group, o: Thing): Prop {
  g.add(part(box(1.66, 0.012, 0.92), paint(0x2f5d58, 0.1), [0, 0.006, 0]), part(box(1.6, 0.014, 0.86), paint(0x3f7a72, 0.1), [0, 0.008, 0]))
  // A compass, a candle and the coffee of who gave up
  g.add(part(tube(0.05, 0.05, 0.03, 12), gold(), [0.7, 0.03, 0.32]), part(tube(0.04, 0.04, 0.032, 12), bone(), [0.7, 0.031, 0.32]), part(tube(0.045, 0.036, 0.09, 9), bone(), [-0.72, 0.06, 0.33]), part(tube(0.037, 0.037, 0.092, 9), paint(0x3a2024), [-0.72, 0.062, 0.33]))
  const sign = lettering('Montem aqui, virado para baixo', 0.9, 0.13, { back: '#f1e6cf', front: '#8e2740' })
  sign.rotation.x = -Math.PI / 2
  sign.position.set(0, 0.018, 0.36)
  g.add(sign)
  const pieces = Array.from({ length: MOST }, (_, i) => {
    const p = moving(g, 0, 0.03, -0.06)
    p.add(part(box(0.2, 0.008, 0.46), paint(i % 2 ? 0xcfae6c : 0xd9bb7c, 0.25), [0, 0, 0], [0, (i % 3) * 0.05 - 0.05, 0]), part(box(0.05, 0.01, 0.05), dark(), [0, 0.001, 0], [0, 0.78, 0]))
    p.visible = false
    return p
  })
  const whole = moving(g, 0, 0.034, -0.06)
  const sheet = part(new THREE.PlaneGeometry(1.44, 0.6), chart(), [0, 0, 0], [-Math.PI / 2, 0, 0])
  whole.add(sheet)
  whole.visible = false
  const drop = pieces.map(() => 0)
  return {
    turn: 0,
    gadget: {
      update({ dt, things, done }) {
        const ready = done.has('map')
        const bits = things.get(o.id)?.n ?? 0
        whole.visible = ready
        // The places are spread by the size of this map, which the first bits do not tell: they are drawn where they fall.
        pieces.forEach((p, i) => {
          const on = !ready && !!(bits >> i & 1)
          drop[i] = ease(drop[i], on ? 1 : 0, dt * (on ? 9 : 30))
          p.visible = drop[i] > 0.02
          p.position.set((i - (MOST - 1) / 2) * 0.212, 0.03 + (1 - drop[i]) * 0.3, -0.06)
        })
      },
    },
  }
}
