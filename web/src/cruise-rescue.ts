import * as THREE from 'three'
import { waterAt } from './cruise-sea'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { STORY } from './plan'
import { blob, bone, dark, gold, ink, iron, lettering, wood } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The rescue: the searchlight, whoever is in the water, and the life buoy on its rope.
// Everything here is drawn along the axes of the ship, because half of it happens at sea.

const DECK = 2
const REACH = 16 // of the light
const HALF = (9 * Math.PI) / 180 // the same angle as beamHalf, in server/internal/game/rescue.go
const FLOATERS = 7
/** How far to the left of the person the lamp stands, out of the way of the eyes. The buoy hangs on the other side. */
const ASIDE = -0.62

/** From the world to the group of an object on the deck. */
const local = (o: Thing, x: number, y: number, z: number) => new THREE.Vector3(x - o.x, y - DECK * STORY, z - o.z)

function ring(g: THREE.Object3D, r = 0.3) {
  for (let i = 0; i < 8; i++) g.add(part(new THREE.TorusGeometry(r, r * 0.3, 6, 4, Math.PI / 4), paint(i % 2 ? 0xe9e4ee : 0xe0533d, 0.4), [0, 0, 0], [0, 0, (i * Math.PI) / 4]))
}

/** The training doll. It has been waving since the last drill. */
function dummy(g: THREE.Group) {
  const orange = () => paint(0xf07a2c, 0.6)
  g.add(part(tube(0.26, 0.3, 0.7, 8), orange(), [0, 0.05, 0]), part(ball(0.23, 2), paint(0xf1d9b0, 0.5), [0, 0.62, 0]), part(tube(0.24, 0.2, 0.09, 9), orange(), [0, 0.79, 0]))
  for (const s of [-1, 1]) {
    const arm = moving(g, s * 0.27, 0.32, 0)
    arm.name = 'arm'
    arm.rotation.z = s * -0.5
    arm.add(part(tube(0.07, 0.085, 0.62, 6), orange(), [0, 0.3, 0]), part(ball(0.1), paint(0xf1d9b0, 0.5), [0, 0.64, 0]))
    for (const r of [-0.7, 0.7]) g.add(part(box(0.11, 0.025, 0.02), ink(), [s * 0.085, 0.65, 0.215], [0, 0, r])) // eyes sewn in a cross
  }
  g.add(part(box(0.14, 0.02, 0.02), ink(), [0, 0.53, 0.22]))
  const tag = lettering('TREINO', 0.36, 0.13, { back: '#ffffff', front: '#b23350' })
  tag.position.set(0, 0.14, 0.3)
  g.add(tag)
}

/** She swims here every night, and has the cap to prove it. */
function swimmer(g: THREE.Group) {
  const skin = () => paint(0xe9b98f, 0.5)
  g.add(part(ball(0.24, 2), skin(), [0, 0.28, 0]), part(tube(0.2, 0.28, 0.3, 8), paint(0x7a4a9c, 0.4), [0, 0, 0]))
  blob(g, 0xe79ab0, 0, 0.4, -0.02, 0.26, 0.2, 0.26, 0.6)
  for (let i = 0; i < 7; i++) blob(g, [0xffffff, 0xf2c230, 0x4fc4ac][i % 3], Math.cos(i * 0.9) * 0.2, 0.52 + (i % 2) * 0.05, Math.sin(i * 0.9) * 0.2, 0.07, 0.05, 0.07, 0.7)
  for (const s of [-1, 1]) {
    g.add(part(tube(0.085, 0.085, 0.05, 9), paint(0x3f6ea0, 0.6), [s * 0.1, 0.32, 0.21], [Math.PI / 2, 0, 0]))
    const arm = moving(g, s * 0.25, 0.1, 0)
    arm.name = 'arm'
    arm.rotation.z = s * -1.1
    arm.add(part(tube(0.06, 0.07, 0.6, 6), skin(), [0, 0.28, 0]))
  }
  g.add(part(box(0.1, 0.03, 0.02), paint(0xb23350, 0.5), [0, 0.2, 0.23]))
}

/** The mermaid of the eleven o'clock show, rehearsing. */
function mermaid(g: THREE.Group) {
  const skin = () => paint(0xc98f63, 0.5)
  g.add(part(ball(0.22, 2), skin(), [0, 0.62, 0]), part(tube(0.17, 0.22, 0.5, 8), skin(), [0, 0.2, 0]))
  blob(g, 0xd9437a, 0, 0.7, -0.08, 0.28, 0.24, 0.24, 0.6)
  for (const s of [-1, 1]) {
    blob(g, 0xd9437a, s * 0.24, 0.36, -0.06, 0.1, 0.36, 0.12, 0.6)
    blob(g, 0xf2c230, s * 0.09, 0.27, 0.17, 0.09, 0.08, 0.06, 0.6)
    g.add(part(ball(0.035), ink(), [s * 0.08, 0.65, 0.2]))
  }
  const tail = moving(g, 0, -0.1, -0.7)
  tail.name = 'arm'
  tail.add(part(tube(0.1, 0.17, 0.5, 7), paint(0x2f9c7a, 0.5), [0, 0.2, 0], [-0.4, 0, 0]))
  for (const s of [-1, 1]) tail.add(part(new THREE.ConeGeometry(0.13, 0.42, 5), paint(0x4fc4ac, 0.6), [s * 0.15, 0.5, -0.08], [0, 0, s * 2.1]))
  g.add(part(tube(0.025, 0.025, 0.3, 6), iron(), [0.2, 0.42, 0.24], [0.7, 0, 0.5]), part(ball(0.065), gold(), [0.1, 0.55, 0.32])) // the microphone
}

/** Three days without a bite. */
function fisherman(g: THREE.Group) {
  const raft = part(new THREE.TorusGeometry(0.62, 0.2, 7, 12), paint(0xf2c230, 0.45), [0, 0, 0], [Math.PI / 2, 0, 0])
  g.add(raft, part(tube(0.24, 0.3, 0.6, 8), paint(0x3f6f5a, 0.4), [0, 0.35, 0]), part(ball(0.21, 2), paint(0xe9b98f, 0.5), [0, 0.8, 0]))
  g.add(part(tube(0.36, 0.38, 0.04, 11), paint(0xc79257, 0.4), [0, 0.93, 0]), part(tube(0.17, 0.21, 0.18, 9), paint(0xc79257, 0.4), [0, 1.03, 0]))
  blob(g, 0xe9e4ee, 0, 0.7, 0.12, 0.2, 0.17, 0.13, 0.5)
  for (const s of [-1, 1]) g.add(part(ball(0.03), ink(), [s * 0.08, 0.84, 0.19]))
  const rod = moving(g, 0.25, 0.45, 0.2)
  rod.name = 'arm'
  rod.rotation.x = 0.9
  rod.add(part(tube(0.012, 0.025, 1.5, 5), wood(), [0, 0.7, 0]), part(tube(0.004, 0.004, 0.9, 3), bone(), [0, 1.2, 0.35], [-0.9, 0, 0]))
}

const cast = [dummy, swimmer, mermaid, fisherman]

/** The light, the wedge it opens in the dark and who shows up in it. */
export function searchlight(g: THREE.Group, o: Thing): Prop {
  g.add(part(tube(0.2, 0.26, 0.1, 9), dark(), [ASIDE, 0.05, 0]), part(tube(0.05, 0.07, 1.1, 7), iron(), [ASIDE, 0.6, 0]))
  const head = moving(g, ASIDE, 1.38, 0)
  head.add(part(tube(0.24, 0.17, 0.42, 11), gold(), [0, 0, 0.02], [-Math.PI / 2, 0, 0]), part(ball(0.17), iron(), [0, 0, 0.22]))
  for (const s of [-1, 1]) head.add(part(box(0.04, 0.44, 0.08), iron(), [s * 0.27, -0.12, 0]), part(tube(0.022, 0.022, 0.22, 5), dark(), [s * 0.2, 0, 0.34], [Math.PI / 2, 0, 0]))
  const lens = new THREE.MeshBasicMaterial({ color: 0x5a5648 })
  head.add(part(new THREE.CircleGeometry(0.21, 14), lens, [0, 0, -0.2], [0, Math.PI, 0]))
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  const beam = moving(g, ASIDE, 1.38, 0)
  const cone = part(new THREE.ConeGeometry(Math.tan(HALF) * REACH, REACH, 18, 1, true).translate(0, -REACH / 2, 0), glow, [0, 0, 0], [Math.PI / 2, 0, 0])
  const tilt = new THREE.Group()
  tilt.rotation.x = -0.12 // down to the water
  tilt.add(cone)
  beam.add(tilt)
  // The stain of light on the water
  const pool = part(new THREE.CircleGeometry(1, 20), glow, [0, 0, 0], [-Math.PI / 2, 0, 0])
  const stain = moving(g)
  stain.add(pool)

  const afloat = Array.from({ length: FLOATERS }, (_, i) => ({ id: `afloat-${i}`, holder: moving(g), looks: new Map<number, THREE.Group>(), shown: 0, seen: -9 }))
  let [yaw, level] = [0, 0]
  return {
    turn: 0,
    y: 0,
    gadget: {
      update({ dt, time, things }) {
        const s = things.get(o.id)
        level = ease(level, s?.n ? 1 : 0, dt * 8)
        if (s) yaw += Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw)) * Math.min(1, dt * 16)
        beam.visible = stain.visible = level > 0.02
        glow.opacity = level * (0.13 + Math.sin(time * 31) * 0.006)
        lens.color.setHex(level > 0.5 ? 0xfff6d8 : 0x5a5648)
        const far = 8.6
        const [x, z] = [o.x - Math.sin(yaw) * far, o.z - Math.cos(yaw) * far]
        stain.position.copy(local(o, x, waterAt(x, z) + 0.45, z))
        stain.rotation.y = yaw
        // The lamp is not where the person is, so it turns a bit more to light the same place.
        head.rotation.y = beam.rotation.y = Math.atan2(ASIDE - stain.position.x, -stain.position.z)
        stain.scale.set(1.5, 1, 6)
        for (const f of afloat) {
          const t = things.get(f.id)
          if (t) f.seen = time
          const visible = time - f.seen < 0.25
          if (visible && !f.shown && t) f.holder.position.copy(local(o, t.x, 0, t.z))
          f.shown = visible ? Math.min(1, f.shown + dt * 5) : Math.max(0, f.shown - dt * 5)
          f.holder.visible = f.shown > 0
          if (!f.holder.visible) continue
          if (t) {
            if (!f.looks.has(t.n)) {
              const look = new THREE.Group()
              cast[t.n]?.(look)
              look.scale.setScalar(1.25)
              f.looks.set(t.n, look)
              f.holder.add(look)
            }
            for (const [n, look] of f.looks) look.visible = n === t.n
            f.holder.position.x = ease(f.holder.position.x, t.x - o.x, dt * 6)
            f.holder.position.z = ease(f.holder.position.z, t.z - o.z, dt * 6)
          }
          const [wx, wz] = [f.holder.position.x + o.x, f.holder.position.z + o.z]
          f.holder.position.y = local(o, 0, waterAt(wx, wz), 0).y + 0.25 - (1 - f.shown) * 1.4
          f.holder.rotation.set(Math.sin(time * 1.3 + wx) * 0.12, 0, Math.sin(time * 1.7 + wz) * 0.16)
          f.holder.traverse((a) => a.name === 'arm' && (a.rotation.x = Math.sin(time * 7 + a.position.x * 9) * 0.45))
        }
      },
    },
  }
}

/** The rack with the only buoy on board, the rope, and the doll that comes back with it. */
export function launcher(g: THREE.Group, o: Thing): Prop {
  const side = -ASIDE * 1.35
  // Lower than the rail, so that nothing stands between the eyes and who is waiting for the buoy.
  g.add(part(box(0.1, 0.84, 0.1), wood(), [side, 0.42, -0.12]), part(box(0.8, 0.1, 0.1), wood(), [side, 0.84, -0.12]), part(tube(0.17, 0.17, 0.3, 10), paint(0xc79257), [side + 0.5, 0.2, -0.05], [0, 0, Math.PI / 2]))
  for (const x of [0.33, 0.67]) g.add(part(tube(0.24, 0.24, 0.03, 10), dark(), [side + x, 0.24, -0.05], [0, 0, Math.PI / 2]))
  const sign = lettering('Só para emergências.\nOu para matar o tempo.', 0.9, 0.24, { back: '#e9e4ee', front: '#b23350' })
  sign.position.set(side, 0.98, 0.02)
  sign.rotation.x = -0.9
  g.add(part(box(0.96, 0.3, 0.03), dark(), [side, 0.965, 0.005], [-0.9, 0, 0]), sign)
  const hung = moving(g, side, 0.46, 0)
  ring(hung)
  const out = moving(g)
  const body = new THREE.Group()
  ring(body, 0.42)
  body.rotation.x = Math.PI / 2
  const saved = new THREE.Group()
  dummy(saved)
  out.add(body, saved)
  const rope = moving(g)
  const line = part(tube(0.014, 0.014, 1, 4), paint(0xf1e6cf, 0.5))
  rope.add(line)
  const hand = new THREE.Vector3(0, 1.1, -0.2)
  const up = new THREE.Vector3(0, 1, 0)
  const from = new THREE.Vector3()
  let [stage, clock, towing] = [0, 0, false]
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => (towing = true),
      update({ dt, time, things }) {
        const rack = things.get(o.id)
        const t = things.get('life-buoy')
        const force = rack && rack.n < 101 ? rack.n / 100 : 0
        hung.visible = !t
        hung.position.set(side, 0.46 + force * 0.12, force * 0.2)
        hung.rotation.set(-force * 0.9, 0, force ? Math.sin(time * 40) * 0.05 * force : Math.sin(time * 1.2) * 0.05)
        out.visible = rope.visible = !!t
        if (!t) {
          stage = 0
          towing = false
          return
        }
        if (t.n !== stage) {
          stage = t.n
          clock = 0
          from.copy(out.position)
        }
        clock += dt
        const onDeck = t.z > -0.4
        const goal = local(o, t.x, onDeck ? DECK * STORY + 0.1 : waterAt(t.x, t.z) + 0.12, t.z)
        if (stage === 2) {
          const k = Math.min(1, clock / 0.9)
          out.position.lerpVectors(hand, goal, k)
          out.position.y += Math.sin(k * Math.PI) * 2.2
          out.rotation.y = clock * 9
        } else if (stage === 3) {
          out.position.copy(goal)
        } else {
          const k = Math.min(1, clock / 1.15)
          out.position.lerpVectors(from, hand, k * k * (3 - 2 * k))
          out.position.y += Math.sin(k * Math.PI) * 0.9
        }
        saved.visible = towing && stage === 4
        line.scale.y = Math.max(0.01, out.position.distanceTo(hand))
        rope.position.lerpVectors(hand, out.position, 0.5)
        rope.quaternion.setFromUnitVectors(up, out.position.clone().sub(hand).normalize())
      },
    },
  }
}
