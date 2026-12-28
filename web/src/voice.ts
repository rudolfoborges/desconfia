import type { Sound } from './audio'
import { report } from './report'
import { squeak, type Squeak } from './squeak'
import { carries } from './outbreak'
import type { PlayerState, Spot } from './types'

// A conversa dentro do jogo: cada par de pessoas fala direto, e o servidor só leva os recados que ligam uma à outra.
// Quem tem o número menor sempre chama; quem chega depois avisa com "oi".

type Recado =
  | { k: 'oi' }
  | { k: 'chama' | 'atende'; call: string; sdp: string }
  | { k: 'rota'; call: string; ice: RTCIceCandidateInit }

interface Call {
  id: string
  pc: RTCPeerConnection
  /** Um recado por vez, na ordem em que chegou. */
  queue: Promise<unknown>
  ear?: { src: AudioNode; gain: GainNode; muffle: BiquadFilterNode; pan: StereoPannerNode; meter: AnalyserNode; tag: HTMLAudioElement; thin?: Squeak; times?: number; parrot?: Squeak }
  heard: number
}

function failed(what: string, error: unknown) {
  console.warn(`${what}:`, error)
  report('voice', error)
}

const WANTED = 'desconfia:microfone'
const LOUD = 0.012
/** A partir daqui, o assassino ouve. Conversa baixinha fica bem abaixo; risada passa com folga. */
const SHOUT = 0.06

export class Voice {
  status: 'off' | 'on' | 'asking' | 'blocked' = 'off'
  private you = 0
  /** Servidores que ajudam as vozes de casas diferentes a se encontrarem. */
  ice: RTCIceServer[] = []
  private calls = new Map<number, Call>()
  private greeted = new Set<number>()
  private mic?: MediaStreamTrack
  private ownMeter?: AnalyserNode
  private ownHeard = 0
  /** O barulho desta pessoa: agora, o da sala dela em silêncio e há quanto tempo passa do limite. */
  private own = 0
  private hush = 0.004
  private over = 0
  private samples = new Float32Array(512)

  constructor(private sound: Sound, private send: (to: number, data: string) => void) {}

  /** Entrou na sala, ou voltou para ela: as chamadas antigas não valem mais. */
  meet(you: number) {
    for (const id of [...this.calls.keys()]) this.drop(id)
    this.greeted.clear()
    this.you = you
  }

  /** Liga para quem está na sala e desliga de quem saiu. */
  sync(ids: number[]) {
    for (const id of [...this.calls.keys()]) if (!ids.includes(id)) this.drop(id)
    for (const id of [...this.greeted]) if (!ids.includes(id)) this.greeted.delete(id)
    for (const id of ids) {
      if (this.greeted.has(id)) continue
      this.greeted.add(id)
      if (this.you < id) void this.call(id)
      else this.tell(id, { k: 'oi' })
    }
  }

  private tell(to: number, m: Recado) {
    this.send(to, JSON.stringify(m))
  }

  private open(id: number, call: string) {
    this.drop(id)
    const pc = new RTCPeerConnection({ iceServers: this.ice })
    const c: Call = { id: call, pc, queue: Promise.resolve(), heard: 0 }
    this.calls.set(id, c)
    pc.onicecandidate = (e) => e.candidate && this.tell(id, { k: 'rota', call, ice: e.candidate.toJSON() })
    pc.ontrack = (e) => this.listen(c, e.track)
    pc.onconnectionstatechange = () => {
      // Caiu no meio: quem chama tenta de novo.
      if (pc.connectionState === 'failed' && this.calls.get(id) === c && this.you < id) setTimeout(() => this.calls.get(id) === c && void this.call(id), 1500)
    }
    return c
  }

  private async call(id: number) {
    const c = this.open(id, Math.random().toString(36).slice(2, 10))
    const line = c.pc.addTransceiver('audio', { direction: 'sendrecv' })
    // A pessoa pode sair, ou a ligação com o servidor cair, no meio de cada espera.
    const over = () => this.calls.get(id) !== c
    if (this.mic) await line.sender.replaceTrack(this.mic)
    if (over()) return
    try {
      await c.pc.setLocalDescription()
    } catch (e) {
      if (over()) return
      throw e
    }
    if (!over()) this.tell(id, { k: 'chama', call: c.id, sdp: c.pc.localDescription!.sdp })
  }

  async receive(from: number, data: string) {
    const m = JSON.parse(data) as Recado
    if (m.k === 'oi') {
      this.greeted.add(from)
      if (this.you < from) void this.call(from)
      else this.tell(from, { k: 'oi' }) // quem tem de chamar é o outro lado
      return
    }
    if (m.k === 'chama') this.open(from, m.call)
    const c = this.calls.get(from)
    if (!c || c.id !== m.call) return
    c.queue = c.queue.then(() => this.handle(from, c, m)).catch((e) => {
      if (c.pc.signalingState !== 'closed') failed('voz', e) // the other side reloaded the page, and there is already another call
    })
    await c.queue
  }

  private async handle(from: number, c: Call, m: Exclude<Recado, { k: 'oi' }>) {
    if (m.k === 'rota') return c.pc.addIceCandidate(m.ice)
    if (m.k === 'atende') return c.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp })
    await c.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp })
    const [line] = c.pc.getTransceivers()
    line.direction = 'sendrecv'
    if (this.mic) await line.sender.replaceTrack(this.mic)
    await c.pc.setLocalDescription()
    this.tell(from, { k: 'atende', call: c.id, sdp: c.pc.localDescription!.sdp })
  }

  private listen(c: Call, track: MediaStreamTrack) {
    const out = this.sound.voices()
    if (!out) return
    const { ctx, bus } = out
    const stream = new MediaStream([track])
    // O Chrome só entrega o som da chamada ao Web Audio se ela também estiver em um elemento de áudio.
    const tag = new Audio()
    tag.muted = true
    tag.srcObject = stream
    void tag.play().catch(() => {})
    const [gain, muffle, pan, meter] = [ctx.createGain(), ctx.createBiquadFilter(), ctx.createStereoPanner(), ctx.createAnalyser()]
    muffle.type = 'lowpass'
    muffle.frequency.value = 20000
    meter.fftSize = 512
    const src = ctx.createMediaStreamSource(stream)
    src.connect(meter)
    src.connect(muffle).connect(gain).connect(pan).connect(bus)
    c.ear = { src, gain, muffle, pan, meter, tag }
  }

  /**
   * Põe o microfone em uma ligação que já existe. Ninguém espera a resposta: se a ligação for refeita no meio,
   * o navegador nunca responde, e o botão do microfone ficaria travado.
   */
  private lend(c: Call) {
    c.pc.getTransceivers()[0]?.sender.replaceTrack(this.mic!).catch((e) => failed('voz', e))
  }

  private drop(id: number) {
    const c = this.calls.get(id)
    if (!c) return
    this.calls.delete(id)
    c.pc.close()
    c.ear?.pan.disconnect()
    c.ear?.thin?.stop()
    if (c.ear) c.ear.tag.srcObject = null
  }

  /** Liga o microfone sozinho, a não ser que a pessoa já tenha preferido ficar muda. */
  async autoStart() {
    if (this.status === 'off' && !this.mic && localStorage.getItem(WANTED) !== '0') await this.toggle()
  }

  /** Liga ou desliga o microfone. Devolve o que dizer quando não dá. */
  async toggle(): Promise<string | undefined> {
    if (this.status === 'asking') return
    if (this.mic) {
      this.status = this.status === 'on' ? 'off' : 'on'
      this.mic.enabled = this.status === 'on'
      localStorage.setItem(WANTED, this.status === 'on' ? '1' : '0')
      return
    }
    if (!navigator.mediaDevices) {
      this.status = 'blocked'
      return 'A voz só funciona em endereço seguro, que começa com https.'
    }
    this.status = 'asking'
    this.sound.talkMode(true) // antes de pedir: o Safari confere na hora
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      this.mic = stream.getAudioTracks()[0]
      this.mic.onended = () => {
        // Tiraram o fone ou outro aplicativo tomou o microfone.
        this.mic = undefined
        this.status = 'off'
        this.sound.talkMode(false)
      }
      const out = this.sound.voices()
      if (out) {
        this.ownMeter = out.ctx.createAnalyser()
        this.ownMeter.fftSize = 512
        out.ctx.createMediaStreamSource(stream).connect(this.ownMeter)
      }
      for (const c of this.calls.values()) this.lend(c)
      this.status = 'on'
      localStorage.setItem(WANTED, '1')
      return
    } catch (e) {
      failed('microfone', e)
      this.mic?.stop()
      this.mic = undefined
      this.sound.talkMode(false)
      this.status = 'blocked'
      return (e as Error).name === 'NotFoundError'
        ? 'Nenhum microfone encontrado. Você ainda ouve todo mundo.'
        : 'O navegador bloqueou o microfone. Libere nas permissões do site. Você ainda ouve todo mundo.'
    }
  }

  talking(id: number) {
    const now = performance.now()
    return id === this.you ? this.status === 'on' && now - this.ownHeard < 350 : now - (this.calls.get(id)?.heard ?? -1e9) < 350
  }

  /** How much higher the gas of the generator makes this voice. */
  gas: (p: PlayerState) => number = () => 1

  private power(meter?: AnalyserNode) {
    if (!meter) return 0
    meter.getFloatTimeDomainData(this.samples)
    let sum = 0
    for (const s of this.samples) sum += s * s
    return Math.sqrt(sum / this.samples.length)
  }

  /**
   * O barulho de quem está escondido: de 1 em diante, o assassino ouve. Sem microfone ligado, é undefined.
   * O ventilador e a rua ficam de fora, porque o limite sobe junto com o som de fundo.
   */
  noise(dt: number) {
    if (this.status !== 'on' || !this.ownMeter) return undefined
    const now = this.power(this.ownMeter)
    this.own += (now - this.own) * Math.min(1, dt * (now > this.own ? 12 : 5))
    this.hush += (now - this.hush) * Math.min(1, dt * (now < this.hush ? 3 : 0.04))
    const level = this.own / Math.max(SHOUT, Math.min(0.15, this.hush * 4))
    this.over = level >= 1 ? this.over + dt : 0
    return level
  }

  /** O barulho passou do limite e durou: um estalo ou uma batida na mesa não contam. */
  get gaveAway() {
    return this.over > 0.2
  }

  /** Quem tomou a sopa da voz fina soa fininho para os outros, e o gás do riso afina a voz de quem está perto. 1 é a voz de sempre. */
  private pitch(c: Call, times: number) {
    const ear = c.ear!
    if (times === (ear.times ?? 1)) return
    ear.times = times
    if (ear.thin) {
      ear.src.disconnect(ear.thin.input)
      ear.thin.stop()
      ear.thin = undefined
    } else ear.src.disconnect(ear.muffle)
    if (times === 1) {
      ear.src.connect(ear.muffle)
      return
    }
    ear.thin = squeak(ear.gain.context as AudioContext, times)
    ear.src.connect(ear.thin.input)
    ear.thin.output.connect(ear.muffle)
  }

  /** Whoever has the echo of the parrot is heard twice: the second time later, and by a parrot. */
  private echo(c: Call, on: boolean) {
    const ear = c.ear!
    if (on === !!ear.parrot) return
    if (ear.parrot) {
      ear.src.disconnect(ear.parrot.input)
      ear.parrot.stop()
      ear.parrot = undefined
      return
    }
    const ctx = ear.gain.context as AudioContext
    const [bird, later, nose, level] = [squeak(ctx, 1.6), ctx.createDelay(1), ctx.createBiquadFilter(), ctx.createGain()]
    later.delayTime.value = 0.42
    nose.type = 'bandpass'
    nose.frequency.value = 1700
    nose.Q.value = 0.8
    level.gain.value = 1.5
    bird.output.connect(later).connect(nose).connect(level).connect(ear.muffle)
    ear.src.connect(bird.input)
    ear.parrot = { ...bird, stop: () => (bird.stop(), level.disconnect()) }
  }

  /** Põe cada voz no lugar do corpo: longe fica baixa, e parede, piso e armário abafam. Só some para quem está com algodão no ouvido (deaf), porque os enigmas pedem conversa. */
  place(players: PlayerState[], me: Spot, yaw: number, inMatch: boolean, deaf = false) {
    const now = performance.now()
    const self = players.find((p) => p.id === this.you)
    if (this.status === 'on' && this.power(this.ownMeter) > LOUD) this.ownHeard = now
    let anyone = false
    for (const [id, c] of this.calls) {
      const p = players.find((p) => p.id === id)
      if (!c.ear || !p) continue
      if (this.power(c.ear.meter) > LOUD) c.heard = now
      this.pitch(c, !inMatch ? 1 : p.soup === 'fina' ? 1.75 : this.gas(p))
      this.echo(c, inMatch && carries(p.ill, 'echo'))
      anyone ||= this.talking(id)
      let [gain, pan, cut] = [1, 0, 20000]
      if (inMatch) {
        const [dx, dz] = [p.x - me.x, p.z - me.z]
        const flat = Math.hypot(dx, dz)
        const far = flat + Math.abs(p.f - me.f) * 5
        gain = Math.max(0.32, Math.min(1, 1.2 - far / 13))
        pan = flat < 0.3 ? 0 : ((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / flat) * 0.6
        if (p.f !== me.f) cut = 2200
        if (p.hide || self?.hide) cut = Math.min(cut, 1800)
        if (p.closet || self?.closet) cut = 750
      }
      if (deaf) gain = 0
      const { currentTime } = c.ear.gain.context
      c.ear.gain.gain.setTargetAtTime(gain, currentTime, 0.12)
      c.ear.pan.pan.setTargetAtTime(pan, currentTime, 0.12)
      c.ear.muffle.frequency.setTargetAtTime(cut, currentTime, 0.12)
    }
    this.sound.duck(anyone)
  }

  stop() {
    for (const id of [...this.calls.keys()]) this.drop(id)
    this.mic?.stop()
    this.mic = undefined
    this.status = 'off'
  }
}
