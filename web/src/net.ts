import type { Incoming } from './types'

/** Onde fica o servidor. Vazio quer dizer no mesmo endereço da página, como em casa. */
const api: string = import.meta.env.VITE_API ?? ''
const socket = api ? api.replace(/^http/, 'ws') : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`

export async function createRoom(scenario: string): Promise<string> {
  const res = await fetch(`${api}/api/rooms?cenario=${scenario}`, { method: 'POST' })
  if (!res.ok) throw new Error('O servidor está cheio. Tente de novo daqui a pouco.')
  return (await res.json()).code
}

/** Servidores que ajudam as vozes a se encontrarem pela internet. Sem eles, a voz ainda funciona na mesma rede. */
export async function voiceServers(): Promise<RTCIceServer[]> {
  try {
    const { ice } = (await (await fetch(`${api}/api/voz`)).json()) as { ice: string[] }
    return ice.length ? [{ urls: ice }] : []
  } catch {
    return []
  }
}

/** O token identifica a pessoa na sala, para ela cair e voltar ao mesmo lugar. */
function tokenFor(code: string): string {
  // ?eu=2 permite testar com várias abas do mesmo navegador.
  const key = `desconfia:${code}:${new URLSearchParams(location.search).get('eu') ?? ''}`
  let token = localStorage.getItem(key)
  if (!token) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(key, token)
  }
  return token
}

const PLAYED = 'desconfia:enredos'

/** Quantas vezes este aparelho já jogou cada enredo. O servidor escolhe o que o grupo jogou menos. */
export function plays(): Record<string, number> {
  const saved = localStorage.getItem(PLAYED)
  if (saved) return JSON.parse(saved)
  // Quem já entrou em alguma sala antes de existir esta conta só pode ter jogado o primeiro enredo.
  const old = Object.keys(localStorage).some((k) => /^desconfia:[A-Z]{5}:/.test(k))
  const first: Record<string, number> = old ? { crime: 1 } : {}
  localStorage.setItem(PLAYED, JSON.stringify(first)) // daqui em diante, entrar em uma sala não conta como já ter jogado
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
    // Celular congela a página em segundo plano: ao voltar, reconecta na hora.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.stopped && this.ws?.readyState !== WebSocket.OPEN) this.open()
    })
  }

  private open() {
    clearTimeout(this.timer)
    this.ws?.close()
    const known = plays() // antes de guardar o token desta sala, que marcaria um aparelho novo como antigo
    const ws = new WebSocket(`${socket}/ws?sala=${this.code}`)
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
