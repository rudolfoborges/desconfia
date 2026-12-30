import type { Incoming } from './types'

// Who this person does not want to hear. It only changes this device, and the other side is never told.

const KEY = 'desconfia:blocked'
let place = ''
let ids = new Set<number>()
/** What the server calls whoever was blocked, to find the nickname inside the notices. */
const nicknames = new Map<number, string>()

/** There are no accounts, and a number only means somebody inside a room: each room starts clean. */
export function openList(room: string) {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { place?: string; ids?: number[] }
  ids = new Set(saved.place === room ? saved.ids : [])
  place = room
  nicknames.clear()
}

export const isBlocked = (id: number) => ids.has(id)

export function setBlocked(id: number, on: boolean) {
  if (on) ids.add(id)
  else ids.delete(id)
  localStorage.setItem(KEY, JSON.stringify({ place, ids: [...ids] }))
}

const alias = (id: number) => `Pessoa ${id}`

function rename(list: { id: number; name: string }[]) {
  for (const p of list) {
    if (!ids.has(p.id)) continue
    nicknames.set(p.id, p.name)
    p.name = alias(p.id)
  }
}

/** The nickname may be the offense. It goes away before the game reads the message, so that no screen has to remember it. */
export function hideNicknames(m: Incoming) {
  if (!ids.size) return
  const clean = (text: string) => {
    for (const [id, name] of nicknames) if (ids.has(id) && text === name) return alias(id)
    return text
  }
  if (m.t === 's') rename(m.players)
  else if (m.t === 'end') rename(m.ranking)
  else if (m.t === 'welcome' && m.end) rename(m.end.ranking)
  else if (m.t === 'note' && m.who) m.who = clean(m.who)
  else if (m.t === 'ev' && m.text) m.text = clean(m.text)
  else if (m.t === 'show' && m.names) m.names = m.names.map(clean)
}
