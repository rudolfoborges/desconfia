import * as THREE from 'three'

// The walls and floors of the ship, drawn in code while it is in blocks. No file to download.

const made = new Map<string, THREE.MeshLambertMaterial>()

function pattern(key: string, draw: (c: CanvasRenderingContext2D, size: number) => void) {
  let m = made.get(key)
  if (!m) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    draw(canvas.getContext('2d')!, 256)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 4
    m = new THREE.MeshLambertMaterial({ map })
    made.set(key, m)
  }
  return m
}

const fill = (c: CanvasRenderingContext2D, tint: string, x = 0, y = 0, w = 256, h = 256) => {
  c.fillStyle = tint
  c.fillRect(x, y, w, h)
}

/** Wide stripes with a thin line between them, like the wallpaper of who paid too much for the trip. */
export const stripes = (base: string, other: string, line: string) => pattern(`stripes:${base}`, (c) => {
  fill(c, base)
  for (let x = 0; x < 256; x += 64) {
    fill(c, other, x, 0, 32, 256)
    fill(c, line, x + 30, 0, 3, 256)
    fill(c, line, x - 1, 0, 3, 256)
  }
})

/** Wet sand, combed by the wind, with a bit of shell here and there. */
export const ripples = (base: string, dark: string, light: string) => pattern(`ripples:${base}`, (c) => {
  fill(c, base)
  c.lineWidth = 3
  for (let y = 8; y < 256; y += 16) {
    for (const [tint, down] of [[dark, 0], [light, 4]] as const) {
      c.strokeStyle = tint
      c.beginPath()
      for (let x = 0; x <= 256; x += 8) c.lineTo(x, y + down + Math.sin((x / 256) * Math.PI * 4 + y * 0.4) * 4)
      c.stroke()
    }
  }
  for (let i = 0; i < 90; i++) fill(c, i % 3 ? dark : light, (i * 97) % 256, (i * 61) % 256, 3, 3)
})

/** Little fish, and one of them goes the wrong way. */
export const fishes = (base: string, fish: string) => pattern(`fishes:${base}`, (c) => {
  fill(c, base)
  c.fillStyle = fish
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 3; i++) {
      const [x, y] = [((i + (row % 2) / 2) * 85 + 26) % 256, row * 64 + 32]
      const way = row === 2 && i === 1 ? -1 : 1
      c.beginPath()
      c.ellipse(x, y, 13, 7, 0, 0, 7)
      c.fill()
      c.beginPath()
      c.moveTo(x - way * 10, y)
      c.lineTo(x - way * 21, y - 7)
      c.lineTo(x - way * 21, y + 7)
      c.fill()
    }
  }
})

/** Long boards, with the joints out of step. */
export const planks = (base: string, dark: string, light: string) => pattern(`planks:${base}`, (c) => {
  fill(c, base)
  for (let i = 0; i < 8; i++) {
    if (i % 3 === 1) fill(c, light, 0, i * 32, 256, 32)
    fill(c, dark, 0, i * 32, 256, 3)
    fill(c, dark, (i * 97) % 256, i * 32, 3, 32)
  }
})

export const diamonds = (base: string, other: string) => pattern(`diamonds:${base}`, (c) => {
  fill(c, base)
  c.fillStyle = other
  for (const [x, y] of [[64, 64], [192, 192]]) {
    c.beginPath()
    for (const [dx, dy] of [[0, -34], [34, 0], [0, 34], [-34, 0]]) c.lineTo(x + dx, y + dy)
    c.fill()
  }
})

/** Metal plates with rivets. */
export const plates = (base: string, line: string) => pattern(`plates:${base}`, (c) => {
  fill(c, base)
  for (const at of [0, 128]) {
    fill(c, line, at, 0, 3, 256)
    fill(c, line, 0, at, 256, 3)
  }
  for (let i = 0; i < 8; i++) for (const at of [10, 138]) {
    fill(c, line, i * 32 + 14, at, 5, 5)
    fill(c, line, at, i * 32 + 14, 5, 5)
  }
})
