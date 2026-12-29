import * as THREE from 'three'
import { box, color, paint, part, tube } from './models'
import { STORY } from './plan'
import { tiledBox } from './surfaces'
import type { Box, House, Rect, Stair } from './types'

const WALL = 3.2
const DOOR = 2.3

/** The finish of a room. */
export interface Room extends Rect {
  f: number
  paper: THREE.Material
  floor: THREE.Material
  /** The meters of each tile of the floor. */
  tile: number
  /** Wood up to half of the wall, with a rail. */
  panel?: boolean
  beams?: boolean
  /** The paper is one picture from the floor to the ceiling, instead of a tile. */
  tall?: boolean
  ceiling?: THREE.Material
  /** Under the sky: no ceiling. */
  open?: boolean
}

type Add = (f: number, ...o: THREE.Object3D[]) => void

/** What the frames and the stairs are made of. */
export interface Trim {
  core: THREE.Material
  trim: THREE.Material
  step: THREE.Material
  tread: THREE.Material
  runner: THREE.Material
}

const timber = (): Trim => ({ core: paint(color.woodDark), trim: paint(color.wood), step: paint(color.wood), tread: paint(color.woodLight), runner: paint(color.wine) })

const TILE = 2.2

/** Stretches the paper so that one picture goes from the floor to the ceiling. `y` is where this piece of wall starts. */
function upright(geo: THREE.BufferGeometry, y: number) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * TILE) / WALL, (y + uv.getY(i) * TILE) / WALL)
  return geo
}

/** The shaft of the lift goes through all the floors, except for the ground of the lowest one and the ceiling of the highest. */
export function shaftOf(house: House, f: number): Rect[] {
  const gate = house.boxes.find((b) => b.kind === 'elevator-door')
  return gate && house.floors.some((l) => l.f === f) ? [{ x1: gate.x1 - 0.3, x2: gate.x2 + 0.3, z1: 0.16, z2: gate.z1 }] : []
}

const inside = (r: Rect, x: number, z: number) => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2

/** A flat plane, with holes where the stairs go through. */
function slab(r: Rect, holes: Rect[], tile: number, material: THREE.Material, y: number, down = false) {
  const side = down ? 1 : -1
  const corner = (x: number, z: number) => new THREE.Vector2(x, z * side)
  const loop = (q: Rect) => [corner(q.x1, q.z1), corner(q.x2, q.z1), corner(q.x2, q.z2), corner(q.x1, q.z2)]
  const shape = new THREE.Shape(loop(r))
  for (const h of holes) if (inside(r, (h.x1 + h.x2) / 2, (h.z1 + h.z2) / 2)) shape.holes.push(new THREE.Path(loop(h)))
  const geo = new THREE.ShapeGeometry(shape)
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile)
  return part(geo, material, [0, y, 0], [(side * Math.PI) / 2, 0, 0])
}

/** Splits the wall where the room changes, so that each stretch has its own paper. */
function pieces(b: Box, rooms: Room[]): Box[] {
  const wide = b.x2 - b.x1 > b.z2 - b.z1
  const [lo, hi] = wide ? [b.x1, b.x2] : [b.z1, b.z2]
  const cuts = new Set(rooms.flatMap((r) => (wide ? [r.x1, r.x2] : [r.z1, r.z2])).filter((c) => c > lo + 0.3 && c < hi - 0.3))
  const marks = [lo, ...[...cuts].sort((p, q) => p - q), hi]
  return marks.slice(1).map((end, i) => (wide ? { ...b, x1: marks[i], x2: end } : { ...b, z1: marks[i], z2: end }))
}

function walls(house: House, rooms: Room[], add: Add, { core: wood, trim }: Trim) {
  for (const whole of house.boxes.filter((b) => b.kind === 'wall')) {
    const near = rooms.filter((r) => r.f === whole.f)
    for (const b of pieces(whole, near)) {
      const [w, d, x, z] = [b.x2 - b.x1, b.z2 - b.z1, (b.x1 + b.x2) / 2, (b.z1 + b.z2) / 2]
      const at = (px: number, pz: number) => near.find((r) => inside(r, px, pz))
      const sides = [at(b.x2 + 0.3, z), at(b.x1 - 0.3, z), undefined, undefined, at(x, b.z2 + 0.3), at(x, b.z1 - 0.3)]
      const geo = tiledBox(w, b.h, d, TILE)
      const wall = part(near.some((r) => r.tall) ? upright(geo, b.y) : geo, wood, [x, b.y + b.h / 2, z])
      wall.material = sides.map((r) => r?.paper ?? wood) as unknown as THREE.Material
      add(b.f, wall)

      const wide = w > d
      for (const [sx, sz, i] of [[0, 1, 4], [0, -1, 5], [1, 0, 0], [-1, 0, 1]]) {
        if (!sides[i]?.panel) continue
        const board = (h: number, y: number, thick: number) =>
          add(b.f, part(box(sx ? thick : w, h, sx ? d : thick), h > 0.5 ? wood : trim, [x + sx * (w / 2 + thick / 2), y, z + sz * (d / 2 + thick / 2)]))
        if (b.y === 0) {
          board(0.95, 0.475, 0.025)
          board(0.07, 0.97, 0.05)
        }
        board(0.1, 3.14, 0.045)
      }
      if (b.y === 0) continue
      // The frame around the way through
      add(b.f, part(box(w + 0.1, 0.1, d + 0.1), trim, [x, b.y, z]))
      for (const s of [-1, 1]) {
        add(b.f, part(box(wide ? 0.09 : w + 0.1, DOOR, wide ? d + 0.1 : 0.09), trim, [wide ? x + s * (w / 2 - 0.02) : x, DOOR / 2, wide ? z : z + s * (d / 2 - 0.02)]))
      }
    }
  }
}

function floors(house: House, rooms: Room[], add: Add) {
  const ceiling = paint(0x2a1b2e)
  const beam = paint(color.woodDark)
  for (const r of rooms) {
    const [below, above] = [house.stairs.filter((s) => s.f === r.f - 1), house.stairs.filter((s) => s.f === r.f)]
    add(r.f, slab(r, [...below, ...shaftOf(house, r.f - 1)], r.tile, r.floor, 0))
    if (r.open) continue
    add(r.f, slab(r, [...above, ...shaftOf(house, r.f + 1)], 1, r.ceiling ?? ceiling, WALL, true))
    if (!r.beams) continue
    for (let x = r.x1 + 2; x < r.x2 - 1; x += 4) {
      const cut = above.find((s) => inside(r, (s.x1 + s.x2) / 2, (s.z1 + s.z2) / 2) && x > s.x1 - 0.2 && x < s.x2 + 0.2)
      const start = cut ? cut.z2 : r.z1
      add(r.f, part(box(0.22, 0.16, r.z2 - start), beam, [x, WALL - 0.08, (start + r.z2) / 2]))
    }
  }
}

function stairs(house: House, s: Stair, add: Add, look: Trim) {
  const [w, d] = [s.x2 - s.x1, s.z2 - s.z1]
  const g = new THREE.Group()
  g.position.set((s.x1 + s.x2) / 2, 0, (s.z1 + s.z2) / 2)
  // In the drawing the stair always goes up to +x, and the group turns.
  g.rotation.y = s.dx > 0 ? 0 : s.dx < 0 ? Math.PI : s.dz > 0 ? -Math.PI / 2 : Math.PI / 2
  const [long, wide] = s.dx ? [w, d] : [d, w]
  const steps = 16
  const [tread, rise] = [long / steps, STORY / steps]
  const { runner } = look
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise
    const x = -long / 2 + tread * (i + 0.5)
    g.add(part(box(tread, top - 0.04, wide), look.step, [x, (top - 0.04) / 2, 0]), part(box(tread + 0.05, 0.05, wide), look.tread, [x - 0.025, top - 0.025, 0]))
    if (s.f >= 0) g.add(part(box(tread + 0.06, 0.015, wide * 0.5), runner, [x - 0.03, top + 0.003, 0]), part(box(0.015, rise, wide * 0.5), runner, [x - tread / 2 - 0.05, top - rise / 2, 0]))
  }
  add(s.f, g)

  // The handrail on the open side, along the steps.
  const open = house.boxes.find((b) => b.kind === 'stair-side' && b.f === s.f && (b.x2 - b.x1 > 1) === (s.dx !== 0) && Math.abs(b.x1 - s.x1) < 0.6)
  if (open) {
    const angle = Math.atan2(STORY, w)
    const dir = s.dx
    const z = (open.z1 + open.z2) / 2 < (s.z1 + s.z2) / 2 ? s.z1 + 0.04 : s.z2 - 0.04
    const rail = new THREE.Group()
    const reach = 0.62 // and almost up to the ceiling
    const cx = dir > 0 ? s.x1 + (w * reach) / 2 : s.x2 - (w * reach) / 2
    rail.add(part(box((w * reach) / Math.cos(angle), 0.09, 0.11), paint(color.woodLight), [cx, (STORY * reach) / 2 + 0.95, z], [0, 0, dir * angle]))
    for (let i = 0; i < steps * reach; i++) rail.add(part(tube(0.028, 0.036, 0.88, 5), paint(color.wood), [dir > 0 ? s.x1 + tread * (i + 0.5) : s.x2 - tread * (i + 0.5), (i + 1) * rise + 0.4, z]))
    rail.add(part(box(0.16, 1.25, 0.16), paint(color.woodLight), [dir > 0 ? s.x1 + 0.02 : s.x2 - 0.02, 0.62, z]), part(new THREE.IcosahedronGeometry(0.12, 1), paint(color.mustard, 0.1), [dir > 0 ? s.x1 + 0.02 : s.x2 - 0.02, 1.34, z]))
    add(s.f, rail)
  }

  // The edge of the opening, between the ceiling below and the floor above.
  const [cx, cz, y] = [(s.x1 + s.x2) / 2, (s.z1 + s.z2) / 2, (WALL + STORY) / 2]
  const edge = look.core
  for (const k of [-1, 1]) {
    add(s.f, part(box(w + 0.1, STORY - WALL + 0.02, 0.05), edge, [cx, y, cz + k * (d / 2 + 0.02)]), part(box(0.05, STORY - WALL + 0.02, d), edge, [cx + k * (w / 2 + 0.02), y, cz]))
  }
}

/** Puts up the walls, floors, ceilings and stairs of the plan, with the finish of each room. */
export function raise(house: House, rooms: Room[], add: Add, look = timber()) {
  walls(house, rooms, add, look)
  floors(house, rooms, add)
  for (const s of house.stairs) stairs(house, s, add, look)
}
