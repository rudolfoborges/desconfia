import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { model as original } from './assets'

/** O braço descansa aberto em A, então o cotovelo dobra na diagonal. */
export const elbow = { L: new THREE.Vector3(1, -1, 0).normalize(), R: new THREE.Vector3(1, 1, 0).normalize() }

/**
 * Um personagem do Tripo pronto para animar por código.
 * As rotações são dadas nos eixos do personagem, não nos do osso: x positivo leva o membro para a frente,
 * y gira para a esquerda e z tomba para a esquerda. Assim a mesma animação serve para qualquer modelo.
 */
export class Rig {
  private joints = new Map<string, { bone: THREE.Object3D; before: THREE.Quaternion; after: THREE.Quaternion; rest: THREE.Vector3 }>()
  private turnTo = new THREE.Quaternion()
  private euler = new THREE.Euler()

  readonly model = new THREE.Group()

  /** `name` é o arquivo em public/models. O modelo sai com os pés no chão, olhando para -z e com a altura pedida em metros. */
  constructor(name: string, height: number) {
    const { model } = this
    const body = clone(original(name))
    body.rotation.y = Math.PI / 2 // o Tripo entrega a frente em +x
    body.scale.setScalar(height) // e a altura em 1
    model.add(body)
    model.updateMatrixWorld(true)
    model.traverse((bone) => {
      if (!(bone instanceof THREE.Bone) || !bone.parent) return
      const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion())
      this.joints.set(bone.name, { bone, before: parent.clone().invert(), after: parent.multiply(bone.quaternion), rest: bone.getWorldPosition(new THREE.Vector3()) })
    })
  }

  /** The highest point of the model in the rest pose, from the feet: where a crown goes. Asked before anything moves. */
  top() {
    const at = new THREE.Vector3()
    const high: THREE.Vector3[] = []
    let y = 0
    this.model.traverse((m) => {
      if (!(m instanceof THREE.SkinnedMesh)) return
      for (let i = 0; i < m.geometry.attributes.position.count; i++) {
        m.getVertexPosition(i, at).applyMatrix4(m.matrixWorld)
        y = Math.max(y, at.y)
        if (at.y > y - 0.05) high.push(at.clone())
      }
    })
    const near = high.filter((p) => p.y > y - 0.05)
    const middle = near.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(Math.max(1, near.length))
    return middle.setY(y)
  }

  /** The ellipse a belt needs, in the rest pose: where it is, and half of its width and depth. The arms stay out of it. */
  belt() {
    return this.ring(this.rest('Waist').y, /^(Hip|Pelvis|Waist|Spine)/)
  }

  /** The same ellipse at any height, with the legs in it. */
  ring(y: number, bones = /^(Hip|Pelvis|Waist|Spine)|Thigh|Calf/) {
    const around = this.around(bones, y)
    if (around.isEmpty()) around.setFromCenterAndSize(new THREE.Vector3(0, y, 0), new THREE.Vector3(0.4, 0, 0.4))
    const half = around.getSize(new THREE.Vector3()).multiplyScalar(0.5)
    return { at: around.getCenter(new THREE.Vector3()).setY(y), x: half.x, z: half.z }
  }

  /** Where the ears are in the rest pose, from the bone of the head: the left one is to -x. */
  ears(): [THREE.Vector3, THREE.Vector3] {
    const head = this.rest('Head')
    const y = head.y + (this.top().y - head.y) * 0.42
    const around = this.around(/^Head/, y)
    if (around.isEmpty()) around.setFromCenterAndSize(new THREE.Vector3(0, y, 0), new THREE.Vector3(0.3, 0, 0.3))
    const z = (around.min.z + around.max.z) / 2
    return [new THREE.Vector3(around.min.x, y, z).sub(head), new THREE.Vector3(around.max.x, y, z).sub(head)]
  }

  /** What these bones move, at this height. */
  private around(bones: RegExp, y: number) {
    const at = new THREE.Vector3()
    const around = new THREE.Box3()
    this.model.traverse((m) => {
      if (!(m instanceof THREE.SkinnedMesh)) return
      const { position, skinIndex, skinWeight } = m.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        let most = 0
        for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, most)) most = k
        if (!bones.test(m.skeleton.bones[skinIndex.getComponent(i, most)].name)) continue
        m.getVertexPosition(i, at).applyMatrix4(m.matrixWorld)
        if (Math.abs(at.y - y) < 0.09) around.expandByPoint(at)
      }
    })
    return around
  }

  bone(name: string) {
    return this.joints.get(name)?.bone
  }

  /** Onde o osso fica na pose parada, em metros a partir dos pés. */
  rest(name: string) {
    const j = this.joints.get(name)
    if (!j) throw new Error(`o modelo não tem o osso ${name}`)
    return j.rest
  }

  /** How far the bone is turned from its rest pose, in the axes of the world. */
  facing(name: string, out: THREE.Quaternion) {
    const j = this.joints.get(name)
    return j ? j.bone.getWorldQuaternion(out).multiply(this.turnTo.copy(j.after).invert()) : out.identity()
  }

  turn(name: string, x: number, y = 0, z = 0) {
    this.apply(name, this.turnTo.setFromEuler(this.euler.set(x, y, z)))
  }

  /** Gira em volta de um eixo qualquer do personagem. */
  bend(name: string, axis: THREE.Vector3, angle: number) {
    this.apply(name, this.turnTo.setFromAxisAngle(axis, angle))
  }

  private apply(name: string, q: THREE.Quaternion) {
    const j = this.joints.get(name)
    j?.bone.quaternion.copy(j.before).multiply(q).multiply(j.after)
  }
}
