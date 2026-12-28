import * as THREE from 'three'
import { moving } from './gadgets'
import { box, paint, part, tube } from './models'
import { bone, gold, ink, lettering } from './props'
import type { Prop } from './scenarios'

// The vials without labels, and the chart where somebody still normal writes them. The rules are in guinea.go.

/** In the order of the vials in the rack. The colour says nothing about what is inside. */
export const vialTints = [0x5fc98f, 0xeab13c, 0x8fa3e8, 0xd9607a, 0x4fc3d7, 0xb79bff, 0xd98452]

/** What each vial can do, in the order of `brews` in guinea.go. */
export const vialLabels = ['Cabeça grande', 'Cabeça pequena', 'Esticado', 'Encolhido', 'Largo', 'Fino', 'Só água']

/** What it tastes like. It never says what it does. */
export const vialTastes = ['meia de molho', 'moeda antiga', 'sabonete de hotel', 'segunda-feira', 'borracha escolar', 'chá de elevador', 'pilha usada']

export function vials(g: THREE.Group): Prop {
  const wood = paint(0x9a7046)
  const rack = new THREE.Group()
  rack.position.z = 0.17
  rack.add(part(box(0.98, 0.04, 0.16), wood, [0, 0.02, 0]), part(box(0.98, 0.03, 0.14), wood, [0, 0.17, 0]))
  for (const s of [-1, 1]) rack.add(part(box(0.03, 0.18, 0.16), wood, [s * 0.475, 0.09, 0]))
  vialTints.forEach((tint, i) => {
    const x = -0.39 + i * 0.13
    rack.add(part(tube(0.036, 0.036, 0.24, 8), paint(tint, 0.5), [x, 0.16, 0]), part(tube(0.028, 0.034, 0.05, 7), paint(0xc79257), [x, 0.305, 0]))
    for (const s of [-1, 1]) {
      const tag = lettering(String(i + 1), 0.07, 0.08)
      tag.position.set(x, 0.09, s * 0.082)
      tag.rotation.y = s > 0 ? 0 : Math.PI
      rack.add(tag)
    }
  })
  rack.add(part(box(0.83, 0.13, 0.02), ink(), [0, 0.42, 0]))
  // The counter has two sides, and people come from both.
  for (const s of [-1, 1]) {
    const sign = lettering('Prove antes de reclamar', 0.8, 0.1, { back: '#a8323f', front: '#ffffff' })
    sign.position.set(0, 0.42, s * 0.012)
    sign.rotation.y = s > 0 ? 0 : Math.PI
    rack.add(sign)
  }
  for (const s of [-1, 1]) rack.add(part(tube(0.01, 0.01, 0.2, 5), gold(), [s * 0.36, 0.3, -0.03]))
  g.add(rack)
  return { turn: 0 }
}

export function vialChart(g: THREE.Group): Prop {
  g.add(part(box(0.44, 0.58, 0.025), paint(0x9a7046, 0.1), [0, 0, 0.02]), part(box(0.38, 0.48, 0.012), bone(), [0, -0.02, 0.038]), part(box(0.16, 0.05, 0.04), gold(), [0, 0.27, 0.045]))
  const title = lettering('Quem é quem', 0.34, 0.07)
  title.position.set(0, 0.17, 0.046)
  g.add(title)
  const lines = vialTints.map((tint, i) => {
    const y = 0.11 - i * 0.05
    g.add(part(box(0.03, 0.03, 0.01), paint(tint, 0.5), [-0.15, y, 0.046]))
    const line = moving(g, 0.03, y, 0.046)
    line.add(part(box(0.24, 0.016, 0.008), ink()))
    return line
  })
  return {
    y: 1.45,
    // One line more for each vial that somebody has already named.
    gadget: { update: ({ things }) => lines.forEach((l, i) => (l.visible = !!((things.get('vial-chart')?.n ?? 0) & (1 << i)))) },
  }
}
