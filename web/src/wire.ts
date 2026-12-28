import type { Incoming } from './types'
import list from './wire-words.json'

// The server still speaks with its first ids, in Portuguese, and they are in the saved rooms. Only this file knows them: inside the game, every id is in English. The day the server changes its ids, this file goes away.

const words: Record<string, string> = list
/** The longest comes first, because `mesa-posta` is not a `mesa`. */
const known = new RegExp(`\\b(${Object.keys(words).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g')

export const toEnglish = (text: string) => text.replace(known, (word) => words[word])

const read = new Map<string, string>()
/** The way back, for the ids that the game sends. */
const original = new Map<string, string>()

function ours(id: string) {
  let name = read.get(id)
  if (name === undefined) {
    name = toEnglish(id)
    read.set(id, name)
    if (name !== id) original.set(name, id)
  }
  return name
}

const theirs = (id: string) => original.get(id) ?? id

// What the browser may send before it hears of it from the server: the characters and the plots already played.
for (const id of ['turista', 'atriz', 'detetive', 'magico', 'fortao', 'jantar', 'testamento', 'sessao', 'neve', 'casamento', 'inspetor']) ours(id)

/** The fields that carry ids. All the others are numbers, or text for the person to read. */
const fields = new Set([
  'id', 'kind', 'k', 'scenario', 'pick', 'light', 'letter', 'puzzle', 'question', 'doors', 'pot', 'tied', 'hides', 'notes',
  'character', 'hide', 'closet', 'soup', 'item', 'ill', 'shape', 'build',
])

function translate(value: unknown, isId: boolean): unknown {
  if (typeof value === 'string') return isId ? ours(value) : value
  if (Array.isArray(value)) return value.map((v) => translate(v, isId))
  if (!value || typeof value !== 'object') return value
  const out: Record<string, unknown> = {}
  for (const [key, v] of Object.entries(value)) out[key] = translate(v, fields.has(key))
  return out
}

/** The voice messages go from browser to browser, and the other one may still be on the page from before the change of names. */
const calls: Record<string, string> = { oi: 'hi', chama: 'offer', atende: 'answer', rota: 'route' }
const callsBack = Object.fromEntries(Object.entries(calls).map(([before, now]) => [now, before]))

function rename(data: string, names: Record<string, string>) {
  const m = JSON.parse(data) as { k: string }
  return JSON.stringify({ ...m, k: names[m.k] ?? m.k })
}

export function fromServer(data: string): Incoming {
  const m = JSON.parse(data) as Incoming
  if (m.t === 'signal') return { ...m, data: rename(m.data, calls) }
  return translate(m, false) as Incoming
}

export function toServer(message: Record<string, unknown>): string {
  const { id, data, plays } = message
  const m = { ...message }
  if (typeof id === 'string') m.id = theirs(id)
  if (typeof data === 'string') m.data = rename(data, callsBack)
  if (plays) m.plays = Object.fromEntries(Object.entries(plays).map(([plot, times]) => [theirs(plot), times]))
  return JSON.stringify(m)
}
