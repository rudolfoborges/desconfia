import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { isTouch } from './input'
import type { Killer } from './killer'
import { STORY } from './plan'
import { shaftOf } from './shell'
import { camera, renderer } from './stage'
import type { House, Rect, Spot } from './types'

// The dark light of some places: lamps with shadows, the shadow of the killer on the wall, and a floor that reflects.
// It costs, so it gives up one thing at a time when the device cannot keep up.

/** The mood of a dark place. */
export interface Dusk {
  /** The color of the lamps, and how much stronger than without shadows. */
  lamp: number
  glare: number
  /** How wide they open, in radians, and how soft the edge is. */
  cone: [angle: number, soft: number]
  /** The light behind the killer. */
  back: number
  /** What fills the dark, from above and from below, and how much of it with the power out and on. */
  sky: number
  ground: number
  day: [out: number, on: number]
  /** How much is left of the flashlight, with the power out and on. */
  torch: [out: number, on: number]
  /** What is far away. */
  fog: number
  beyond: number
  density: number
  /** How each floor reflects: with puddles, or all of it, like waxed wood. Without either, it does not. */
  shine: Record<number, 'wet' | 'waxed'>
  /** The parts of a floor that reflect, when the rest of it is carpet. */
  only?: Record<number, Rect[]>
  /** How much of the shine the wax has, with the power out and on. All of it, when missing. */
  wax?: [out: number, on: number]
  /** There are many small lights, such as stars. Without more blur, the wax turns each one into a bunch of dots. */
  sparks?: boolean
}

/** What each level still has. A level takes everything of the ones below it. */
const [KILLER, MIRROR, LIVE] = [1, 2, 3]
/** Slower than this, in seconds a frame, and something goes away. */
const SLOW = 1 / 45
const PATIENCE = 90 // frames

const film = {
  name: 'Wet',
  uniforms: { wax: { value: 0 }, soft: { value: 0 }, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, eye: { value: new THREE.Vector3() }, texel: { value: 1 / 200 }, spots: { value: null } },
  vertexShader: `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vPos;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vPos = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  // Puddles come from the noise, and it reflects more the flatter you look at it. Wax has no puddles: only a blurred shine, that is almost nothing right under the eyes. Sharper or stronger than this, wood looks wet.
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D spots; uniform float wax; uniform float soft; uniform vec3 eye; uniform float texel; varying vec4 vUv; varying vec3 vPos;
    void main() {
      vec2 p = vPos.xz;
      float pool = smoothstep(0.47, 0.6, texture2D(spots, p * 0.05).r * 0.65 + texture2D(spots, p * 0.15 + 0.3).r * 0.35);
      vec2 rough = (texture2D(spots, p * 0.6).rg - 0.5) * 0.012 * (1.6 - pool);
      vec2 uv = vUv.xy / vUv.w + rough;
      float r = texel * mix(5.0, 1.2, pool);
      vec3 c = texture2D(tDiffuse, uv).rgb * 0.4;
      c += (texture2D(tDiffuse, uv + vec2(0.0, r)).rgb + texture2D(tDiffuse, uv - vec2(0.0, r)).rgb + texture2D(tDiffuse, uv + vec2(r, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(r, 0.0)).rgb) * 0.15;
      vec3 v = eye - vPos;
      float d = length(v);
      float flat_ = 0.28 + 0.72 * pow(1.0 - v.y / d, 2.0);
      float a = flat_ * mix(0.42, 1.0, pool);
      if (wax > 0.0) {
        c = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          float turn = float(i) * 2.4;
          c += texture2D(tDiffuse, vUv.xy / vUv.w + vec2(cos(turn), 1.8 * sin(turn)) * texel * 2.2 * sqrt(float(i) + 0.5), soft).rgb;
        }
        c *= vec3(1.0, 0.86, 0.7) / 12.0;
        a = wax * (0.06 + 0.6 * pow(1.0 - v.y / d, 2.0)) * (0.65 + 0.35 * texture2D(spots, p * 0.09).g);
      }
      gl_FragColor = vec4(c, a * exp(-d * d * 0.0016));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

/** Soft noise in two channels, that repeats at the edges. */
function noise(size = 128, cell = 8) {
  const at = (x: number, y: number, k: number) => {
    const s = Math.sin(((x + cell) % cell) * 127.1 + ((y + cell) % cell) * 311.7 + k * 74.7) * 43758.5
    return s - Math.floor(s)
  }
  const data = new Uint8Array(size * size * 4)
  const soft = (t: number) => t * t * (3 - 2 * t)
  for (let i = 0; i < size * size; i++) {
    const [u, v] = [((i % size) / size) * cell, (Math.floor(i / size) / size) * cell]
    const [x, y] = [Math.floor(u), Math.floor(v)]
    const [fx, fy] = [soft(u - x), soft(v - y)]
    for (let k = 0; k < 2; k++) {
      const top = at(x, y, k) * (1 - fx) + at(x + 1, y, k) * fx
      const low = at(x, y + 1, k) * (1 - fx) + at(x + 1, y + 1, k) * fx
      data[i * 4 + k] = 255 * (top * (1 - fy) + low * fy)
    }
    data[i * 4 + 3] = 255
  }
  const t = new THREE.DataTexture(data, size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

/** A plane with these parts of a floor, open where the stairs and the lift come from below. */
function surfaceOf(house: House, f: number, parts: Rect[]) {
  const loop = (q: Rect) => [[q.x1, q.z1], [q.x2, q.z1], [q.x2, q.z2], [q.x1, q.z2]].map(([x, z]) => new THREE.Vector2(x, -z))
  const holes = [...house.stairs.filter((s) => s.f === f - 1), ...shaftOf(house, f - 1)]
  const shapes = parts.map((r) => {
    const shape = new THREE.Shape(loop(r))
    for (const h of holes) if (h.x1 >= r.x1 && h.x2 <= r.x2 && h.z1 >= r.z1 && h.z2 <= r.z2) shape.holes.push(new THREE.Path(loop(h)))
    return shape
  })
  return new THREE.ShapeGeometry(shapes)
}

/** The walls alone, that nobody sees: they stop the light behind the killer from getting to the next room. */
function screens(house: House) {
  const g = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), house.boxes.length)
  const m = new THREE.Matrix4()
  let n = 0
  for (const b of house.boxes) {
    if (b.kind !== 'wall' && b.kind !== 'stair-side') continue
    m.makeScale(b.x2 - b.x1, b.h, b.z2 - b.z1).setPosition((b.x1 + b.x2) / 2, b.f * STORY + b.y + b.h / 2, (b.z1 + b.z2) / 2)
    g.setMatrixAt(n++, m)
  }
  g.count = n
  g.frustumCulled = false
  g.castShadow = true
  return g
}

/** Only what has a shape. A light would start to draw the whole house around it. */
function cast(body: THREE.Object3D, on: boolean) {
  body.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = on
  })
}

export class Gloom {
  level = isTouch ? MIRROR : LIVE
  private lamps: THREE.SpotLight[] = []
  private back: THREE.SpotLight
  private wet: Reflector
  private grounds = new Map<number, THREE.BufferGeometry>()
  private f = NaN
  private wide = 0
  /** The shadows of the lamps are drawn once, and again when something moves. */
  private stale = true
  private drawing = false
  private frames = 0
  private spent = 0
  private late = 0
  private turn = 0

  constructor(house: House, private root: THREE.Object3D, private torch: THREE.SpotLight, readonly dusk: Dusk) {
    this.back = new THREE.SpotLight(dusk.back, 0, 14, 0.85, 0.45, 1.2)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    for (const l of house.floors) this.grounds.set(l.f, surfaceOf(house, l.f, dusk.only?.[l.f] ?? [l]))
    this.wet = new Reflector(this.grounds.get(0)!, { shader: film, textureWidth: 64, textureHeight: 64, multisample: 0, clipBias: 0.003 })
    this.wet.rotation.x = -Math.PI / 2
    this.wet.frustumCulled = false
    // Every other frame is enough: the picture is soft, and it keeps the point of view it was taken from.
    const reflect = this.wet.onBeforeRender
    this.wet.onBeforeRender = (...all) => {
      if (this.turn++ % 2 === 0) reflect.apply(this.wet, all)
    }
    const m = this.wet.material as THREE.ShaderMaterial
    m.transparent = true
    m.depthWrite = false
    m.uniforms.spots.value = noise()
    if (dusk.sparks) {
      const { texture } = this.wet.getRenderTarget()
      texture.generateMipmaps = true
      texture.minFilter = THREE.LinearMipmapLinearFilter
      m.uniforms.soft.value = 2.5
    }
    this.back.castShadow = true
    this.back.shadow.mapSize.setScalar(512)
    this.back.shadow.bias = -0.003
    this.back.shadow.normalBias = 0.02
    this.back.shadow.camera.near = 0.4
    if (this.level === LIVE) {
      torch.castShadow = true
      torch.shadow.mapSize.setScalar(1024)
      torch.shadow.bias = -0.002
      torch.shadow.normalBias = 0.02
      torch.shadow.camera.near = 0.3
    }
    root.add(this.wet, this.back, this.back.target, screens(house))
    renderer.domElement.addEventListener('webglcontextrestored', this.redraw)
  }

  /** Everything that is not a piece of the house. The flashlight goes on to the next place, without shadows. */
  strike() {
    renderer.domElement.removeEventListener('webglcontextrestored', this.redraw)
    this.wet.dispose()
    ;(this.wet.material as THREE.ShaderMaterial).uniforms.spots.value.dispose()
    for (const g of this.grounds.values()) g.dispose()
    this.torch.castShadow = false
    this.torch.shadow.dispose()
    this.torch.shadow.map = null
    renderer.shadowMap.enabled = false
  }

  /** One of the few real lights, that goes from lamp to lamp. */
  light() {
    const l = new THREE.SpotLight(this.dusk.lamp, 0, 13, ...this.dusk.cone, 1.5)
    l.castShadow = true
    l.shadow.mapSize.setScalar(isTouch ? 512 : 1024)
    l.shadow.bias = -0.002
    l.shadow.normalBias = 0.03
    l.shadow.camera.near = 0.2
    l.shadow.autoUpdate = false
    this.lamps.push(l)
    this.root.add(l.target)
    return l
  }

  place(l: THREE.Light, x: number, y: number, z: number) {
    l.position.set(x, y + 0.2, z)
    ;(l as THREE.SpotLight).target.position.set(x, y - 2, z)
    this.stale = true
  }

  /** Something that casts a shadow is not where it was, or a phone took the picture away while the game was in the background. */
  readonly redraw = () => {
    this.stale = true
  }

  /** The light that comes behind him, close to the floor: his shadow gets to the wall before he does. */
  follow({ root: him, lamp }: Killer, floor: number, here: boolean) {
    const [s, c] = [Math.sin(him.rotation.y), Math.cos(him.rotation.y)]
    const { x, z } = him.position
    const at = (ahead: number, side: number, up: number, o: THREE.Object3D) => o.position.set(x - s * ahead + c * side, floor + up, z - c * ahead - s * side)
    at(-1.9, 0.8, 0.4, this.back)
    at(3.2, -0.9, 1.5, this.back.target)
    this.back.intensity = here && this.level >= KILLER ? 22 : 0
    lamp.intensity = Math.min(lamp.intensity, this.level >= KILLER ? 4.5 : 14) // his lantern would wash the shadow away
    cast(him, !this.drawing || this.level === LIVE)
  }

  /** Whoever walks around casts a shadow too, where the lamps are drawn at every frame. */
  shade(bodies: Iterable<THREE.Object3D>) {
    const on = this.level === LIVE
    for (const b of bodies) cast(b, on)
  }

  update(dt: number, me: Spot, power: number) {
    this.pace(dt)
    const live = this.level === LIVE
    // Everything casts only while the lamps are being drawn. After that, only he does.
    if (this.stale || this.drawing || live) {
      const on = this.stale || live
      // The floor under a lamp stops its light, so the other floors have nothing to cast.
      const lit = new Set([me.f, ...this.lamps.map((l) => Math.floor(l.position.y / STORY))])
      for (const f of this.root.children) {
        if (!f.userData.floor) continue
        const casts = on && lit.has(Math.round(f.position.y / STORY))
        f.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return
          o.receiveShadow = true
          o.castShadow = casts && !(o.material instanceof THREE.MeshBasicMaterial && o.material.transparent) // light has no shadow
        })
      }
      this.drawing = on
    }
    for (const l of this.lamps) l.shadow.needsUpdate = this.stale || live
    this.back.shadow.autoUpdate = this.level >= KILLER && this.back.intensity > 0 && (!this.drawing || live)
    this.torch.shadow.autoUpdate = live
    this.torch.shadow.intensity = live ? 1 : 0
    this.stale = false

    const shine = this.dusk.shine[me.f]
    this.wet.visible = this.level >= MIRROR && !!shine
    if (!this.wet.visible) return
    if (me.f !== this.f) {
      this.f = me.f
      this.wet.geometry = this.grounds.get(me.f)!
      this.wet.position.y = me.f * STORY + 0.006
    }
    const { width, height } = renderer.domElement
    const size = live ? 0.45 : 0.33
    if (this.wide !== width * size) {
      this.wide = width * size
      this.wet.getRenderTarget().setSize(Math.round(width * size), Math.round(height * size))
    }
    const { eye, texel, wax } = (this.wet.material as THREE.ShaderMaterial).uniforms
    const [out, on] = this.dusk.wax ?? [1, 1]
    wax.value = shine === 'waxed' ? out + (on - out) * power : 0
    camera.getWorldPosition(eye.value)
    texel.value = 1 / this.wide
  }

  /** Counts how long the frames take, and gives something up when they are slow for a while. It never goes back up. */
  private pace(dt: number) {
    if (dt > 0.25 || !this.level) return // the page was hidden
    this.spent += dt
    if (++this.frames < PATIENCE) return
    const slow = this.spent / this.frames > SLOW
    this.frames = this.spent = 0
    this.late = slow ? this.late + 1 : 0
    if (this.late < 2) return
    this.late = 0
    this.level--
    this.stale = true
    // With no shadow at all, the materials get simpler. They are built again, once.
    if (!this.level) for (const l of [...this.lamps, this.back, this.torch]) l.castShadow = false
  }
}
