import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, part, tube } from './models'
import { STORY } from './plan'
import { bone, dark, gold, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The light that goes from tray to tray: the lamp, each stretch of the beam and the mirror under the stage.

const HEIGHT = 1.24 // of the beam, at the chest of who holds the tray
const RAYS = 7
const warm = 0xffe2a0

const glow = (opacity: number, color = warm) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })

export function lamp(g: THREE.Group, o: Thing): Prop {
  // It has been on since the first Inafundável. Nobody found the switch.
  for (const a of [0.4, 2.5, 4.6]) g.add(part(tube(0.025, 0.03, 1.15, 5), iron(), [Math.cos(a) * 0.24, 0.52, Math.sin(a) * 0.24], [Math.sin(a) * 0.42, 0, -Math.cos(a) * -0.42]))
  g.add(part(tube(0.3, 0.2, 0.42, 12), gold(), [0.08, HEIGHT, 0], [0, 0, Math.PI / 2]), part(ball(0.21), iron(), [0.32, HEIGHT, 0]), part(new THREE.CircleGeometry(0.26, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), [-0.14, HEIGHT, 0], [0, -Math.PI / 2, 0]))
  const sign = lettering('Não olhe para a luz.\nEla não gosta.', 0.86, 0.28, { back: '#f1e6cf', front: '#b23350' })
  sign.position.set(0.1, 0.55, -0.36)
  sign.rotation.y = Math.PI
  g.add(part(box(0.9, 0.32, 0.03), dark(), [0.1, 0.55, -0.34]), sign)

  const [core, halo] = [glow(0.75, 0xfff4cf), glow(0.16)]
  const rays = Array.from({ length: RAYS }, () => {
    const r = moving(g)
    const long = new THREE.Group()
    // One meter of light, stretched to size
    long.add(part(tube(0.035, 0.035, 1, 7).translate(0, 0.5, 0), core, [0, 0, 0], [-Math.PI / 2, 0, 0]), part(tube(0.13, 0.13, 1, 9).translate(0, 0.5, 0), halo, [0, 0, 0], [-Math.PI / 2, 0, 0]))
    const end = part(ball(0.12, 2), glow(0.55), [0, 0, 0])
    r.add(long, end)
    r.visible = false
    return { r, long, end, yaw: 0, far: 0 }
  })
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, time, things }) {
        core.opacity = 0.7 + Math.sin(time * 23) * 0.05
        rays.forEach((ray, i) => {
          const t = things.get(`beam-${i}`)
          if (!t) return void (ray.r.visible = false)
          const [x, z] = [t.x - o.x, t.z - o.z]
          const jump = !ray.r.visible || Math.hypot(ray.r.position.x - x, ray.r.position.z - z) > 1.5
          const rate = jump ? 1 : Math.min(1, dt * 14)
          ray.r.visible = true
          ray.r.position.set(ray.r.position.x + (x - ray.r.position.x) * rate, HEIGHT, ray.r.position.z + (z - ray.r.position.z) * rate)
          ray.yaw += Math.atan2(Math.sin(t.yaw - ray.yaw), Math.cos(t.yaw - ray.yaw)) * rate
          ray.far = ease(ray.far, t.n / 100, rate)
          ray.r.rotation.y = ray.yaw
          ray.long.scale.z = Math.max(0.05, ray.far)
          ray.end.position.z = -ray.far
          ray.end.scale.setScalar(1 + Math.sin(time * 17 + i) * 0.15)
        })
      },
    },
  }
}

/** The mirror ball of the last party, under the trapdoor, waiting for its moment. */
export function hatch(g: THREE.Group, o: Thing): Prop {
  g.add(part(tube(0.3, 0.36, 0.06, 10), dark(), [0, 0.03, 0]), part(tube(0.04, 0.05, 0.9, 6), iron(), [0, 0.48, 0]))
  const roof = STORY - 0.42
  for (const s of [-1, 1]) g.add(part(box(1.3, 0.09, 0.12), gold(), [0, roof, s * 0.6]), part(box(0.12, 0.09, 1.3), gold(), [s * 0.6, roof, 0]))
  for (const [turn, x, z] of [[0, 0, 0.68], [Math.PI, 0, -0.68], [Math.PI / 2, 0.68, 0], [-Math.PI / 2, -0.68, 0]] as const) {
    const sign = lettering('Palco', 0.7, 0.2, { back: '#b23350', front: '#ffffff' })
    sign.position.set(x, roof - 0.16, z)
    sign.rotation.y = turn
    g.add(sign)
  }
  const ball_ = moving(g, 0, HEIGHT, 0)
  const shine = new THREE.MeshLambertMaterial({ color: 0x6f7a9c, emissive: 0xffe2a0, emissiveIntensity: 0.04, flatShading: true })
  ball_.add(part(new THREE.SphereGeometry(0.34, 12, 9), shine))
  for (let i = 0; i < 18; i++) {
    const [a, b] = [i * 2.4, Math.acos(1 - (2 * (i + 0.5)) / 18)]
    ball_.add(part(box(0.09, 0.09, 0.012), i % 3 ? bone() : gold(), [Math.sin(b) * Math.cos(a) * 0.345, Math.cos(b) * 0.345, Math.sin(b) * Math.sin(a) * 0.345], [0, Math.PI / 2 - a, 0]))
  }
  const up = glow(0)
  const shaft = moving(g, 0, (HEIGHT + roof) / 2 + 0.15, 0)
  shaft.add(part(tube(0.5, 0.2, roof - HEIGHT, 12), up))
  let level = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, time, things, done }) {
        level = ease(level, done.has('mirrors') ? 1 : (things.get(o.id)?.n ?? 0) / 100, dt * 9)
        ball_.rotation.y += dt * (0.25 + level * 3)
        shine.emissiveIntensity = 0.04 + level * 0.7
        up.opacity = level * (0.4 + Math.sin(time * 19) * 0.03)
        shaft.visible = level > 0.02
      },
    },
  }
}
