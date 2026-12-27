import * as THREE from 'three'
import { colors, contents } from './bags'
import { flame } from './furniture'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { dark, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing, ThingState } from './types'

// The belt over the counter of the reception, the sign with what is forbidden and the screen of the infirmary.

/** The same as in server/internal/game/xray.go. */
const [FROM, TO, SPEED] = [26.35, 22.25, 0.42]

/** The bag this person would take now, and when it was last in sight: main.ts chooses it by where the eyes are. */
export const aim = { bag: '', seen: 0 }

function suitcase(g: THREE.Object3D, cloth: THREE.Material) {
  g.add(part(box(0.5, 0.36, 0.24), cloth, [0, 0.2, 0]), part(box(0.44, 0.3, 0.26), cloth, [0, 0.2, 0]))
  for (const s of [-1, 1]) {
    g.add(part(box(0.05, 0.38, 0.255), dark(), [s * 0.14, 0.2, 0]), part(box(0.055, 0.045, 0.27), gold(), [s * 0.14, 0.27, 0]))
    for (const y of [0.04, 0.36]) g.add(part(box(0.07, 0.06, 0.26), dark(), [s * 0.225, y, 0]))
  }
  g.add(part(box(0.15, 0.025, 0.04), dark(), [0, 0.44, 0]), part(box(0.025, 0.05, 0.04), dark(), [-0.07, 0.41, 0]), part(box(0.025, 0.05, 0.04), dark(), [0.07, 0.41, 0]))
}

/** The sign: what, and in which color. It comes from the server, and never changes in a match. */
function forbidden() {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [640, 288]
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.4 })
  let shown = ''
  return {
    material,
    write(things: Map<string, ThingState>) {
      const rules = [0, 1, 2].flatMap((i) => things.get(`rule-${i}`) ?? [])
      const key = rules.map((r) => `${r.x}:${r.n}`).join()
      if (!rules.length || key === shown) return
      shown = key
      const p = c.getContext('2d')!
      p.fillStyle = '#b23350'
      p.fillRect(0, 0, 640, 288)
      p.fillStyle = '#f7efdd'
      p.fillRect(8, 60, 624, 220)
      p.textBaseline = 'middle'
      p.font = '400 46px Rakkas, serif'
      p.textAlign = 'center'
      p.fillText('PROIBIDO EMBARCAR', 320, 34, 600)
      p.textAlign = 'left'
      rules.forEach((r, i) => {
        const [y, tone] = [66 + i * 72, colors[r.n]]
        p.fillStyle = tone.tint
        p.fillRect(18, y + 2, 92, 66)
        p.save()
        p.translate(34, y + 5)
        p.scale(0.6, 0.6)
        p.fillStyle = '#fff'
        p.fill(new Path2D(contents[r.x].path), 'evenodd')
        p.restore()
        p.fillStyle = '#20141f'
        p.font = '400 44px Rakkas, serif'
        const what = contents[r.x].name
        p.fillText(`${what[0].toUpperCase()}${what.slice(1)} em mala ${tone.name}`, 126, y + 38, 500)
      })
      map.needsUpdate = true
    },
  }
}

export function belt(g: THREE.Group, o: Thing): Prop {
  const at = (x: number) => x - o.x
  const [left, right] = [at(TO), at(FROM)]
  const long = right - left
  const rubber = new THREE.MeshLambertMaterial({ color: 0x2c2733, flatShading: true })
  g.add(part(box(long + 0.5, 0.1, 0.52), rubber, [(left + right) / 2, 1.13, 0]), part(box(long + 0.5, 0.06, 0.05), iron(), [(left + right) / 2, 1.2, -0.29]), part(box(long + 0.5, 0.06, 0.05), iron(), [(left + right) / 2, 1.2, 0.29]))
  const slats = Array.from({ length: 11 }, () => {
    const s = moving(g, 0, 1.186, 0)
    s.add(part(box(0.05, 0.012, 0.5), paint(0x5d5568)))
    return s
  })
  // The bags come out of a tunnel and go into another.
  for (const [x, name] of [[right + 0.1, 'Raio X'], [left - 0.1, 'Porão']] as const) {
    g.add(part(box(0.5, 0.12, 0.76), iron(), [x, 1.86, 0]), part(box(0.5, 0.7, 0.06), iron(), [x, 1.5, -0.35]), part(box(0.5, 0.7, 0.06), iron(), [x, 1.5, 0.35]), part(box(0.02, 0.6, 0.66), ink(), [x + (x > 0 ? 0.2 : -0.2), 1.5, 0]))
    for (let i = 0; i < 5; i++) g.add(part(box(0.012, 0.42, 0.11), paint(0x3c3548), [x + (x > 0 ? -0.24 : 0.24), 1.6, -0.25 + i * 0.125]))
    for (const s of [-1, 1]) {
      const plate = lettering(name, 0.42, 0.13, { back: '#eab13c' })
      plate.position.set(x, 1.72, s * 0.385)
      plate.rotation.y = s < 0 ? Math.PI : 0
      g.add(plate)
    }
  }
  const lamp = moving(g, right + 0.1, 1.98, 0)
  lamp.add(part(ball(0.07), flame))

  const rules = forbidden()
  for (const s of [-1, 1]) {
    g.add(part(tube(0.025, 0.025, 1.1, 6), gold(), [s * 0.78, 1.65, 0.36]))
    g.add(part(new THREE.PlaneGeometry(1.6, 0.72), rules.material, [0, 2.16, 0.36 + s * 0.022], [0, s < 0 ? Math.PI : 0, 0]))
  }
  g.add(part(box(1.68, 0.8, 0.03), dark(), [0, 2.16, 0.36]))

  const pool = Array.from({ length: 5 }, () => {
    const cloth = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissiveIntensity: 0.22 })
    const body = moving(g)
    suitcase(body, cloth)
    const mark = moving(body, 0, 0.66, 0)
    mark.add(part(new THREE.ConeGeometry(0.08, 0.15, 4), gold(), [0, 0, 0], [Math.PI, 0, 0]))
    body.visible = false
    return { body, cloth, mark, id: '', x: 0, away: 0, lift: 0 }
  })
  let [roll, shake] = [0, 0]
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => void (shake = 4.5),
      update({ dt, time, things }) {
        const running = !!things.get(o.id)?.n
        rules.write(things)
        if (running) roll = (roll + SPEED * dt) % (long / 11)
        slats.forEach((s, i) => (s.position.x = left + (i * long) / 11 + (long / 11 - roll)))
        shake = Math.max(0, shake - dt)
        lamp.visible = shake ? Math.sin(time * 18) > 0 : running
        lamp.scale.setScalar(shake ? 1.7 : 1)

        for (const [id, t] of things) {
          if (!id.startsWith('bag-')) continue
          let bag = pool.find((b) => b.id === id)
          if (!bag) {
            bag = pool.find((b) => !b.id)
            if (!bag) continue
            Object.assign(bag, { id, x: t.x, away: 0, lift: 0 })
            bag.cloth.color.set(colors[t.n].tint)
            bag.cloth.emissive.set(colors[t.n].tint)
          }
          if (running) bag.x -= SPEED * dt
          bag.x = ease(bag.x, t.x, dt * (Math.abs(bag.x - t.x) > 0.3 ? 12 : 1.5))
        }
        for (const [i, b] of pool.entries()) {
          b.body.visible = !!b.id
          if (!b.id) continue
          if (!things.has(b.id)) {
            // Out by the tunnel, or into somebody's arms.
            b.away += dt
            const taken = b.x > TO + 0.12
            if (!taken || b.away > 0.55) {
              b.id = ''
              b.body.visible = false
              continue
            }
            const gone = b.away / 0.55
            b.body.position.set(at(b.x), 1.2 + Math.sin(gone * 2.4) * 0.35, 0)
            b.body.rotation.set(0, gone * 5, 0)
            b.body.scale.setScalar(1 - gone * 0.85)
            b.mark.visible = false
            continue
          }
          const chosen = aim.bag === b.id
          b.lift = ease(b.lift, chosen ? 1 : 0, dt * 12)
          b.mark.visible = chosen
          b.mark.position.y = 0.66 + Math.sin(time * 6) * 0.03
          b.body.scale.setScalar(1)
          // Something inside wants out.
          const alive = running ? Math.max(0, Math.sin(time * 1.3 + i * 2)) ** 6 : 0
          b.body.position.set(at(b.x), 1.19 + b.lift * 0.06 + alive * Math.abs(Math.sin(time * 19)) * 0.05, 0)
          b.body.rotation.set(0, Math.sin(i * 5) * 0.16, alive * Math.sin(time * 23) * 0.1)
        }
      },
    },
  }
}

export function scanner(g: THREE.Group): Prop {
  const steel = () => paint(0x9fb0b8, 0.1)
  g.add(part(box(0.9, 0.08, 0.42), steel(), [0, 0.86, 0.06]), part(box(0.8, 0.8, 0.34), iron(), [0, 0.43, 0.04]), part(box(0.82, 0.62, 0.32), paint(0xe8e2d2, 0.12), [0, 1.24, 0.02]))
  const glass = new THREE.MeshLambertMaterial({ color: 0x10241f, emissive: 0x4fe0b4, emissiveIntensity: 0.05 })
  g.add(part(box(0.6, 0.42, 0.02), glass, [-0.05, 1.27, 0.19]))
  for (const y of [1.4, 1.27, 1.14]) g.add(part(tube(0.028, 0.028, 0.03, 8), gold(), [0.34, y, 0.19], [Math.PI / 2, 0, 0]))
  const sign = lettering('Raio X de malas.\nNão olhe para o dentista.', 0.78, 0.2, { back: '#eab13c' })
  sign.position.set(0, 0.62, 0.215)
  g.add(sign, part(tube(0.01, 0.01, 0.4, 4), iron(), [0.28, 1.74, 0]), part(ball(0.03), paint(0xe0533d, 0.6), [0.28, 1.95, 0]))
  const bars = Array.from({ length: 3 }, (_, i) => {
    const b = moving(g, -0.2 + i * 0.16, 1.25, 0.204)
    b.add(part(box(0.1, 0.13, 0.006), paint(0x9ff7d0, 0.9)), part(box(0.05, 0.03, 0.006), paint(0x9ff7d0, 0.9), [0, 0.08, 0]))
    return b
  })
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ time, things, done }) {
        const on = !!things.get('belt')?.n
        const over = done.has('xray')
        glass.emissiveIntensity = over ? 0.05 : on ? 0.34 + Math.sin(time * 30) * 0.03 : 0.16 + Math.sin(time * 2) * 0.06
        bars.forEach((b, i) => {
          b.visible = !over
          b.position.x = -0.27 + ((i * 0.16 + (on ? time * 0.09 : 0)) % 0.48)
          b.position.y = 1.25 + Math.sin(time * 3 + i) * (on ? 0.012 : 0)
        })
      },
    },
  }
}

