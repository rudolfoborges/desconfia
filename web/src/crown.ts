import * as THREE from 'three'
import { ball, paint, part, tube } from './models'

const POINTS = 6

/** The crown of who won the last match: too big, too shiny and always about to fall. The base is at zero. */
export function crown() {
  const g = new THREE.Group()
  const gold = paint(0xf2bd45, 0.4)
  g.add(part(tube(0.165, 0.15, 0.075, 12), gold, [0, 0.037, 0]))
  const puff = part(ball(0.135, 1), paint(0xb23350, 0.12), [0, 0.075, 0])
  puff.scale.y = 0.75
  g.add(puff)
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2
    const [x, z] = [Math.sin(a), Math.cos(a)]
    g.add(part(new THREE.ConeGeometry(0.055, 0.15, 4), gold, [x * 0.16, 0.14, z * 0.16], [z * 0.22, 0, -x * 0.22]))
    g.add(part(ball(0.026, 0), paint(i % 2 ? 0x4fc4ac : 0xff6fa8, 0.35), [x * 0.178, 0.225, z * 0.178]))
  }
  g.visible = false
  return g
}

const turn = new THREE.Quaternion()
const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 0, -0.16))

/** Keeps the crown on the head: `head` is where the bone is, `facing` how far it is turned, `up` how much hat there is above it, and `wobble` how late it comes. */
export function balance(g: THREE.Group, head: THREE.Vector3, facing: THREE.Quaternion, up: THREE.Vector3, wobble: number) {
  g.position.copy(up).applyQuaternion(facing).add(head)
  g.quaternion.copy(facing).multiply(turn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, wobble * 0.5)).multiply(tilt)
  g.rotation.z += wobble
}
