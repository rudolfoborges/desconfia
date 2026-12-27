import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, gold, ink, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The tower of glasses, and the gull that hangs the next one over it.

const STEP = 0.115 // from one glass to the next
const SWING = 0.36 // meters to each side
const FALL = 0.24 // seconds
const MOST = 9
/** The same as pace(), in server/internal/game/glasses.go. */
const pace = (up: number) => 1.7 + 0.13 * up

/** Where the glass on this screen is now, from -1 to 1. The server believes it if it is recent. */
export let hanging = 0

function glass(g: THREE.Object3D, tint: number) {
  g.add(part(tube(0.055, 0.06, 0.012, 9), bone(), [0, 0.006, 0]), part(tube(0.011, 0.011, 0.05, 5), bone(), [0, 0.035, 0]), part(tube(0.115, 0.03, 0.052, 11), paint(tint, 0.45), [0, 0.085, 0]), part(tube(0.118, 0.116, 0.012, 11), bone(), [0, 0.113, 0]))
}

/** She has worked on ships before. References on request. */
function gull(g: THREE.Object3D) {
  blob(g, 0xf1f4f8, 0, 0, 0, 0.15, 0.13, 0.24, 0.35)
  blob(g, 0xf1f4f8, 0, 0.13, 0.2, 0.1, 0.1, 0.1, 0.35)
  g.add(part(new THREE.ConeGeometry(0.035, 0.15, 5), paint(0xf0922c, 0.4), [0, 0.12, 0.34], [Math.PI / 2, 0, 0]), part(box(0.1, 0.04, 0.05), ink(), [0, 0.02, 0.23]), part(box(0.16, 0.035, 0.12), paint(0x20141f), [0, 0.225, 0.2])) // the bow tie and the hat of the crew
  for (const s of [-1, 1]) g.add(part(ball(0.028), ink(), [s * 0.065, 0.155, 0.27]), part(tube(0.012, 0.012, 0.16, 4), paint(0xf0922c, 0.4), [s * 0.05, -0.17, 0.02]))
}

export function tower(g: THREE.Group, o: Thing): Prop {
  const sign = lettering('Uma taça por pessoa.\nUma pessoa por taça.', 0.74, 0.2, { back: '#23365c', front: '#eab13c' })
  sign.position.set(0, 0.1, -0.5)
  sign.rotation.set(-0.35, Math.PI, 0)
  g.add(part(tube(0.2, 0.22, 0.02, 14), gold(), [0, 0.01, 0]), sign)
  const tints = [0xf2d36b, 0xe79ab0, 0x8fd3c1, 0xc9b2ef]
  const stack = Array.from({ length: MOST }, (_, i) => {
    const s = moving(g)
    glass(s, tints[i % 4])
    return { s, x: 0, y: 0, vx: 0, vy: 0, spin: 0 }
  })
  const bird = moving(g)
  gull(bird)
  const wings = [-1, 1].map((s) => {
    const w = moving(bird, s * 0.12, 0.05, 0)
    w.add(part(box(0.42, 0.025, 0.2), paint(0xdfe5ee, 0.35), [s * 0.2, 0, 0]), part(box(0.16, 0.024, 0.15), ink(), [s * 0.44, 0, -0.01]))
    return { w, s }
  })
  const load = moving(bird, 0, -0.36, 0.02)
  glass(load, 0xf2d36b)
  const lost = moving(g)
  glass(lost, 0xf2d36b)

  let [phase, up, lean, falling, dropped, missed, crash] = [0, 0, 0, 9, 0, 9, 9]
  /** How the column bends: the top goes the farthest. */
  const place = (i: number) => {
    const h = (i + 0.5) / MOST
    return { x: lean * 0.52 * h ** 1.4, y: 0.02 + i * STEP - Math.abs(lean) * h * h * 0.12, tilt: -lean * 0.75 * h }
  }
  return {
    turn: 0,
    gadget: {
      startle: () => {
        missed = 0
        dropped = hanging
      },
      update({ dt, time, things, done }) {
        const t = things.get(o.id)
        if (!t) return
        const over = done.has('glasses')
        const now = Math.min(MOST, t.n)
        if (now > up) {
          falling = 0
          dropped = hanging
        } else if (now < up) {
          crash = 0
          stack.forEach((p, i) => {
            const at = place(i)
            Object.assign(p, { x: at.x, y: at.y, vx: Math.sign(lean || 1) * (0.5 + i * 0.22) + Math.sin(i * 7) * 0.4, vy: 0.6 + Math.sin(i * 3) * 0.5, spin: 0 })
          })
        }
        const before = up
        up = now
        lean = ease(lean, t.x, dt * 7)
        falling += dt
        crash += dt
        missed += dt
        // The phase runs here, and the server only corrects it.
        phase += pace(up) * dt
        const off = Math.atan2(Math.sin(t.z - phase), Math.cos(t.z - phase))
        phase += Math.abs(off) > 0.8 ? off : off * Math.min(1, dt * 5)
        const top = 0.02 + (over ? before : up) * STEP
        const high = Math.max(0.5, top + 0.62)

        stack.forEach((p, i) => {
          const wreck = crash < 0.9 && now === 0
          p.s.visible = wreck ? i < 8 : i < up
          if (wreck) {
            p.vy -= 6 * dt
            p.x += p.vx * dt
            p.y += p.vy * dt
            p.spin += dt * 9
            p.s.position.set(p.x, p.y, Math.sin(i * 5) * crash * 0.6 - crash * 0.3)
            p.s.rotation.set(p.spin, 0, p.spin * 0.7)
            return
          }
          const at = place(i)
          p.s.position.set(at.x, at.y, 0)
          p.s.rotation.set(0, 0, at.tilt + (over ? 0 : Math.sin(time * 3 + i * 0.4) * 0.012 * i * Math.abs(lean)))
          if (i === up - 1 && falling < FALL) {
            const k = (falling / FALL) ** 2
            p.s.position.x = dropped * SWING * (1 - k) + at.x * k
            p.s.position.y = (high - 0.36) * (1 - k) + at.y * k
          }
        })
        lost.visible = missed < 0.55
        if (lost.visible) {
          lost.position.set(dropped * SWING * (1 + missed), high - 0.36 - missed * missed * 5, -0.05)
          lost.rotation.set(missed * 6, 0, missed * -8 * dropped)
        }
        const swing = over ? 0 : Math.sin(phase)
        if (falling > 0.05 && missed > 0.05) hanging = swing
        bird.position.set(over ? Math.sin(time * 0.7) * 0.5 : swing * SWING, (over ? top + 0.75 : high) + Math.sin(time * 6) * 0.015, over ? Math.cos(time * 0.7) * 0.3 : 0)
        bird.rotation.set(0, over ? time * 0.7 : Math.PI, over ? 0 : -Math.cos(phase) * 0.18)
        for (const { w, s } of wings) w.rotation.z = s * (Math.sin(time * 11) * 0.5 + 0.12)
        load.visible = !over && !t.yaw && falling > 0.1
      },
    },
  }
}
