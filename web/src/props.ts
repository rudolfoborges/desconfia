import * as THREE from 'three'
import { Tray } from './carried'
import { ease, moving } from './gadgets'
import { ball, box, color, paint, part, tube } from './models'
import type { Prop } from './scenarios'
import { surface } from './surfaces'
import type { Thing } from './types'

// Pieces of puzzles for more than one plot. Front to +z, base at zero. The ones that go around the house look to -z, like the people.

export const gold = () => paint(color.mustard, 0.2)
export const bone = () => paint(color.bone, 0.3)
export const wood = () => paint(color.wood)
export const pale = () => paint(color.woodLight)
export const dark = () => paint(color.woodDark)
export const ink = () => paint(0x20141f)
export const iron = () => paint(color.iron)

/** A flat or stretched ball. */
export function blob(g: THREE.Object3D, tint: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, glow = 0.15) {
  const m = part(ball(1), paint(tint, glow), [x, y, z])
  m.scale.set(sx, sy, sz)
  g.add(m)
  return m
}

const written = new Map<string, THREE.MeshLambertMaterial>()
/** A small sign with letters. The same text always uses the same texture. */
export function lettering(text: string, w: number, h: number, { back = '#f1e6cf', front = '#000', grid = 0 } = {}) {
  const key = `${text}:${w}:${h}:${back}:${front}:${grid}`
  let m = written.get(key)
  if (!m) {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = Math.round((256 * h) / w)
    const p = c.getContext('2d')!
    p.fillStyle = back
    p.fillRect(0, 0, c.width, c.height)
    p.fillStyle = front
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    const lines = text.split('\n')
    const size = Math.min((c.height * 0.8) / lines.length, 460 / Math.max(...lines.map((l) => l.length)))
    p.font = `400 ${size}px Rakkas, serif`
    // In a grid, each letter is in the middle of its cell, and the pointer stops over it.
    if (grid) lines.forEach((l, i) => [...l].forEach((ch, k) => p.fillText(ch, ((k + 0.5) / grid) * c.width, ((i + 0.55) / lines.length) * c.height)))
    else lines.forEach((l, i) => p.fillText(l, 128, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.05, 240))
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    m = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 })
    written.set(key, m)
  }
  return part(new THREE.PlaneGeometry(w, h), m)
}

/** The open locket on a stand, with the picture turned to whoever comes. */
export function locket(tint = 0x1d5a55) {
  return (g: THREE.Group): Prop => {
    g.add(part(tube(0.11, 0.14, 0.03, 10), dark(), [0, 0.015, 0]), part(tube(0.012, 0.012, 0.14, 5), gold(), [0, 0.09, -0.02]))
    const body = moving(g, 0, 0.24, 0)
    body.rotation.x = -0.2
    for (const s of [-1, 1]) {
      const half = new THREE.Group()
      half.position.x = s * 0.105
      half.rotation.y = -s * 0.35
      const shell = part(tube(0.1, 0.1, 0.03, 14), gold(), [0, 0, 0], [Math.PI / 2, 0, 0])
      half.add(shell, part(tube(0.082, 0.082, 0.032, 14), paint(tint, 0.35), [0, 0, 0.003], [Math.PI / 2, 0, 0]))
      if (s > 0) half.add(part(ball(0.045), paint(0xe9b98f, 0.3), [0, 0.005, 0.022]), part(box(0.07, 0.03, 0.02), paint(color.wine, 0.3), [0, -0.055, 0.02]))
      body.add(half)
    }
    body.add(part(new THREE.TorusGeometry(0.03, 0.009, 4, 8), gold(), [0, 0.11, 0]))
    return { gadget: { update: ({ time, done }) => void (body.rotation.y = done.has('portrait') ? 0 : Math.sin(time * 1.4) * 0.18) } }
  }
}

/** The easel, with an unfinished portrait. Booed, it shakes. */
export function easel(g: THREE.Group, o: Thing): Prop {
  for (const s of [-1, 1]) g.add(part(box(0.06, 1.75, 0.05), pale(), [s * 0.3, 0.85, 0], [-0.08, 0, s * 0.12]))
  g.add(part(box(0.05, 1.7, 0.05), wood(), [0, 0.82, -0.28], [0.22, 0, 0]), part(box(0.86, 0.06, 0.12), pale(), [0, 0.74, 0.06]))
  const canvas = moving(g, 0, 0.78, 0.08)
  canvas.rotation.x = -0.08
  canvas.add(part(box(0.74, 0.86, 0.03), dark(), [0, 0.43, 0]), part(box(0.68, 0.8, 0.032), bone(), [0, 0.43, 0.004]))
  blob(canvas, 0xe9b98f, 0, 0.45, 0.022, 0.19, 0.25, 0.02, 0.3)
  for (const [x, r] of [[-0.075, 0.05], [0.08, 0.036]]) canvas.add(part(tube(r, r, 0.01, 10), paint(0xffffff, 0.3), [x, 0.52, 0.045], [Math.PI / 2, 0, 0]), part(tube(0.014, 0.014, 0.012, 7), ink(), [x + 0.01, 0.515, 0.05], [Math.PI / 2, 0, 0]))
  canvas.add(part(box(0.13, 0.02, 0.01), paint(color.wine, 0.4), [0.01, 0.33, 0.045], [0, 0, 0.25]), part(box(0.22, 0.05, 0.01), paint(0xd1592c, 0.3), [-0.05, 0.7, 0.04], [0, 0, 0.3]))
  for (const [x, z, c] of [[0.4, 0.3, 0xe0533d], [-0.35, 0.36, 0x58b7a4], [0.1, 0.44, 0xeab13c]]) g.add(part(tube(0.05, 0.05, 0.008, 7), paint(c, 0.2), [x, 0.008, z]))
  let shame = 0
  return {
    y: Math.min(0, o.y),
    gadget: {
      startle: () => (shame = 0.8),
      update({ dt, time }) {
        shame = Math.max(0, shame - dt)
        canvas.rotation.z = Math.sin(time * 40) * 0.06 * shame
      },
    },
  }
}

const stampInks: Record<string, number> = {
  'stamp-general': 0xe0533d, 'stamp-countess': 0xe0533d, 'stamp-plumber': 0x58b7a4, 'stamp-cook': 0xc77dbb, 'stamp-bat': 0x8c9dff, 'stamp-rat': 0xc77dbb,
  'stamp-kitchen': 0x8c9dff, 'stamp-laundry': 0x58b7a4, 'stamp-maid': 0x58b7a4, 'stamp-ski': 0xeab13c, 'stamp-spa': 0xc77dbb, 'stamp-boiler': 0xeab13c,
}

/** A stamp as big as a fist, with its owner on the sign. */
export function rubberStamp(g: THREE.Group, o: Thing): Prop {
  const tint = stampInks[o.id] ?? 0x8fbf5a
  const owner = o.label.replace(/^o carimbo d[aeo]s? ?/, '')
  g.add(part(box(0.26, 0.025, 0.2), dark(), [-0.02, 0.012, 0.02]), part(box(0.21, 0.02, 0.15), paint(tint, 0.35), [-0.02, 0.026, 0.02]))
  const plate = lettering(owner[0].toUpperCase() + owner.slice(1), 0.34, 0.1)
  plate.position.set(-0.02, 0.05, 0.135)
  plate.rotation.x = -0.35
  g.add(plate)
  const stamp = moving(g, -0.02, 0.04, 0.01)
  stamp.add(part(box(0.15, 0.05, 0.1), wood(), [0, 0.03, 0]), part(tube(0.022, 0.035, 0.11, 7), paint(tint, 0.25), [0, 0.1, 0]), part(ball(0.045), paint(tint, 0.25), [0, 0.18, 0]))
  let hit = 0
  return {
    gadget: {
      startle: () => (hit = 0.6),
      update({ dt, time, done }) {
        hit = Math.max(0, hit - dt)
        // Jumps high and comes back hard; still, it only breathes, to call attention.
        const t = 1 - hit / 0.6
        stamp.position.y = 0.04 + (hit ? Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.26 : done.has('registry') ? 0 : Math.max(0, Math.sin(time * 2 + o.x)) * 0.02)
      },
    },
  }
}

/** The table of the registry: a pile of paper, a ticket and a bell. */
export function registry(sign: string) {
  return (g: THREE.Group): Prop => {
    for (let i = 0; i < 5; i++) g.add(part(box(0.24, 0.018, 0.32), i % 2 ? bone() : paint(0xd8cbb0, 0.2), [-0.32 + (i % 3) * 0.012, 0.01 + i * 0.018, 0], [0, i * 0.35, 0]))
    const plate = lettering(sign, 0.42, 0.13, { back: '#8e2740', front: '#f1e6cf' })
    plate.position.set(0.05, 0.085, 0.1)
    plate.rotation.x = -0.3
    g.add(part(box(0.44, 0.15, 0.02), dark(), [0.05, 0.075, 0.085], [-0.3, 0, 0]), plate)
    g.add(part(tube(0.055, 0.065, 0.02, 10), dark(), [0.38, 0.01, 0.04]), part(new THREE.SphereGeometry(0.052, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), gold(), [0.38, 0.02, 0.04]), part(ball(0.012), gold(), [0.38, 0.08, 0.04]))
    const quill = moving(g, 0.3, 0.02, -0.12)
    quill.add(part(tube(0.035, 0.045, 0.06, 7), ink(), [0, 0.03, 0]), part(box(0.012, 0.28, 0.05), paint(0x8fa3e8, 0.3), [0.03, 0.18, 0], [0, 0, -0.3]))
    return { gadget: { update: ({ time, done }) => void (quill.rotation.y = done.has('registry') ? 0 : Math.sin(time * 1.7) * 0.4) } }
  }
}

/** A big open book, with the paper full of scribbles. */
export function openBook(g: THREE.Object3D, cover: number, w = 0.5, d = 0.36) {
  g.add(part(box(w + 0.04, 0.02, d + 0.03), paint(cover, 0.15), [0, 0.01, 0]))
  for (const s of [-1, 1]) {
    g.add(part(box(w / 2 - 0.01, 0.035, d - 0.02), bone(), [(s * w) / 4, 0.035, 0], [0, 0, s * 0.09]))
    for (let i = 0; i < 4; i++) g.add(part(box(w * (0.34 - (i % 2) * 0.08), 0.004, 0.014), ink(), [(s * w) / 4, 0.058, -d * 0.3 + i * d * 0.17], [0, 0, s * 0.09]))
  }
}

/** The album of people: pages with crooked pictures. */
export function photoBook(cover: number) {
  return (g: THREE.Group): Prop => {
    const book = new THREE.Group()
    book.rotation.x = 0.12
    book.add(part(box(0.62, 0.02, 0.42), paint(cover, 0.15), [0, 0.02, 0]))
    for (const s of [-1, 1]) {
      book.add(part(box(0.29, 0.035, 0.38), paint(0x3f3566, 0.25), [s * 0.15, 0.045, 0], [0, 0, s * 0.07]))
      for (let i = 0; i < 4; i++) {
        const [x, z] = [s * 0.15 + ((i % 2) - 0.5) * 0.13, (Math.floor(i / 2) - 0.5) * 0.17]
        book.add(part(box(0.1, 0.008, 0.13), bone(), [x, 0.068 + Math.abs(x - s * 0.15) * 0.02, z], [0, (i * 2 + s) * 0.12, s * 0.07]), part(tube(0.026, 0.026, 0.006, 8), paint([0xb9cfe6, 0xe9b98f][(i + (s > 0 ? 1 : 0)) % 2], 0.3), [x, 0.078, z - 0.01]))
      }
    }
    g.add(book)
    return {}
  }
}

/** One of the eight drawings of the dance carpet. It lights up when somebody gets it right. */
export function danceTile(g: THREE.Group, o: Thing): Prop {
  const m = surface(`symbol-${o.id.split('-')[1]}`, { repeat: false }).clone()
  m.emissive.set(0xffffff)
  m.emissiveMap = m.map
  g.add(part(box(0.93, 0.012, 0.93), dark(), [0, 0.006, 0]))
  const face = moving(g, 0, 0.016, 0)
  face.add(part(new THREE.PlaneGeometry(0.85, 0.85), m, [0, 0, 0], [-Math.PI / 2, 0, 0]))
  let glow = 0
  return {
    turn: 0,
    y: 0,
    gadget: {
      startle: () => (glow = 1),
      update({ dt }) {
        glow = Math.max(0, glow - dt * 1.3)
        m.emissiveIntensity = 0.25 + glow * 1.6
      },
    },
  }
}

/** The letter board, with the pointer where the group left it. `flat` lays it on the table; without it, it stands on the wall. */
export function letterBoard({ w, h, flat, back, front, pointer }: { w: number; h: number; flat: boolean; back: string; front: string; pointer: number }) {
  return (g: THREE.Group): Prop => {
    const board = new THREE.Group()
    if (flat) board.rotation.x = -Math.PI / 2
    board.position.set(0, flat ? 0.02 : 0, 0)
    const face = lettering('ABCDEFG\nHIJKLMN\nOPQRSTU\nVWXYZ‹', w, h, { back, front, grid: 7 })
    face.position.z = 0.026
    board.add(part(box(w + 0.08, h + 0.08, 0.04), dark()), face)
    g.add(board)
    const hand = moving(board, (6.5 / 7 - 0.5) * w, (0.5 - 3.5 / 4) * h, 0.045)
    hand.add(part(new THREE.TorusGeometry(h * 0.1, h * 0.03, 4, 9), paint(pointer, 0.45)), part(new THREE.ConeGeometry(h * 0.05, h * 0.12, 4), paint(pointer, 0.45), [0, h * 0.17, 0]))
    let jolt = 0
    return {
      gadget: {
        startle: () => (jolt = 0.4),
        update({ dt, time, things, done }) {
          jolt = Math.max(0, jolt - dt)
          const t = things.get('board')
          if (t) {
            hand.position.x = ease(hand.position.x, (t.x / 7 - 0.5) * w, dt * 12)
            hand.position.y = ease(hand.position.y, (0.5 - t.z / 4) * h, dt * 12)
          }
          hand.scale.setScalar(1 + jolt * 1.2)
          hand.rotation.z = done.has('board') ? time * 3 : Math.sin(time * 30) * 0.12 * (t?.n ? 1 : 0)
        },
      },
    }
  }
}

/** What goes from one end to the other in the hands of two people: it goes up when both hold it, and rattles when they run. */
export function carriedByTwo(build: (body: THREE.Group, lid: THREE.Group) => void) {
  return (g: THREE.Group): Prop => {
    const body = moving(g)
    const lid = moving(body)
    build(body, lid)
    let [height, bump] = [0, 0]
    return {
      roams: true,
      turn: 0,
      y: 0,
      gadget: {
        startle: () => (bump = 0.8),
        update({ dt, time, things, loads }) {
          bump = Math.max(0, bump - dt)
          const shake = (things.get('coffin')?.n ?? 0) / 100
          height = ease(height, loads === 2 ? 0.52 : 0, dt * 7)
          body.position.y = height + (loads === 1 ? 0.12 : 0) + Math.abs(Math.sin(bump * 12)) * bump * 0.25
          body.rotation.x = ease(body.rotation.x, loads === 1 ? 0.14 : 0, dt * 8)
          body.rotation.z = Math.sin(time * 17) * 0.16 * shake
          lid.position.y = Math.abs(Math.sin(time * 21)) * 0.12 * shake + bump * 0.18
          lid.rotation.z = Math.sin(time * 25) * 0.09 * shake
        },
      },
    }
  }
}

/** An animal that runs away. `build` gets the body, already turned to -z, and returns what swings. */
export function runaway(build: (body: THREE.Group) => { legs: THREE.Object3D[]; head: THREE.Object3D; tail?: THREE.Object3D; waddle: number }) {
  return (g: THREE.Group): Prop => {
    const body = moving(g)
    const { legs, head, tail, waddle } = build(body)
    let phase = 0
    return {
      roams: true,
      turn: 0,
      y: 0,
      gadget: {
        update({ dt, time, things, done }) {
          const n = things.get('animal')?.n ?? 0
          const caught = done.has('animal')
          phase += dt * (n === 1 ? 17 : caught ? 9 : 2)
          const go = n === 1 ? 1 : 0
          body.position.y = Math.abs(Math.sin(phase)) * (go ? 0.13 : caught ? 0.1 : 0)
          body.rotation.z = Math.sin(phase) * waddle * (go || caught ? 1 : 0.12) + (n === 2 ? Math.sin(time * 38) * 0.05 : 0)
          legs.forEach((l, i) => (l.rotation.x = Math.sin(phase + (i % 2) * Math.PI) * 0.8 * go))
          // Cornered, it looks to both sides.
          head.rotation.y = n === 2 ? Math.sign(Math.sin(time * 7)) * 0.8 : Math.sin(time * 0.9) * 0.4 * (1 - go)
          head.rotation.x = caught ? -0.2 : 0
          if (tail) tail.rotation.z = Math.sin(time * (caught ? 26 : 11)) * 0.45
        },
      },
    }
  }
}

/** A note with lines instead of letters, already at its point. */
export function note(w: number, h: number, lines: number, at: [number, number, number] = [0, 0, 0], tilt = 0, tint: number = color.bone) {
  const g = new THREE.Group()
  g.position.set(...at)
  g.rotation.z = tilt
  g.add(part(box(w, h, 0.014), paint(tint, 0.35)))
  for (let i = 0; i < lines; i++) g.add(part(box(w * (0.76 - (i % 3) * 0.12), 0.016, 0.01), paint(color.wine, 0.4), [-w * 0.03 * (i % 2), h * 0.34 - (i * h * 0.72) / Math.max(1, lines), 0.01]))
  return g
}

/** A picture with a golden frame. */
export function pictureFrame(name: string, size: number) {
  const g = new THREE.Group()
  g.add(part(box(size + 0.12, size + 0.12, 0.05), paint(color.mustard, 0.1)), part(new THREE.PlaneGeometry(size, size), surface(name, { repeat: false }), [0, 0, 0.03]))
  return g
}

/** A guest in bed, with the head on the pillow. When somebody knocks on the door, the guest sits up. */
function bedded(dress: (head: THREE.Group, n: number) => void) {
  return (g: THREE.Group, o: Thing): Prop => {
    const n = Number(o.id.split('-')[1])
    const pick = (n % 100) + Math.floor(n / 100) * 6 // each room, a different face
    blob(g, [0x46568a, 0x7a3a5c, 0x3f6f5a, 0x8a6a2c][pick % 4], 0.17, 0.1, 0.5, 0.36, 0.17, 0.78, 0.08)
    for (const s of [-1, 1]) blob(g, 0xe9b98f, 0.17 + s * 0.1, 0.1, -0.36, 0.05, 0.1, 0.045)
    const head = moving(g, 0.17, 0.17, 1.14)
    blob(head, [0xe9b98f, 0xc98f63, 0x8a5a3c, 0xf2cdb0][(pick * 3) % 4], 0, 0, 0.1, 0.13, 0.12, 0.14, 0.15)
    head.add(part(ball(0.035), paint(0xd98a72, 0.2), [0, 0.11, 0.06]))
    const [shut, open] = [moving(head), moving(head)]
    for (const s of [-1, 1]) {
      shut.add(part(box(0.05, 0.012, 0.012), ink(), [s * 0.055, 0.108, 0.12], [0.6, 0, s * 0.2]))
      open.add(part(ball(0.035), bone(), [s * 0.055, 0.1, 0.12]), part(ball(0.015), ink(), [s * 0.055, 0.13, 0.115]))
    }
    if (pick % 3 === 0) for (const s of [-1, 1]) head.add(part(box(0.08, 0.02, 0.03), paint(0x4a2417), [s * 0.045, 0.115, 0.02], [0, s * 0.3, 0]))
    dress(head, pick)
    const bubble = moving(head, 0.06, 0.15, 0.04)
    bubble.add(part(ball(0.06), paint(0xbfe6f5, 0.6)))
    let up = 0
    return {
      turn: 0,
      gadget: {
        startle: () => (up = 3),
        update({ dt, time }) {
          up = Math.max(0, up - dt)
          const sit = Math.min(1, up * 2)
          head.position.y = 0.17 + sit * 0.42 + Math.sin(time * 1.6 + pick) * 0.012
          head.rotation.x = -sit * 1.35
          head.rotation.z = Math.sin(time * 30) * 0.08 * sit
          open.visible = up > 0
          shut.visible = bubble.visible = !open.visible
          bubble.scale.setScalar(0.35 + Math.max(0, Math.sin(time * 1.6 + pick)) * 0.9)
        },
      },
    }
  }
}

export const sleeper = bedded((head, n) => {
  const tint = [0xb23350, 0x3f7fb0, 0xeab13c, 0x4f8f5a, 0x8c6bb0][n % 5]
  head.add(part(new THREE.ConeGeometry(0.13, 0.3, 8), paint(tint, 0.15), [0.05, 0.01, 0.28], [1.4, 0, -0.35]), part(ball(0.04), bone(), [0.1, 0.02, 0.42]))
})

export const groomsman = bedded((head) => {
  head.add(part(tube(0.17, 0.17, 0.015, 12), ink(), [0, 0, 0.22], [Math.PI / 2, 0, 0]), part(tube(0.11, 0.12, 0.17, 12), ink(), [0, 0, 0.31], [Math.PI / 2, 0, 0]), part(tube(0.122, 0.122, 0.035, 12), paint(0xb23350, 0.2), [0, 0, 0.245], [Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) head.add(part(new THREE.ConeGeometry(0.045, 0.09, 4), paint(0xb23350, 0.3), [s * 0.05, 0.06, -0.07], [0, 0, s * Math.PI / 2]))
})

/** A barrel for the stamp that is far from any furniture. The object goes on top, at h from the floor. */
export function onBarrel(draw: (g: THREE.Group, o: Thing) => Prop) {
  return (g: THREE.Group, o: Thing): Prop => {
    const h = o.y
    g.add(part(tube(0.24, 0.27, h, 9), wood(), [0, -h / 2, 0]), part(tube(0.265, 0.265, 0.06, 9), iron(), [0, -h * 0.2, 0]), part(tube(0.28, 0.28, 0.06, 9), iron(), [0, -h * 0.8, 0]))
    return { ...draw(g, o), turn: 0, y: h }
  }
}

/** What goes on the tray, waiting for whoever takes it. It is gone when it leaves its place. */
export function waitingTray(done: string, y: number, build?: (g: THREE.Group) => void) {
  return (g: THREE.Group): Prop => {
    build?.(g)
    const tray = new Tray()
    tray.root.position.y = build ? y : 0
    g.add(tray.root)
    return { y: build ? 0 : y, gadget: { update: (m) => void (tray.root.visible = !m.tray && !m.done.has(done)) } }
  }
}

/** The place of the tray on the table: a small cloth and, once it is served, what it brought. */
export function tableSpot(done: string, y: number, x: number, z: number) {
  return (g: THREE.Group): Prop => {
    g.add(part(tube(0.3, 0.3, 0.008, 12), bone(), [x, 0.006, z]))
    const star = moving(g, x, 0.3, z)
    star.add(part(new THREE.OctahedronGeometry(0.06), paint(color.mustard, 0.9)))
    const tray = new Tray()
    tray.root.position.set(x, 0.012, z)
    g.add(tray.root)
    return {
      turn: 0,
      y,
      gadget: {
        update({ time, done: solved, tray: out }) {
          tray.root.visible = solved.has(done)
          star.visible = out && !tray.root.visible // only calls attention when the tray is on its way
          star.rotation.y = time * 2
          star.position.y = 0.3 + Math.sin(time * 3) * 0.04
        },
      },
    }
  }
}
