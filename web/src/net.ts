import type { Incoming } from './types'

/** Where the server is. Empty means the same address as the page, as at home. */
const api: string = import.meta.env.VITE_API ?? ''
const socket = api ? api.replace(/^http/, 'ws') : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`

/** The code of the room in a link, or in what the person typed. Empty when there is none. */
export function roomIn(text: string) {
  return (/\/s\/([a-z]{5})\b/i.exec(text) ?? /^\s*([a-z]{5})\s*$/i.exec(text))?.[1].toUpperCase() ?? ''
}

export async function createRoom(): Promise<string> {
  const res = await fetch(`${api}/api/rooms`, { method: 'POST' })
  if (!res.ok) throw new Error('O servidor está cheio. Tente de novo daqui a pouco.')
  return (await res.json()).code
}

/** Servers that help the voices find each other over the internet. Without them, the voice still works on the same network. */
export async function voiceServers(): Promise<RTCIceServer[]> {
  try {
    const { ice } = (await (await fetch(`${api}/api/voice`)).json()) as { ice: string[] }
    return ice.length ? [{ urls: ice }] : []
  } catch {
    return []
  }
}

/** The token tells who the person is in the room, to fall and come back to the same place. */
function tokenFor(code: string): string {
  // ?me=2 lets many tabs of the same browser play together.
  const key = `desconfia:${code}:${new URLSearchParams(location.search).get('me') ?? ''}`
  let token = localStorage.getItem(key)
  if (!token) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(key, token)
  }
  return token
}

const PLAYED = 'desconfia:plays'

/** How many times this device has played each plot. The server picks the one the group has played the least. */
export function plays(): Record<string, number> {
  const saved = localStorage.getItem(PLAYED)
  if (saved) return JSON.parse(saved)
  // Whoever was in a room before this count existed can only have played the first plot.
  const old = Object.keys(localStorage).some((k) => /^desconfia:[A-Z]{5}:/.test(k))
  const first: Record<string, number> = old ? { crime: 1 } : {}
  localStorage.setItem(PLAYED, JSON.stringify(first)) // from now on, being in a room does not count as having played
  return first
}

export function countPlay(plot: string) {
  const all = plays()
  localStorage.setItem(PLAYED, JSON.stringify({ ...all, [plot]: (all[plot] ?? 0) + 1 }))
}

export class Connection {
  private ws?: WebSocket
  private wait = 400
  private timer = 0
  private stopped = false

  constructor(
    private code: string,
    private name: string,
    private onMessage: (m: Incoming) => void,
    private onStatus: (online: boolean) => void,
  ) {
    this.open()
    // A phone freezes the page in the background: when it is back, it connects again at once.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.stopped && this.ws?.readyState !== WebSocket.OPEN) this.open()
    })
  }

  private open() {
    clearTimeout(this.timer)
    this.ws?.close()
    const known = plays() // before keeping the token of this room, that would make a new device look old
    const ws = new WebSocket(`${socket}/ws?room=${this.code}`)
    this.ws = ws
    ws.onopen = () => {
      ws.send(JSON.stringify({ t: 'hello', name: this.name, token: tokenFor(this.code), plays: known }))
    }
    ws.onmessage = (e) => {
      if (this.ws !== ws) return
      const m = JSON.parse(e.data) as Incoming
      if (m.t === 'welcome') {
        this.wait = 400
        this.onStatus(true)
      }
      if (m.t === 'gone' || m.t === 'full' || m.t === 'moved') this.stop()
      this.onMessage(m)
    }
    ws.onclose = () => {
      if (this.ws !== ws || this.stopped) return
      this.onStatus(false)
      this.timer = window.setTimeout(() => this.open(), this.wait)
      this.wait = Math.min(this.wait * 1.7, 4000)
    }
  }

  stop() {
    this.stopped = true
    clearTimeout(this.timer)
    this.ws?.close()
  }

  send(message: Record<string, unknown>) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message))
  }
}
