import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { dark, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The crane of the hold, its four levers and the hatch. The rules are in server/internal/game/crane.go.

const RAILS = [17.55, 22.65]
const HIGH = 2.92 // of the rails
const CLAW = 2.3 // where the claw travels: a cheese passes over the crates
const [WIDE, THICK] = [0.42, 0.34] // of the giant cheese

/** Where each lever takes the hook, on the floor plan. */
export const ways: Record<string, [number, number]> = { 'crane-w': [-1, 0], 'crane-e': [1, 0], 'crane-n': [0, 1], 'crane-s': [0, -1] }
const tints: Record<string, number> = { 'crane-w': 0xe0533d, 'crane-e': 0x4fc4ac, 'crane-n': 0xeab13c, 'crane-s': 0x8c9dff }

function cheese(g: THREE.Object3D) {
  const rind = () => paint(0xf2c14a, 0.3)
  g.add(part(tube(WIDE, WIDE, THICK, 18), rind(), [0, THICK / 2, 0]), part(tube(WIDE + 0.008, WIDE + 0.008, 0.07, 18), paint(0xc2452f, 0.2), [0, THICK / 2, 0]))
  const holes = () => paint(0xc98a24, 0.15)
  for (const [x, z, r] of [[-0.2, 0.1, 0.07], [0.1, 0.22, 0.05], [0.22, -0.08, 0.075], [-0.08, -0.24, 0.055]]) g.add(part(tube(r, r, 0.012, 9), holes(), [x, THICK, z]))
  for (let i = 0; i < 5; i++) g.add(part(ball(0.05), holes(), [Math.sin(i * 1.3) * (WIDE - 0.015), i % 2 ? 0.07 : 0.27, Math.cos(i * 1.3) * (WIDE - 0.015)]))
  // The hat makes it a gentleman.
  g.add(part(tube(0.17, 0.17, 0.018, 12), ink(), [0, THICK + 0.01, 0]), part(tube(0.11, 0.12, 0.17, 12), ink(), [0, THICK + 0.1, 0]), part(tube(0.123, 0.123, 0.04, 12), paint(0xb23350, 0.3), [0, THICK + 0.05, 0]))
}

function lever(g: THREE.Group, o: Thing): Prop {
  const turn = o.x < 20 ? Math.PI / 2 : -Math.PI / 2
  const tint = tints[o.id]
  g.add(part(box(0.36, 0.86, 0.3), iron(), [0, 0.43, -0.02]), part(box(0.42, 0.06, 0.36), paint(tint, 0.25), [0, 0.89, -0.02]))
  // The arrow lies almost flat, so it points to where the hook really goes.
  const [dx, dz] = ways[o.id]
  const stand = new THREE.Group()
  stand.position.set(0, 1.36, 0.05)
  stand.rotation.x = 1.1 // leans to who reads it
  g.add(stand)
  const plate = new THREE.Group()
  plate.scale.setScalar(1.15)
  plate.rotation.y = Math.atan2(dx, dz) - turn
  const card = () => paint(tint, 0.55)
  plate.add(part(box(0.09, 0.03, 0.26), card(), [0, 0, -0.06]), part(new THREE.ConeGeometry(0.15, 0.2, 3), card(), [0, 0, 0.14], [Math.PI / 2, 0, 0]))
  plate.children[1].scale.set(1, 1, 0.2)
  stand.add(plate, part(tube(0.24, 0.24, 0.02, 16), ink(), [0, -0.03, 0]))
  g.add(part(tube(0.015, 0.015, 0.5, 5), iron(), [0, 1.12, 0]))
  const stick = moving(g, 0, 0.9, 0.1)
  stick.add(part(tube(0.02, 0.026, 0.32, 6), dark(), [0, 0.16, 0]), part(ball(0.06), paint(tint, 0.4), [0, 0.34, 0]))
  let pull = 0
  return {
    turn,
    y: 0,
    gadget: {
      update({ dt, things }) {
        pull = ease(pull, things.get(o.id)?.n ? 1 : 0, dt * 14)
        stick.rotation.x = 0.1 + pull * 0.75
      },
    },
  }
}

function claw(g: THREE.Group, o: Thing): Prop {
  // The button, on the crate
  g.add(part(box(0.44, 0.5, 0.16), paint(0xeab13c, 0.2), [0, 1.16, 0]), part(tube(0.13, 0.13, 0.05, 12), iron(), [0, 1.2, -0.09], [Math.PI / 2, 0, 0]))
  const plate = lettering('Garra', 0.34, 0.11, { back: '#23365c', front: '#ffffff' })
  plate.position.set(0, 1.0, -0.085)
  plate.rotation.y = Math.PI
  g.add(plate)
  const knob = moving(g, 0, 1.2, -0.13)
  knob.add(part(tube(0.095, 0.105, 0.06, 12), paint(0xe0533d, 0.5), [0, 0, 0], [Math.PI / 2, 0, 0]))

  // From here on, everything is in the coordinates of the ship.
  const hold = new THREE.Group()
  hold.position.set(-o.x, 0, -o.z)
  g.add(hold)
  for (const x of RAILS) {
    hold.add(part(box(0.1, 0.16, 11.2), paint(0xeab13c, 0.15), [x, HIGH, 6]))
    for (const z of [0.5, 11.5]) hold.add(part(box(0.18, 0.24, 0.1), ink(), [x, HIGH, z]))
  }
  const bridge = moving(hold, (RAILS[0] + RAILS[1]) / 2, HIGH - 0.13, 8.8)
  bridge.add(part(box(RAILS[1] - RAILS[0] + 0.2, 0.13, 0.15), iron()))
  for (let i = 0; i < 6; i++) bridge.add(part(box(0.36, 0.135, 0.155), i % 2 ? ink() : gold(), [-2.2 + i * 0.88, 0, 0]))
  const trolley = moving(hold, 20.2, HIGH - 0.2, 8.8)
  trolley.add(part(box(0.44, 0.2, 0.36), paint(0xc2452f, 0.2)), part(tube(0.08, 0.08, 0.42, 9), iron(), [0, -0.05, 0], [0, 0, Math.PI / 2]))
  const lamp = moving(trolley, 0.16, 0.16, 0)
  lamp.add(part(ball(0.05), paint(0xffc45c, 0.9)))
  const rope = moving(hold)
  rope.add(part(tube(0.016, 0.016, 1, 5), paint(0x20141f), [0, -0.5, 0]))
  const hand = moving(hold)
  hand.add(part(tube(0.12, 0.16, 0.16, 8), iron(), [0, 0.02, 0]), part(tube(0.05, 0.05, 0.1, 8), gold(), [0, 0.14, 0]))
  const fingers = Array.from({ length: 4 }, (_, i) => {
    const arm = new THREE.Group()
    arm.userData.moves = true
    arm.rotation.y = (i * Math.PI) / 2 + Math.PI / 4
    hand.add(arm)
    const f = moving(arm, 0, -0.03, 0.12)
    f.add(part(box(0.06, 0.05, 0.28), gold(), [0, 0, 0.13]), part(box(0.06, 0.34, 0.05), gold(), [0, -0.16, 0.26]), part(box(0.06, 0.05, 0.12), gold(), [0, -0.32, 0.21]))
    return f
  })
  // A red mark shows on the floor what is right under the claw.
  const glow = new THREE.MeshBasicMaterial({ color: 0xff5038, transparent: true, opacity: 0.75, depthWrite: false })
  const mark = moving(hold)
  mark.add(part(new THREE.RingGeometry(0.34, 0.42, 24), glow, [0, 0, 0], [-Math.PI / 2, 0, 0]), part(new THREE.CircleGeometry(0.05, 10), glow, [0, 0, 0], [-Math.PI / 2, 0, 0]))
  const wheels = [0, 1].map(() => {
    const spot = moving(hold)
    const body = moving(spot, 0, 0, 0)
    cheese(body)
    spot.visible = false
    return { spot, body, x: 0, y: 0, z: 0, vy: 0, roll: 0, on: false }
  })
  const under = (x: number, z: number) => (x > 18.5 && x < 20.3 && z > 6.1 && z < 7.9 ? 1.62 : x > 20.5 && x < 21.9 && z > 9.5 && z < 10.9 ? 1.22 : 0.02)

  let [dive, count, open] = [9, 0, 1]
  const place = { bx: 20.2, bz: 8.8, x: 20.2, z: 8.8 }
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => void (dive = 0),
      update({ dt, time, things, done }) {
        const [top, hook] = [things.get('trolley'), things.get('hook')]
        const live = done.has('scent') && !done.has('crane')
        const rate = Math.min(1, dt * 13)
        if (top && hook) {
          place.bx += (top.x - place.bx) * rate
          place.bz += (top.z - place.bz) * rate
          place.x += (hook.x - place.x) * rate
          place.z += (hook.z - place.z) * rate
        }
        dive += dt
        knob.position.z = dive < 0.25 ? -0.105 : -0.13
        bridge.position.z = place.bz
        trolley.position.set(place.bx, HIGH - 0.2, place.bz)
        lamp.visible = live && Math.sin(time * 5) > -0.2
        const floor = under(place.x, place.z)
        const low = floor + THICK + 0.24
        const down = dive < 0.9 ? Math.sin((dive / 0.9) * Math.PI) ** 0.7 : 0
        const y = CLAW + (low - CLAW) * down
        hand.position.set(place.x, y, place.z)
        const [dx, dz, dy] = [place.x - place.bx, place.z - place.bz, HIGH - 0.25 - y]
        hand.rotation.set(-Math.atan2(dz, dy), 0, Math.atan2(dx, dy))
        rope.position.set(place.bx, HIGH - 0.25, place.bz)
        rope.rotation.copy(hand.rotation)
        rope.scale.y = Math.max(0.1, Math.hypot(dx, dy, dz) - 0.16)
        const carrying = !!hook?.n
        open = ease(open, carrying || (dive > 0.4 && dive < 0.8) ? 0 : 1, dt * 12)
        for (const f of fingers) f.rotation.x = -open * 0.75 + 0.08
        mark.position.set(place.x, floor, place.z)
        mark.visible = live
        glow.color.setHex(carrying ? 0x4fe08a : 0xff5038)

        const now = [0, 1].filter((i) => things.has(`wheel-${i}`)).length
        const fewer = now < count
        count = now
        wheels.forEach((w, i) => {
          const t = things.get(`wheel-${i}`)
          w.spot.visible = !!t
          if (!t) return void (w.on = false)
          if (!w.on || fewer) Object.assign(w, { on: true, x: t.x, z: t.z, y: t.n ? y - 0.56 : 0, vy: 0 })
          if (t.n) {
            // The hook has it from the first moment: it only leaves the floor when the claw gets there.
            w.x += (place.x - w.x) * rate
            w.z += (place.z - w.z) * rate
            w.y = dive < 0.45 ? w.y : Math.max(floor - 0.02, y - THICK - 0.2)
            w.vy = 0
            w.body.rotation.set(hand.rotation.x, 0, hand.rotation.z)
            w.roll = 0
          } else {
            const [ex, ez] = [t.x - w.x, t.z - w.z]
            const far = Math.hypot(ex, ez)
            const step = Math.min(far, 4.6 * dt)
            if (far > 0.01) {
              w.x += (ex / far) * step
              w.z += (ez / far) * step
            }
            w.vy -= 14 * dt
            w.y = Math.max(0, w.y + w.vy * dt)
            if (!w.y) w.vy = Math.abs(w.vy) > 1.5 ? Math.abs(w.vy) * 0.3 : 0
            // It goes up on its edge to roll, and lies down when it stops.
            w.roll = ease(w.roll, far > 0.25 ? 1 : 0, dt * 9)
            w.body.rotation.set(0, 0, (w.roll * Math.PI) / 2)
            if (w.roll > 0.03) {
              w.spot.rotation.y = Math.atan2(ex, ez)
              w.body.rotation.x += time * 11 * w.roll
            }
          }
          w.spot.position.set(w.x, w.y + w.roll * WIDE, w.z)
        })
      },
    },
  }
}

export function crane(g: THREE.Group, o: Thing): Prop {
  return o.id === 'crane-grab' ? claw(g, o) : lever(g, o)
}

/** Everything the ship wants to forget goes out through here. */
export function chute(g: THREE.Group): Prop {
  g.add(part(tube(0.62, 0.62, 0.012, 20), ink(), [0, 0.012, 0]))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    g.add(part(box(0.36, 0.05, 0.15), i % 2 ? ink() : gold(), [Math.sin(a) * 0.68, 0.028, Math.cos(a) * 0.68], [0, a, 0]))
  }
  const sign = lettering('Queijo aqui.\nPessoas, não.', 0.8, 0.3, { back: '#b23350', front: '#ffffff' })
  sign.position.set(0, 1.1, 0.86)
  sign.rotation.y = Math.PI
  g.add(sign, part(box(0.86, 0.36, 0.03), dark(), [0, 1.1, 0.88]), part(tube(0.025, 0.025, 0.95, 5), iron(), [0, 0.48, 0.9]))
  const lamp = new THREE.MeshLambertMaterial({ color: 0x2a4a35, emissive: 0x4fe08a, emissiveIntensity: 0 })
  g.add(part(ball(0.06), lamp, [0, 1.36, 0.88]))
  const load = moving(g)
  cheese(load)
  let fall = 9
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => void (fall = 0),
      update({ dt, time, things }) {
        fall += dt
        load.visible = fall < 0.75
        load.position.y = 1.6 - fall * fall * 7
        load.rotation.set(fall * 1.5, 0, fall * 0.8)
        lamp.emissiveIntensity = things.get('hook')?.n ? 0.6 + Math.sin(time * 8) * 0.4 : 0
      },
    },
  }
}

