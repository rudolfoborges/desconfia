import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

/** Tudo o que existe em public/audio, public/img e public/models, com o tamanho em bytes. Vem do vite.config.ts. */
declare const __ASSETS__: Record<string, number>

const images = new Map<string, HTMLImageElement>()
const models = new Map<string, THREE.Object3D>()
const sounds = new Map<string, AudioBuffer>()

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const decoder = new OfflineAudioContext(1, 1, 44100) // decodifica antes do primeiro toque, sem precisar de permissão

function need<T>(map: Map<string, T>, name: string) {
  const found = map.get(name)
  if (!found) throw new Error(`falta o arquivo ${name}`)
  return found
}

export const image = (name: string) => need(images, name)
/** O original, com a pose parada. Quem for animar trabalha em uma cópia. */
export const model = (name: string) => need(models, name)
/** Uma peça do modelo, pelo nome que ela tem no GLB. Os móveis já vêm em metros, de frente para +z. */
export function piece(file: string, name = file) {
  // The loader renames a piece that has the name of the file, and leaves the original name in userData.
  let found: THREE.Object3D | undefined
  model(file).traverse((o) => { if (o.userData.name === name) found ??= o })
  if (!found) throw new Error(`${file}.glb não tem a peça ${name}`)
  return found.clone()
}
/** Móvel que é só o modelo. */
export const whole = (name: string) => (_w: number, _h: number, _d: number, g: THREE.Object3D) => void g.add(piece(name))

export const hasModel = (name: string) => models.has(name)
export const audio = (name: string) => sounds.get(name)

const keep: Record<string, (name: string, data: ArrayBuffer) => Promise<unknown>> = {
  async audio(name, data) {
    sounds.set(name, await decoder.decodeAudioData(data))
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
      o.frustumCulled = false // a caixa do modelo é a da pose parada e sumiria com ele em plena queda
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

/** As falas compridas do mordomo, do falecido e do papagaio: chegam depois, por trás. Sem elas, a legenda já conta tudo.
 * As que abrem a partida e as do apagão não esperam. */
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
        await new Promise((r) => setTimeout(r, 3000)) // uma fala a menos não para o jogo
      }
    }
  }
  await Promise.all([worker(), worker()])
}

/** Baixa e prepara tudo. Se algum arquivo falhar três vezes, desiste; chamar de novo continua de onde parou. */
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
          if (!failed) onProgress(Math.min(1, bytes / total)) // os downloads que sobraram não apagam o aviso de falha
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
