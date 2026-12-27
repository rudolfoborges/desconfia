import * as THREE from 'three'
import { ease, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, dark, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { Thing } from './types'

// The diva: she sings with her back to the salon, holds a note before she turns, and stares at whoever moves.

export const LINE = 18.6 // startLine, in server/internal/game/statue.go
const [SINGING, WARNING, WATCHING, GONE] = [0, 1, 2, 3]
const SALON = Math.PI / 2 // facing the salon, to the stern

const skin = () => paint(0xe9b98f, 0.4)
const gown = () => paint(0xb23350, 0.35)

function microphone(g: THREE.Object3D, x: number, y: number, z: number, tilt = 0) {
  g.add(part(tube(0.022, 0.03, 0.24, 6), iron(), [x, y, z], [tilt, 0, 0]), part(ball(0.055), gold(), [x, y + Math.cos(tilt) * 0.15, z + Math.sin(tilt) * 0.15]))
}

/** The horns are not from any opera. She asked for them. */
function body(g: THREE.Group) {
  g.add(part(tube(0.24, 0.78, 1.15, 12), gown(), [0, 0.58, 0]), part(tube(0.8, 0.84, 0.09, 12), gold(), [0, 0.05, 0]))
  for (let i = 0; i < 14; i++) g.add(part(ball(0.035, 0), gold(), [Math.cos(i * 2.4) * (0.76 - i * 0.034), 0.14 + i * 0.07, Math.sin(i * 2.4) * (0.76 - i * 0.034)]))
  blob(g, 0xb23350, 0, 1.28, 0.04, 0.33, 0.24, 0.27, 0.35)
  g.add(part(tube(0.09, 0.11, 0.14, 7), skin(), [0, 1.5, 0]), part(new THREE.TorusGeometry(0.13, 0.035, 5, 10), bone(), [0, 1.44, 0.02], [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 7; i++) blob(g, 0x7a4a9c, Math.cos(i * 0.9 + 1.9) * 0.36, 1.36 + (i % 2) * 0.05, Math.sin(i * 0.9 + 1.9) * 0.24, 0.12, 0.1, 0.12, 0.4) // the feather boa
}

function face(head: THREE.Group) {
  head.add(part(ball(0.23, 2), skin(), [0, 0, 0]))
  for (const s of [-1, 1]) {
    blob(head, 0xf2c230, s * 0.21, -0.04, -0.04, 0.1, 0.27, 0.12, 0.45) // the braids
    blob(head, 0xf2c230, s * 0.25, -0.32, 0.02, 0.07, 0.16, 0.08, 0.45)
    head.add(part(ball(0.055), paint(0xe79ab0, 0.4), [s * 0.14, -0.06, 0.17]))
    head.add(part(new THREE.ConeGeometry(0.06, 0.34, 7), bone(), [s * 0.27, 0.27, 0], [0, 0, s * -0.65]))
  }
  blob(head, 0xf2c230, 0, 0.1, -0.06, 0.24, 0.17, 0.23, 0.45)
  blob(head, 0xf2c230, 0, -0.07, -0.1, 0.225, 0.24, 0.17, 0.45)
  head.add(part(tube(0.12, 0.245, 0.16, 10), gold(), [0, 0.2, 0]), part(tube(0.25, 0.25, 0.05, 10), iron(), [0, 0.12, 0]))
}

/** Where people come from. Whoever is behind it can scratch their nose. */
function startingLine(g: THREE.Object3D, o: Thing) {
  for (let i = 0; i < 17; i++) for (const k of [0, 1]) g.add(part(box(0.2, 0.008, 0.4), paint((i + k) % 2 ? 0xf1e6cf : 0x20141f, 0.2), [LINE + 0.1 + k * 0.2 - o.x, 0.008, 0.45 + i * 0.4 - o.z]))
  for (const [z, turn] of [[0.9, -Math.PI / 2], [6.2, -Math.PI / 2]] as const) {
    const sign = lettering('Saiam daqui.\nNão se mexam.', 1, 0.36, { back: '#23365c', front: '#eab13c' })
    sign.position.set(LINE + 0.75 - o.x, 0.012, z - o.z)
    sign.rotation.set(-Math.PI / 2, 0, turn)
    g.add(sign)
  }
}

export function diva(g: THREE.Group, o: Thing): Prop {
  const all = moving(g)
  body(all as THREE.Group)
  const head = moving(all, 0, 1.76, 0.02)
  face(head)
  const eyes = [-1, 1].map((s) => {
    const eye = moving(head, s * 0.088, 0.02, 0.2)
    eye.add(part(ball(0.058, 2), bone(), [0, 0, 0]), part(ball(0.027), ink(), [0, 0, 0.045]))
    const lid = moving(eye, 0, 0.034, -0.004)
    lid.add(part(ball(0.061, 2), paint(0x7a4a9c, 0.4)))
    return { eye, lid }
  })
  const mouth = moving(head, 0, -0.115, 0.2)
  mouth.add(part(ball(0.06, 2), paint(0x7a1830, 0.2), [0, 0, 0]), part(new THREE.TorusGeometry(0.058, 0.018, 5, 10), paint(0xd9324a, 0.5), [0, 0, 0.02]))
  const arms = [-1, 1].map((s) => {
    const arm = moving(all, s * 0.3, 1.36, 0.06)
    arm.add(part(tube(0.055, 0.075, 0.5, 7), skin(), [0, -0.24, 0]), part(ball(0.065), skin(), [0, -0.5, 0]), part(tube(0.09, 0.075, 0.12, 7), bone(), [0, -0.42, 0]))
    return arm
  })
  const held = moving(arms[1], 0, -0.55, 0.06)
  microphone(held, 0, 0, 0, 1.2)

  // What everybody has to read from far away
  const notes = Array.from({ length: 5 }, (_, i) => {
    const n = moving(g)
    const tint = paint([0xeab13c, 0x4fc4ac, 0xe79ab0][i % 3], 0.9)
    n.add(part(ball(0.085), tint, [0, 0, 0]), part(box(0.022, 0.34, 0.022), tint, [0.07, 0.17, 0]), part(box(0.15, 0.045, 0.022), tint, [0.13, 0.33, 0], [0, 0, -0.4]))
    return n
  })
  const alarm = moving(g, 0, 2.55, 0)
  const red = paint(0xff5038, 1)
  alarm.add(part(tube(0.09, 0.05, 0.3, 7), red, [0, 0.08, 0]), part(ball(0.065), red, [0, -0.17, 0]))
  // Her eyes sweep the floor of the salon.
  const stare = moving(g, 0, 0, 0)
  const beam = new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  stare.add(part(new THREE.CircleGeometry(LINE - o.x, 24, -0.36, 0.72), beam, [0, 0.03, 0], [-Math.PI / 2, 0, 0]))
  const lines = moving(g)
  startingLine(lines, o)
  const quit = moving(g, 0.95, 0, -0.3)
  const sign = lettering('Ensaio cancelado.\nFalta o microfone.\nSobra talento.', 0.86, 0.5, { back: '#f1e6cf', front: '#b23350' })
  sign.position.set(0.035, 0.95, 0)
  sign.rotation.y = SALON
  quit.add(part(box(0.05, 0.6, 0.96), dark(), [0, 0.95, 0]), part(tube(0.03, 0.03, 0.7, 5), dark(), [0, 0.35, 0]), part(tube(0.2, 0.24, 0.05, 8), dark(), [0, 0.03, 0]), sign)

  let [turn, open, hurt] = [-SALON, 0, 0]
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => void (hurt = 1.2),
      update({ dt, time, things, done }) {
        const mood = done.has('statue') ? GONE : (things.get(o.id)?.n ?? SINGING)
        const watching = mood === WATCHING
        hurt = Math.max(0, hurt - dt)
        turn = ease(turn, watching || hurt > 0 ? SALON : mood === GONE ? -SALON * 0.35 : -SALON, dt * 14)
        all.rotation.y = turn
        const singing = mood === SINGING || hurt > 0
        // The held note shakes her from the horns down.
        all.position.x = mood === WARNING ? Math.sin(time * 60) * 0.012 : 0
        all.rotation.z = singing ? Math.sin(time * 2.4) * 0.05 : 0
        open = ease(open, hurt > 0 ? 2.3 : mood === WARNING ? 1.7 : singing ? 0.75 + Math.abs(Math.sin(time * 5.3)) * 0.8 : 0.35, dt * 18)
        mouth.scale.set(0.75 + open * 0.3, open, 1)
        head.rotation.x = mood === WARNING || hurt > 0 ? -0.35 : mood === GONE ? 0.32 : Math.sin(time * 2.4) * 0.08
        for (const { eye, lid } of eyes) {
          eye.scale.setScalar(watching ? 1.5 + Math.sin(time * 9) * 0.05 : 1)
          lid.visible = !watching
          lid.position.y = mood === GONE ? 0.012 : 0.034
        }
        arms.forEach((a, i) => {
          const side = i ? 1 : -1
          const up = mood === GONE ? 0.9 : watching ? 1.1 : 1.9
          a.rotation.set(i ? -up : watching ? 0.2 : -0.7 - Math.sin(time * 2.4) * 0.3, 0, side * (mood === GONE ? -0.75 : watching ? 0.35 : i ? -0.35 : 0.9))
        })
        held.visible = mood !== GONE
        alarm.visible = mood === WARNING
        alarm.scale.setScalar(1 + Math.sin(time * 24) * 0.12)
        alarm.rotation.y = time * 5
        notes.forEach((n, i) => {
          const t = (time * 0.42 + i / 5) % 1
          n.visible = mood === SINGING
          n.position.set(-0.55 + Math.sin(i * 2.1 + t * 4) * 0.5, 1.75 + t * 0.85, Math.cos(i * 1.7 + t * 3) * 0.75)
          n.rotation.y = SALON + Math.sin(time * 2 + i) * 0.4
          n.scale.setScalar(Math.sin(t * Math.PI))
        })
        beam.opacity = ease(beam.opacity, watching ? 0.2 + Math.sin(time * 8) * 0.04 : 0, dt * 12)
        stare.visible = beam.opacity > 0.01
        stare.rotation.y = Math.sin(time * 1.6) * 0.2
        quit.visible = mood === GONE
        lines.visible = mood !== GONE
      },
    },
  }
}
