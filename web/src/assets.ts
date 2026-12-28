import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import lines from './lines.json'

/** Everything in public/audio, public/img and public/models, with its size in bytes. It comes from vite.config.ts. */
declare const __ASSETS__: Record<string, number>

const images = new Map<string, HTMLImageElement>()
const models = new Map<string, THREE.Object3D>()
const sounds = new Map<string, AudioBuffer>()
/** The lines and the music stay as they came, compressed. All of them open take half a gigabyte, too much for a phone. */
const packed = new Map<string, ArrayBuffer>()
const isPacked = (name: string) => name in lines || name.startsWith('music')
/** The last ones that were opened: two songs, and the line that comes next. */
const opened = new Map<string, Promise<AudioBuffer | undefined>>()
const OPEN = 4

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const decoder = new OfflineAudioContext(1, 1, 44100) // decodes before the first touch, with no need of permission

function need<T>(map: Map<string, T>, name: string) {
  const found = map.get(name)
  if (!found) throw new Error(`falta o arquivo ${name}`)
  return found
}

export const image = (name: string) => need(images, name)
/** The original, in the rest pose. Whoever animates it works on a copy. */
export const model = (name: string) => need(models, name)
/** A piece of the model, by its name in the GLB. The furniture is already in meters, with the front to +z. */
export function piece(file: string, name = file) {
  // The loader renames a piece that has the name of the file, and leaves the original name in userData.
  let found: THREE.Object3D | undefined
  model(file).traverse((o) => { if (o.userData.name === name) found ??= o })
  if (!found) throw new Error(`${file}.glb não tem a peça ${name}`)
  return found.clone()
}
/** A piece of furniture that is only the model. */
export const whole = (name: string) => (_w: number, _h: number, _d: number, g: THREE.Object3D) => void g.add(piece(name))

export const hasModel = (name: string) => models.has(name)
/** An effect. They are always open, because they have to sound at once. */
export const audio = (name: string) => sounds.get(name)
export const hasAudio = (name: string) => sounds.has(name) || packed.has(name)
/** A line or a music, opened now. Nothing comes if it has not arrived yet or came broken. */
export function openAudio(name: string): Promise<AudioBuffer | undefined> {
  const data = packed.get(name)
  if (!data) return Promise.resolve(sounds.get(name))
  // Decoding empties what it is given, so it gets a copy.
  const buffer = opened.get(name) ?? decoder.decodeAudioData(data.slice(0)).catch(() => undefined)
  opened.delete(name)
  opened.set(name, buffer)
  if (opened.size > OPEN) opened.delete(opened.keys().next().value!)
  return buffer
}

const keep: Record<string, (name: string, data: ArrayBuffer) => Promise<unknown>> = {
  async audio(name, data) {
    if (isPacked(name)) packed.set(name, data)
    else sounds.set(name, await decoder.decodeAudioData(data))
  },
  async img(name, data) {
    const img = new Image()
    img.src = URL.createObjectURL(new Blob([data], { type: 'image/jpeg' }))
    await img.decode()
    images.set(name, img)
  },
  async models(name, data) {
    const { scene } = await gltf.parseAsync(data, '')
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const { map, side } = o.material as THREE.MeshStandardMaterial
      o.material = new THREE.MeshLambertMaterial({ map, side, flatShading: true })
      o.frustumCulled = false // the box of the model is the one of the rest pose, and would hide it in the middle of a fall
    })
    models.set(name, scene)
  },
}

async function download(url: string, onBytes: (n: number) => void) {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`)
  const reader = res.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    chunks.push(part.value)
    onBytes(part.value.length)
  }
  return new Blob(chunks).arrayBuffer()
}

const done = new Set<string>()

/** The long lines of the butler, the ghost and the parrot come later, in the background. Without them, the captions already tell everything. The ones that open the match and the ones of the blackout do not wait. */
const late = (url: string) => /^\/audio\/(dica-(?!apagao|falta-lugar|comeco|sabotador)|fantasma-|papagaio-|gripe-|owner-|inspector-|pilot-)/.test(url)

async function loadLate() {
  const queue = Object.keys(__ASSETS__).filter((url) => late(url) && !done.has(url))
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const [, kind, name] = /^\/(\w+)\/(.+)\.\w+$/.exec(url)!
      try {
        await keep[kind](name, await download(url, () => {}))
        done.add(url)
      } catch {
        await new Promise((r) => setTimeout(r, 3000)) // one line less does not stop the game
      }
    }
  }
  await Promise.all([worker(), worker()])
}

/** Downloads and prepares everything. It gives up if a file fails three times, and calling it again goes on from there. */
export async function loadAll(onProgress: (part: number) => void) {
  const total = Object.entries(__ASSETS__).reduce((sum, [url, size]) => sum + (late(url) ? 0 : size), 0)
  let failed = false
  let bytes = [...done].reduce((sum, url) => sum + __ASSETS__[url], 0)
  const queue = Object.keys(__ASSETS__).filter((url) => !late(url) && !done.has(url)).sort((a, b) => __ASSETS__[b] - __ASSETS__[a])

  const fetchOne = async (url: string) => {
    const [, kind, name] = /^\/(\w+)\/(.+)\.\w+$/.exec(url)!
    for (let attempt = 1; ; attempt++) {
      let got = 0
      try {
        const data = await download(url, (n) => {
          got += n
          bytes += n
          if (!failed) onProgress(Math.min(1, bytes / total)) // the downloads still running do not erase the warning of the failure
        })
        await keep[kind](name, data)
        done.add(url)
        return
      } catch (e) {
        bytes -= got
        if (attempt === 3) throw e
        await new Promise((r) => setTimeout(r, attempt * 1000))
      }
    }
  }
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) await fetchOne(url)
  }
  try {
    await Promise.all(Array.from({ length: 6 }, worker))
  } catch (e) {
    failed = true
    queue.length = 0
    throw e
  }
  void loadLate()
}
