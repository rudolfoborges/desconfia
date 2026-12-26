import * as THREE from 'three'
import { ball, color, paint, part, tube } from './models'

const brass = () => paint(0xd9952b, 0.22)

/** O sino de mesa que fica escondido na casa, com o cabo para cima e a base no zero. */
export function handBell() {
  const g = new THREE.Group()
  g.add(
    part(tube(0.05, 0.085, 0.1, 9), brass(), [0, 0.06, 0]),
    part(tube(0.085, 0.105, 0.03, 9), brass(), [0, 0.015, 0]),
    part(ball(0.055), brass(), [0, 0.108, 0]),
    part(tube(0.014, 0.018, 0.11, 6), paint(color.wood), [0, 0.2, 0]),
    part(ball(0.026), paint(color.wood), [0, 0.262, 0]),
  )
  return g
}

/** O guizo na coleira de quem perdeu a votação. Grande demais, para ver de longe. */
export function collarBell() {
  const g = new THREE.Group()
  g.add(
    part(new THREE.TorusGeometry(0.15, 0.024, 5, 12), paint(0xb23350, 0.12), [0, 0, 0], [Math.PI / 2 - 0.25, 0, 0]),
    part(ball(0.085), brass(), [0, -0.1, -0.16]),
    part(tube(0.088, 0.088, 0.016, 9), paint(color.iron), [0, -0.1, -0.16]),
    part(ball(0.02), paint(0x20141f), [0, -0.165, -0.2]),
  )
  return g
}
