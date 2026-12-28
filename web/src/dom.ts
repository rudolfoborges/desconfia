/** Atalhos para montar a tela sem escrever HTML em texto. */

type Child = Node | string | null | undefined | false

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  for (const c of children) if (c) node.append(c)
  return node
}

export function button(text: string, cls: string, onClick: () => void) {
  const b = el('button', cls, text)
  b.type = 'button'
  b.addEventListener('click', onClick)
  return b
}

const NS = 'http://www.w3.org/2000/svg'

/** A piece of a drawing. */
export function shape<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, ...children: SVGElement[]) {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  node.append(...children)
  return node
}
