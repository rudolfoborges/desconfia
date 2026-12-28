import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { characterOf } from './characters'
import { ball, box, part } from './models'
import { Rig } from './rig'

// The gown of the hospital, for whoever has just left a wardrobe. It does not close at the back, and everybody knows what
// that means. The rule is in gown.go.

/** How far from the body the cloth hangs, and half of the opening at the back, from the shoulders to the hem. */
const cloth = { slack: [0.03, 0.045, 0.06, 0.085, 0.12, 0.15], open: [0.2, 0.28, 0.45, 0.62, 0.72, 0.78] }
const shorts = { slack: [0.012, 0.022, 0.03], open: [0, 0, 0] }

function pattern(back: string, ink: string, draw: (c: CanvasRenderingContext2D, x: number, y: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!
  c.fillStyle = back
  c.fillRect(0, 0, 64, 64)
  c.fillStyle = c.strokeStyle = ink
  draw(c, 16, 16)
  draw(c, 48, 48)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, flatShading: true })
}

let fabric: { gown: THREE.Material; shorts: THREE.Material; string: THREE.Material } | undefined
const fabrics = () =>
  (fabric ??= {
    gown: pattern('#a9dccb', '#4f9c8a', (c, x, y) => {
      c.fillRect(x - 7, y - 2, 14, 4)
      c.fillRect(x - 2, y - 7, 4, 14)
    }),
    shorts: pattern('#fbf6ea', '#d8283c', (c, x, y) => {
      c.beginPath()
      c.moveTo(x, y + 11)
      c.bezierCurveTo(x - 20, y - 4, x - 9, y - 15, x, y - 5)
      c.bezierCurveTo(x + 9, y - 15, x + 20, y - 4, x, y + 11)
      c.fill()
    }),
    string: new THREE.MeshLambertMaterial({ color: 0xf4f1ea, flatShading: true }),
  })

/** A tube around the body, a row of points for each height. It may stay open at the back, which is +z. */
function tube(rig: Rig, from: number, to: number, { slack, open }: typeof cloth, centre: THREE.Vector3) {
  const sides = 14
  const at: number[] = []
  const uv: number[] = []
  const index: number[] = []
  let [wide, deep] = [0, 0]
  slack.forEach((room, row) => {
    const t = row / (slack.length - 1)
    const y = from + (to - from) * t
    const ring = rig.ring(y)
    // Cloth hangs: below the widest point it only gets wider.
    wide = t > 0.4 ? Math.max(wide, ring.x + room) : ring.x + room
    deep = t > 0.4 ? Math.max(deep, ring.z + room) : ring.z + room
    for (let i = 0; i <= sides; i++) {
      const a = open[row] + (Math.PI * 2 - open[row] * 2) * (i / sides)
      at.push(ring.at.x - centre.x + Math.sin(a) * wide, y - centre.y, ring.at.z - centre.z + Math.cos(a) * deep)
      uv.push((i / sides) * 7, t * (from - to) * 6)
      if (row && i) {
        const [p, q] = [(row - 1) * (sides + 1) + i, row * (sides + 1) + i]
        index.push(p - 1, q - 1, p, p, q - 1, q)
      }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** One for each character that has already needed it: measuring a body is slow. */
const sewn = new Map<string, THREE.Group>()

/** The gown of a character, with the origin at the bone of the waist: it has to follow that bone. */
export function gownFor(id: string) {
  if (!sewn.has(id)) sewn.set(id, sew(new Rig(id, characterOf(id).height)))
  return sewn.get(id)!.clone()
}

/** `rig` has to be in the rest pose, with the feet at the origin. */
function sew(rig: Rig) {
  const g = new THREE.Group()
  const waist = rig.rest('Waist')
  const [neck, feet] = [rig.rest('Head').y, 0]
  const top = waist.y + (neck - waist.y) * 0.82
  const hem = feet + waist.y * 0.42
  const { gown, shorts: under, string } = fabrics()
  g.add(part(tube(rig, top, hem, cloth, waist), gown), part(tube(rig, waist.y + 0.02, waist.y * 0.6, shorts, waist), under))
  // Two bows, each one hanging on by itself
  const bows = [top - 0.05, waist.y + 0.03].map((y, i) => {
    const ring = rig.ring(y)
    const half = ring.x * (i ? 0.42 : 0.28)
    const bow = [
      box(half * 2, 0.018, 0.012),
      ball(0.034, 0).scale(1.5, 0.8, 0.5).translate(-0.045, 0.004, 0.01),
      ball(0.034, 0).scale(1.5, 0.8, 0.5).translate(0.045, 0.004, 0.01),
      box(0.016, 0.11, 0.01).rotateZ(0.3).translate(-0.022, -0.055, 0.008),
      box(0.016, 0.09, 0.01).rotateZ(-0.35).translate(0.02, -0.045, 0.008),
    ].map((p) => (p.index ? p.toNonIndexed() : p))
    return mergeGeometries(bow).translate(ring.at.x - waist.x, y - waist.y, ring.at.z - waist.z + ring.z + 0.05)
  })
  g.add(part(mergeGeometries(bows), string))
  return g
}
