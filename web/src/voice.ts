import type { Sound } from './audio'
import { report } from './report'
import { squeak, type Squeak } from './squeak'
import { carries } from './outbreak'
import type { PlayerState, Spot } from './types'

// The conversation inside the game: each pair talks directly, and the server only carries the messages that connect them. The smaller number always calls; whoever arrives later says "hi".

type Signal =
  | { k: 'hi' }
  | { k: 'offer' | 'answer'; call: string; sdp: string }
  | { k: 'route'; call: string; ice: RTCIceCandidateInit }

/** The other person may still be on the page from before the names were in English. */
const before: Record<string, Signal['k']> = { oi: 'hi', chama: 'offer', atende: 'answer', rota: 'route' }

interface Call {
  id: string
  pc: RTCPeerConnection
  /** One message at a time, in the order it came. */
  queue: Promise<unknown>
  ear?: { src: AudioNode; gain: GainNode; muffle: BiquadFilterNode; pan: StereoPannerNode; meter: AnalyserNode; tag: HTMLAudioElement; thin?: Squeak; times?: number; parrot?: Squeak }
  heard: number
}

function failed(what: string, error: unknown) {
  console.warn(`${what}:`, error)
  report('voice', error)
}

const WANTED = 'desconfia:microphone'
const LOUD = 0.012
/** From here on, the killer hears it. A quiet conversation is well below, and a laugh goes well over it. */
const SHOUT = 0.06

export class Voice {
  status: 'off' | 'on' | 'asking' | 'blocked' = 'off'
  private you = 0
  /** Servers that help the voices of different houses find each other. */
  ice: RTCIceServer[] = []
  private calls = new Map<number, Call>()
  private greeted = new Set<number>()
  private mic?: MediaStreamTrack
  private ownMeter?: AnalyserNode
  private ownHeard = 0
  /** The noise of this person: the one of now, the one of the quiet room and for how long it has been over the limit. */
  private own = 0
  private hush = 0.004
  private over = 0
  private samples = new Float32Array(512)
  /** Says who was blocked: none of the two hears the other. */
  shut: (id: number) => boolean = () => false

  constructor(private sound: Sound, private send: (to: number, data: string) => void) {}

  /** Came into the room, or back to it: the old calls are not good anymore. */
  meet(you: number) {
    for (const id of [...this.calls.keys()]) this.drop(id)
    this.greeted.clear()
    this.you = you
  }

  /** Calls who is in the room and hangs up on who left. */
  sync(ids: number[]) {
    for (const id of [...this.calls.keys()]) if (!ids.includes(id)) this.drop(id)
    for (const id of [...this.greeted]) if (!ids.includes(id)) this.greeted.delete(id)
    for (const id of ids) {
      if (this.greeted.has(id)) continue
      this.greeted.add(id)
      if (this.you < id) void this.call(id)
      else this.tell(id, { k: 'hi' })
    }
  }

  private tell(to: number, m: Signal) {
    this.send(to, JSON.stringify(m))
  }

  private open(id: number, call: string) {
    this.drop(id)
    const pc = new RTCPeerConnection({ iceServers: this.ice })
    const c: Call = { id: call, pc, queue: Promise.resolve(), heard: 0 }
    this.calls.set(id, c)
    pc.onicecandidate = (e) => e.candidate && this.tell(id, { k: 'route', call, ice: e.candidate.toJSON() })
    pc.ontrack = (e) => this.listen(c, e.track)
    pc.onconnectionstatechange = () => {
      // It dropped halfway: whoever calls tries again.
      if (pc.connectionState === 'failed' && this.calls.get(id) === c && this.you < id) setTimeout(() => this.calls.get(id) === c && void this.call(id), 1500)
    }
    return c
  }

  private async call(id: number) {
    const c = this.open(id, Math.random().toString(36).slice(2, 10))
    const line = c.pc.addTransceiver('audio', { direction: 'sendrecv' })
    // The person may leave, or the connection to the server may drop, in the middle of each wait.
    const over = () => this.calls.get(id) !== c
    if (this.mic && !this.shut(id)) await line.sender.replaceTrack(this.mic)
    if (over()) return
    try {
      await c.pc.setLocalDescription()
    } catch (e) {
      if (over()) return
      throw e
    }
    if (!over()) this.tell(id, { k: 'offer', call: c.id, sdp: c.pc.localDescription!.sdp })
  }

  async receive(from: number, data: string) {
    const m = JSON.parse(data) as Signal
    m.k = before[m.k] ?? m.k
    if (m.k === 'hi') {
      this.greeted.add(from)
      if (this.you < from) void this.call(from)
      else this.tell(from, { k: 'hi' }) // it is the other side that has to call
      return
    }
    if (m.k === 'offer') this.open(from, m.call)
    const c = this.calls.get(from)
    if (!c || c.id !== m.call) return
    c.queue = c.queue.then(() => this.handle(from, c, m)).catch((e) => {
      if (c.pc.signalingState !== 'closed') failed('voice', e) // the other side reloaded the page, and there is already another call
    })
    await c.queue
  }

  private async handle(from: number, c: Call, m: Exclude<Signal, { k: 'hi' }>) {
    if (m.k === 'route') return c.pc.addIceCandidate(m.ice)
    if (m.k === 'answer') return c.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp })
    await c.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp })
    const [line] = c.pc.getTransceivers()
    line.direction = 'sendrecv'
    if (this.mic && !this.shut(from)) await line.sender.replaceTrack(this.mic)
    await c.pc.setLocalDescription()
    this.tell(from, { k: 'answer', call: c.id, sdp: c.pc.localDescription!.sdp })
  }

  private listen(c: Call, track: MediaStreamTrack) {
    const out = this.sound.voices()
    if (!out) return
    const { ctx, bus } = out
    const stream = new MediaStream([track])
    // Chrome only gives the sound of the call to Web Audio if it is also in an audio element.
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

  /** Puts the microphone in a connection that already exists. Nobody waits for the answer: if the connection is made again halfway, the browser never answers, and the button of the microphone would be stuck. */
  private lend(id: number, c: Call) {
    c.pc.getTransceivers()[0]?.sender.replaceTrack(this.shut(id) ? null : this.mic!).catch((e) => failed('voice', e))
  }

  /** Somebody was blocked or unblocked in the middle of the conversation. */
  sort() {
    if (this.mic) for (const [id, c] of this.calls) this.lend(id, c)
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

  /** Turns the microphone on by itself, unless the person has already chosen to be mute. */
  async autoStart() {
    if (this.status === 'off' && !this.mic && localStorage.getItem(WANTED) !== '0') await this.toggle()
  }

  /** Turns the microphone on or off. Returns what to say when it is not possible. */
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
    this.sound.talkMode(true) // before asking: Safari checks it right then
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      this.mic = stream.getAudioTracks()[0]
      this.mic.onended = () => {
        // The headset was unplugged, or another app took the microphone.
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
      this.sort()
      this.status = 'on'
      localStorage.setItem(WANTED, '1')
      return
    } catch (e) {
      failed('microphone', e)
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

  /** The noise of whoever is hidden: from 1 on, the killer hears it. Without a microphone, it is undefined. The fan and the street stay out of it, because the limit goes up with the background noise. */
  noise(dt: number) {
    if (this.status !== 'on' || !this.ownMeter) return undefined
    const now = this.power(this.ownMeter)
    this.own += (now - this.own) * Math.min(1, dt * (now > this.own ? 12 : 5))
    this.hush += (now - this.hush) * Math.min(1, dt * (now < this.hush ? 3 : 0.04))
    const level = this.own / Math.max(SHOUT, Math.min(0.15, this.hush * 4))
    this.over = level >= 1 ? this.over + dt : 0
    return level
  }

  /** The noise went over the limit and lasted: a click or a knock on the table do not count. */
  get gaveAway() {
    return this.over > 0.2
  }

  /** Whoever had the soup of the high voice sounds high to the others, and the laughing gas makes the voice of whoever is near higher. 1 is the usual voice. */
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

  /** Puts each voice where the body is: far away it is quiet, and a wall, a floor or a wardrobe muffles it. It only goes away for whoever has cotton in the ears (deaf), because the puzzles ask for conversation. */
  place(players: PlayerState[], me: Spot, yaw: number, inMatch: boolean, deaf = false) {
    const now = performance.now()
    const self = players.find((p) => p.id === this.you)
    if (this.status === 'on' && this.power(this.ownMeter) > LOUD) this.ownHeard = now
    let anyone = false
    for (const [id, c] of this.calls) {
      const p = players.find((p) => p.id === id)
      if (!c.ear || !p) continue
      if (!this.shut(id) && this.power(c.ear.meter) > LOUD) c.heard = now
      this.pitch(c, !inMatch ? 1 : p.soup === 'thin' ? 1.75 : this.gas(p))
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
      if (deaf || this.shut(id)) gain = 0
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
