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
