import * as THREE from 'three'

// The walls and floors of the hospital, drawn in code while it is in blocks. No file to download.

const made = new Map<string, THREE.MeshLambertMaterial>()

/** The same dirt every time, so that a picture of the game can be compared with another. */
function dice(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function pattern(key: string, size: number, draw: (c: CanvasRenderingContext2D, random: () => number) => void) {
  let m = made.get(key)
  if (!m) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    draw(canvas.getContext('2d')!, dice(key.length * 977 + 7))
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 4
    m = new THREE.MeshLambertMaterial({ map })
    made.set(key, m)
  }
  return m
}

/** Damp that runs down the wall. */
function drips(c: CanvasRenderingContext2D, random: () => number, size: number, count: number, tint = '60,48,26') {
  for (let i = 0; i < count; i++) {
    const [x, y, h, w] = [random() * size, random() * size * 0.5, size * (0.15 + random() * 0.4), 3 + random() * 12]
    const fade = c.createLinearGradient(0, y, 0, y + h)
    fade.addColorStop(0, `rgba(${tint},.24)`)
    fade.addColorStop(1, `rgba(${tint},0)`)
    c.fillStyle = fade
    c.fillRect(x, y, w, h)
  }
}

/** A patch where the paint gave up. */
function peel(c: CanvasRenderingContext2D, random: () => number, x: number, y: number, size: number, tint: string) {
  c.fillStyle = tint
  c.beginPath()
  for (let k = 0; k < 13; k++) {
    const [a, r] = [(k / 13) * Math.PI * 2, size * (0.45 + random() * 0.6)]
    c.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r)
  }
  c.fill()
}

/** Paint above, tiles below and a line between them. The picture is 3.2 m tall, like the wall. */
export const ward = (above: string, below: string, joint: string, line: string) => pattern(`ward:${above}${below}`, 512, (c, random) => {
  c.fillStyle = above
  c.fillRect(0, 0, 512, 512)
  drips(c, random, 512, 24)
  for (let i = 0; i < 4; i++) peel(c, random, 60 + random() * 392, 40 + random() * 190, 14 + random() * 22, 'rgba(70,72,62,.55)')
  c.fillStyle = below
  c.fillRect(0, 300, 512, 212)
  c.fillStyle = joint
  for (let x = 0; x < 512; x += 32) c.fillRect(x, 300, 2, 212)
  for (let y = 300; y < 512; y += 26) c.fillRect(0, y, 512, 2)
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? 'rgba(20,30,28,.5)' : 'rgba(230,240,225,.16)' // one is missing, another is new
    c.fillRect(Math.floor(random() * 16) * 32 + 2, 300 + Math.floor(random() * 8) * 26 + 2, 30, 24)
  }
  c.fillStyle = line
  c.fillRect(0, 290, 512, 11)
  drips(c, random, 512, 8, '30,40,34')
})

/** Square tiles, two tones, some of them loose. */
export const checker = (one: string, other: string, joint: string) => pattern(`checker:${one}${other}`, 512, (c, random) => {
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      c.fillStyle = (i + j) % 2 ? one : other
      c.fillRect(i * 64, j * 64, 64, 64)
      c.fillStyle = `rgba(0,0,0,${random() * 0.16})`
      c.fillRect(i * 64, j * 64, 64, 64)
      c.strokeStyle = joint
      c.lineWidth = 2
      c.strokeRect(i * 64, j * 64, 64, 64)
      if (random() > 0.1) continue
      c.strokeStyle = 'rgba(12,18,18,.7)'
      c.beginPath()
      c.moveTo(i * 64 + 4, j * 64 + random() * 60)
      c.lineTo(i * 64 + 30, j * 64 + random() * 60)
      c.lineTo(i * 64 + 62, j * 64 + random() * 60)
      c.stroke()
    }
  }
  for (let i = 0; i < 9; i++) peel(c, random, random() * 512, random() * 512, 12 + random() * 34, 'rgba(26,30,24,.16)')
})

/** Bare concrete, with the marks of the boards. */
export const concrete = (base: string) => pattern(`concrete:${base}`, 512, (c, random) => {
  c.fillStyle = base
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 700; i++) {
    c.fillStyle = `rgba(${random() > 0.5 ? '0,0,0' : '220,230,220'},${random() * 0.07})`
    c.fillRect(random() * 512, random() * 512, 4 + random() * 26, 2 + random() * 10)
  }
  c.fillStyle = 'rgba(0,0,0,.28)'
  for (let y = 0; y < 512; y += 128) c.fillRect(0, y, 512, 3)
  drips(c, random, 512, 16)
})
