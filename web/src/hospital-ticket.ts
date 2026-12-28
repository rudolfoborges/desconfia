import * as THREE from 'three'
import { alone, ease, moving, type Mood } from './gadgets'
import { NECK, nod, skeleton } from './hospital-furniture'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'
import type { ThingState } from './types'

// The queue: the machine that gives the tickets, the counter and the skeletons who have been in the line since 1994. The rules
// are in queue.go, and nobody but the holder is told the number of a ticket.

type Pieces = Map<string, ThingState>

/** The same as queueIdle, queueTaking and queueRunning, in queue.go. */
export const [IDLE, TAKING, RUNNING] = [0, 1, 2]

export const counterOf = (pieces: Pieces) => {
  const t = pieces.get('ticket-window')
  return { stage: t?.n ?? IDLE, last: t?.x ?? 0, wait: t?.z ?? 0 }
}
export const inLine = (id: number, pieces: Pieces) => pieces.has(`ticket-${id}`)

/** A board that changes what it says. The same canvas, so that no number leaves a texture behind. */
function board(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = Math.round((256 * h) / w)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const mesh = part(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.75 }))
  let said = ''
  return {
    mesh,
    say(small: string, big: string, tint: string) {
      const now = `${small}|${big}|${tint}`
      if (now === said) return
      said = now
      const p = c.getContext('2d')!
      p.fillStyle = '#16211f'
      p.fillRect(0, 0, c.width, c.height)
      p.fillStyle = tint
      p.textAlign = 'center'
      p.textBaseline = 'middle'
      p.font = `600 ${c.height * 0.2}px system-ui, sans-serif`
      p.fillText(small, 128, c.height * 0.18, 236)
      const size = Math.min(c.height * 0.62, 400 / Math.max(2, big.length))
      p.font = `400 ${size}px Rakkas, serif`
      p.fillText(big, 128, c.height * 0.64, 236)
      map.needsUpdate = true
    },
  }
}

/** A red post with a paper tongue. */
export function ticketMachine(g: THREE.Group): Prop {
  g.add(part(tube(0.2, 0.24, 0.05, 12), iron(), [0, 0.025, 0]), part(tube(0.045, 0.045, 0.9, 8), iron(), [0, 0.45, 0]))
  g.add(part(box(0.36, 0.46, 0.26), paint(0xc23a48, 0.2), [0, 1.1, 0]), part(tube(0.18, 0.18, 0.26, 14), paint(0xc23a48, 0.2), [0, 1.33, 0], [Math.PI / 2, 0, 0]))
  g.add(part(box(0.2, 0.035, 0.05), ink(), [0, 0.99, 0.125]))
  const sign = lettering('Pegue\numa senha', 0.3, 0.2, { back: '#f1e6cf', front: '#8e2740' })
  sign.position.set(0, 1.24, 0.135)
  g.add(sign)
  const tongue = moving(g, 0, 0.99, 0.15)
  tongue.add(part(box(0.13, 0.17, 0.008), bone(), [0, -0.07, 0.02], [0.35, 0, 0]))
  const star = moving(g, 0, 1.72, 0)
  star.add(part(new THREE.OctahedronGeometry(0.07), paint(0xffd25e, 1)))
  return {
    y: 0,
    turn: -Math.PI / 2,
    gadget: {
      update({ time, things, done }) {
        const { stage } = counterOf(things)
        const on = !done.has('ticket') && stage !== RUNNING
        tongue.visible = on
        tongue.rotation.x = Math.sin(time * 2.2) * 0.12
        star.visible = on
        star.rotation.y = time * 2
        star.position.y = 1.72 + Math.sin(time * 3) * 0.04
      },
    },
  }
}

/** Where each one stands, from the counter to the end of the line. */
const line = [[7.95, 3.35], [7.95, 4.15], [7.95, 4.95]]
const COUNTER = [5, 1.85]

/** Somebody who has been standing here for thirty-two years. */
function patient(i: number) {
  const g = new THREE.Group()
  const [x, z] = line[i]
  g.position.set(x - COUNTER[0], 0, z - COUNTER[1])
  g.rotation.y = Math.PI // to the counter
  const up = moving(g)
  const bones = () => paint(0xd9d2b8, 0.12)
  const spine = moving(up, 0, 0.82, 0)
  spine.add(part(tube(0.035, 0.035, 0.55, 5), bones(), [0, 0.28, 0]), part(box(0.25, 0.08, 0.14), bones()))
  for (let k = 0; k < 4; k++) spine.add(part(new THREE.TorusGeometry(0.135 - Math.abs(k - 1.6) * 0.012, 0.015, 4, 9), bones(), [0, 0.24 + k * 0.075, 0.03], [Math.PI / 2, 0, 0]))
  const head = moving(spine, 0, 0.62, 0.02)
  blob(head, 0xd9d2b8, 0, 0.12, 0, 0.13, 0.14, 0.14, 0.12)
  head.add(part(box(0.13, 0.05, 0.1), bones(), [0, 0, 0.06]), ...[-1, 1].map((s) => part(ball(0.036, 1), ink(), [s * 0.048, 0.12, 0.115])))
  // Each one has something to pass the time
  if (i === 0) head.add(part(tube(0.17, 0.17, 0.02, 12), paint(0x6d4a7d, 0.2), [0, 0.2, 0]), part(tube(0.1, 0.13, 0.12, 12), paint(0x6d4a7d, 0.2), [0, 0.27, 0]), part(ball(0.035, 1), paint(0xff8fb0, 0.5), [0.1, 0.27, 0.05]))
  if (i === 1) for (let k = 0; k < 5; k++) head.add(part(tube(0.032, 0.032, 0.09, 7), paint(0xff8fb0, 0.4), [-0.09 + k * 0.045, 0.24 - Math.abs(k - 2) * 0.02, 0], [0, 0, Math.PI / 2]))
  if (i === 2) head.add(part(tube(0.015, 0.09, 0.32, 8), paint(0x4f8fae, 0.4), [0, 0.38, 0]), part(ball(0.03, 1), paint(0xffd25e, 0.8), [0, 0.55, 0])) // it was his birthday
  const arms = [-1, 1].map((s) => {
    const arm = moving(spine, s * 0.17, 0.52, 0)
    arm.add(part(tube(0.02, 0.02, 0.3, 5), bones(), [0, -0.15, 0]), part(ball(0.032, 0), bones(), [0, -0.3, 0]))
    const fore = moving(arm, 0, -0.3, 0)
    fore.add(part(tube(0.017, 0.017, 0.27, 5), bones(), [0, -0.13, 0]), part(ball(0.035, 0), bones(), [0, -0.27, 0]))
    return { arm, fore }
  })
  const paper = alone(arms[1].fore, part(box(0.13, 0.18, 0.008), bone(), [0, -0.36, 0]))
  const legs = [-1, 1].map((s) => {
    const leg = moving(up, s * 0.08, 0.8, 0)
    leg.add(part(tube(0.026, 0.022, 0.4, 5), bones(), [0, -0.2, 0]), part(ball(0.036, 0), bones(), [0, -0.4, 0]), part(tube(0.022, 0.018, 0.38, 5), bones(), [0, -0.59, 0]), part(box(0.07, 0.04, 0.19), bones(), [0, -0.78, 0.05]))
    return leg
  })
  // What is left when the turn comes: a heap, with the head on top
  const heap = moving(g)
  for (let k = 0; k < 9; k++) heap.add(part(tube(0.022, 0.022, 0.34, 5), bones(), [Math.sin(k * 2.4) * 0.12, 0.04 + k * 0.018, Math.cos(k * 2.4) * 0.12], [Math.PI / 2, k * 1.1, 0.2]))
  heap.add(part(new THREE.TorusGeometry(0.13, 0.016, 4, 9), bones(), [0.06, 0.2, 0], [1.2, 0.2, 0]))
  const skull = moving(heap, 0, 0.31, 0)
  blob(skull, 0xd9d2b8, 0, 0, 0, 0.13, 0.14, 0.14, 0.12)
  skull.add(...[-1, 1].map((s) => part(ball(0.036, 1), ink(), [s * 0.048, 0, 0.115])), part(box(0.08, 0.018, 0.02), ink(), [0, -0.07, 0.125], [0, 0, 0]))
  let fall = 0
  return {
    g,
    update({ dt, time, things, done }: Mood) {
      const over = done.has('ticket')
      const n = over ? 2 : (things.get(`queue-bones-${i}`)?.n ?? 0)
      const { stage } = counterOf(things)
      fall = ease(fall, n === 2 ? 1 : 0, dt * (n === 2 ? 9 : 5))
      up.visible = fall < 0.8
      heap.visible = !up.visible
      up.position.y = -fall * 0.6
      up.scale.y = 1 - fall * 0.35
      skull.rotation.z = Math.sin(time * 1.3 + i) * 0.12
      skull.position.y = 0.31 + Math.max(0, 1 - fall) * 0.6
      if (!up.visible) return
      const awake = n === 1
      const nap = Math.sin(time * 0.7 + i * 2)
      head.rotation.set(awake ? Math.sin(time * 1.1 + i) * 0.08 - 0.05 : 0.45 + nap * 0.12, awake ? Math.sin(time * 0.6 + i * 1.7) * 0.35 : 0, awake ? 0 : 0.2)
      spine.rotation.x = awake ? 0 : 0.12 + nap * 0.05
      // The ticket is up, close to the chest. A foot counts the time.
      paper.visible = awake || stage === TAKING
      arms[1].arm.rotation.x = paper.visible ? -0.7 : 0.05
      arms[1].fore.rotation.x = paper.visible ? -1.5 : -0.1
      arms[0].arm.rotation.x = 0.05
      arms[0].fore.rotation.x = awake ? -0.3 : -0.1
      legs[0].rotation.x = awake ? -Math.max(0, Math.sin(time * 5 + i)) * 0.12 : 0
    },
  }
}

/** The counter, on the side of whoever waits, with the clerk behind the glass and the line that never moved. */
export function ticketWindow(g: THREE.Group): Prop {
  const glass = new THREE.MeshLambertMaterial({ color: 0xa8dcd0, emissive: 0x4f8f86, emissiveIntensity: 0.4, transparent: true, opacity: 0.28, depthWrite: false })
  const pane = (w: number, h: number, x: number, y: number) => g.add(part(box(w, h, 0.02), glass, [x, y, -0.05]))
  pane(1.5, 0.5, 0, 1.78)
  pane(0.5, 0.44, -0.5, 1.32)
  pane(0.5, 0.44, 0.5, 1.32)
  for (const x of [-0.77, 0.77]) g.add(part(box(0.05, 1, 0.07), gold(), [x, 1.58, -0.05]))
  g.add(part(box(1.6, 0.06, 0.09), gold(), [0, 2.07, -0.05]))
  const plate = lettering('Guichê 1\n(o único)', 0.42, 0.2, { back: '#eab13c', front: '#20141f' })
  plate.position.set(-0.5, 1.34, -0.03)
  g.add(plate)
  const { mesh, say } = board(0.95, 0.46)
  mesh.position.set(0, 2.36, 0)
  g.add(alone(g, mesh), part(box(1.05, 0.56, 0.08), ink(), [0, 2.36, -0.05]))
  // The clerk: glasses, a bun and no hurry
  const clerk = moving(g, 0, 0.72, -0.72)
  const body = skeleton('fed-up')
  clerk.add(body)
  const extras = moving(clerk, 0, NECK.y, NECK.z)
  extras.rotation.x = nod['fed-up'][0]
  extras.add(part(ball(0.085, 1), paint(0x8e2740, 0.2), [0, 0.27, -0.06]), ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.056, 0.01, 5, 12), gold(), [s * 0.062, 0.107, 0.212])), part(box(0.03, 0.01, 0.01), gold(), [0, 0.107, 0.215]))
  clerk.add(part(box(0.3, 0.24, 0.02), paint(0x4f8fae, 0.15), [0, 0.42, 0.11]))
  const stamp = moving(g, 0.18, 1.1, -0.28)
  stamp.add(part(box(0.1, 0.03, 0.07), paint(0xa8323f, 0.4), [0, 0.015, 0]), part(tube(0.018, 0.028, 0.1, 7), paint(0x7d4a35), [0, 0.08, 0]))
  // The finger that asks for silence, bigger than the clerk needed
  const finger = alone(g, part(tube(0.022, 0.022, 0.26, 6), paint(0xd9d2b8, 0.3), [0, 1.62, -0.42]), part(ball(0.03, 1), paint(0xd9d2b8, 0.3), [0, 1.76, -0.42]))
  const people = line.map((_, i) => patient(i))
  g.add(...people.map((p) => p.g))
  let shush = 0
  let thump = 0
  let last = 0
  return {
    y: 0,
    turn: 0,
    gadget: {
      startle: () => void (shush = 1.6),
      update(mood) {
        const { dt, time, things, done } = mood
        const now = counterOf(things)
        if (done.has('ticket')) say('Volte amanhã', 'Almoço', '#eab13c')
        else if (now.stage === RUNNING) say(now.last ? 'Senha' : 'Aberto', now.last ? String(now.last) : 'Psiu!', now.last ? '#8fe0b0' : '#ffd25e')
        else if (now.stage === TAKING) say('Abre em', String(now.wait), '#ffd25e')
        else say('Senha atual', '3', '#ff8d78')
        shush = Math.max(0, shush - dt)
        finger.visible = shush > 0
        finger.position.y = Math.sin(shush * 18) * 0.02
        extras.rotation.z = clerk.rotation.z = shush > 0 ? Math.sin(shush * 20) * 0.03 : 0
        clerk.position.z = -0.72 + (shush > 0 ? 0.16 : 0)
        if (now.last !== last) thump = 0.4
        last = now.last
        thump = Math.max(0, thump - dt)
        stamp.position.y = 1.1 + Math.abs(Math.sin((thump / 0.4) * Math.PI)) * 0.2
        clerk.position.y = 0.72 + Math.sin(time * 1.2) * 0.008
        for (const p of people) p.update(mood)
      },
    },
  }
}

