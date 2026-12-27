import * as THREE from 'three'
import { flame } from './furniture'
import { ease, moving } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import { blob, bone, gold, ink, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The melon of the buffet and the drain it has to unclog.

const RADIUS = 0.3 // melonRadius, in server/internal/game/melon.go

export function runawayMelon(g: THREE.Group, o: Thing): Prop {
  const body = moving(g, 0, RADIUS, 0)
  blob(body, 0x4f8f5a, 0, 0, 0, RADIUS, RADIUS, RADIUS, 0.25)
  for (let i = 0; i < 4; i++) body.add(part(new THREE.TorusGeometry(RADIUS, 0.026, 4, 14), paint(0x9fcf5a, 0.3), [0, 0, 0], [0, (i * Math.PI) / 4, 0]))
  body.add(part(tube(0.02, 0.03, 0.12, 5), paint(0x8a5a1c), [0, RADIUS + 0.03, 0], [0.3, 0, 0]))
  for (const s of [-1, 1]) body.add(part(ball(0.085, 2), bone(), [s * 0.12, 0.08, -RADIUS + 0.03]), part(ball(0.038), ink(), [s * 0.12, 0.08, -RADIUS - 0.045]), part(box(0.12, 0.03, 0.03), ink(), [s * 0.12, 0.19, -RADIUS + 0.03], [0, 0, s * 0.35]))
  const axis = new THREE.Vector3()
  const spin = new THREE.Quaternion()
  let [x, z, sunk] = [g.position.x, g.position.z, 0]
  return {
    turn: 0,
    y: 0,
    roams: true,
    gadget: {
      update({ dt, done }) {
        const [dx, dz] = [g.position.x - x, g.position.z - z]
        ;[x, z] = [g.position.x, g.position.z]
        const far = Math.hypot(dx, dz)
        // A jump back to the buffet is not rolling.
        if (far > 0.0005 && far < 0.6) body.quaternion.premultiply(spin.setFromAxisAngle(axis.set(dz / far, 0, -dx / far), far / RADIUS))
        sunk = done.has(o.id) ? Math.min(1, sunk + dt * 0.7) : 0
        body.position.y = RADIUS - sunk * 0.8
        body.visible = sunk < 1
      },
    },
  }
}

export function drain(g: THREE.Group): Prop {
  g.add(part(new THREE.TorusGeometry(0.5, 0.05, 5, 20), gold(), [0, 0.03, 0], [Math.PI / 2, 0, 0]), part(tube(0.48, 0.48, 0.022, 20), paint(color.bone, 0.15), [0, 0.012, 0]), part(tube(0.36, 0.36, 0.026, 18), paint(0x0d0812), [0, 0.014, 0]))
  for (let i = 0; i < 8; i++) g.add(part(ball(0.035), flame, [Math.cos((i * Math.PI) / 4) * 0.62, 0.03, Math.sin((i * Math.PI) / 4) * 0.62]))
  for (const [side, turn] of [[1, 0], [-1, Math.PI]]) {
    const sign = lettering('Ralo (entupido)', 0.8, 0.17, { back: '#23365c', front: '#eab13c' })
    sign.position.set(0, 0.026, side * 0.78)
    sign.rotation.set(-Math.PI / 2, 0, turn)
    g.add(sign)
  }
  // What the drain has been trying to swallow
  const swirl = moving(g, 0, 0.03, 0)
  for (let i = 0; i < 9; i++) swirl.add(part(box(0.09 - i * 0.006, 0.008, 0.03), paint(0x4fc4ac, 0.7), [Math.cos(i * 0.75) * (0.3 - i * 0.03), 0, Math.sin(i * 0.75) * (0.3 - i * 0.03)], [0, -i * 0.75 - Math.PI / 2, 0]))
  let speed = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, done }) {
        speed = ease(speed, done.has('melon') ? 9 : 1.4, dt)
        swirl.rotation.y -= speed * dt
      },
    },
  }
}
