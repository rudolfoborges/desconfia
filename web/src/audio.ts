import { audio, hasAudio, openAudio } from './assets'

/** Sons prontos vêm de /audio; os curtinhos são feitos aqui mesmo, sem arquivo. */
export type MusicName = 'musica-casa' | 'musica-hotel' | 'music-cruise' | 'music-hospital' | 'musica-perigo'

/** The highest sound that an open ear lets in, in Hz. */
const OPEN = 22000

export class Sound {
  private ctx?: AudioContext
  private master!: GainNode
  private music!: GainNode
  private track?: { name: MusicName; gain: GainNode; timer: number }
  private said = new Map<string, number>()
  private waiting: string[] = []
  private speaking?: AudioBufferSourceNode
  /** The number of the line on the air, 0 with nobody speaking. It counts from the moment the line starts to open. */
  private line = 0
  private lines = 0
  private talk?: GainNode
  private ducked = false
  private rival = 0
  /** What everything goes through before it comes out. */
  private ears!: BiquadFilterNode
  private plugged = false
  private steps?: { gain: GainNode; pan: StereoPannerNode }
  private glasses?: GainNode
  /** Tudo desligado, até as pessoas. */
  muted = localStorage.getItem('desconfia:mudo') === '1'
  /** Só a música desligada: as pessoas, as falas e os efeitos continuam. */
  noMusic = localStorage.getItem('desconfia:sem-musica') === '1'

  /** Precisa nascer de um toque ou clique, senão o navegador bloqueia. */
  start() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    this.talkMode(false)
    this.ctx = new AudioContext()
    // O iPhone cala a página quando o microfone abre ou chega uma ligação, e às vezes só volta com um toque.
    const wake = () => {
      if (this.ctx!.state !== 'running' && (!document.hidden || this.talk)) void this.ctx!.resume().catch(() => {})
    }
    this.ctx.addEventListener('statechange', wake)
    for (const kind of ['pointerup', 'keydown']) document.addEventListener(kind, wake, true)
    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 1
    this.ears = this.ctx.createBiquadFilter()
    this.ears.type = 'lowpass'
    this.ears.frequency.value = OPEN
    this.master.connect(this.ears).connect(this.ctx.destination)
    this.music = this.ctx.createGain()
    this.music.gain.value = this.noMusic ? 0 : 0.32
    this.music.connect(this.master)
    document.addEventListener('visibilitychange', () => {
      // Com a aba escondida, o jogo se cala; a conversa, não.
      if (document.hidden && !this.talk) void this.ctx?.suspend()
      else void this.ctx?.resume()
      this.level(0.15)
    })
  }

  /** Cotton in the ears: everything comes from the other side of a pillow. */
  plug(on: boolean) {
    if (!this.ctx || on === this.plugged) return
    this.plugged = on
    this.ears.frequency.setTargetAtTime(on ? 260 : OPEN, this.ctx.currentTime, 0.15)
  }

  /** Por onde saem as vozes de quem joga. */
  voices() {
    if (!this.ctx) return undefined
    if (!this.talk) {
      this.talk = this.ctx.createGain()
      this.talk.gain.value = 1.5
      this.talk.connect(this.master)
    }
    return { ctx: this.ctx, bus: this.talk }
  }

  /**
   * O Safari nega o microfone se a página não avisar antes que vai gravar e tocar ao mesmo tempo.
   * Sem microfone, "playback" deixa ouvir a conversa mesmo com o iPhone no silencioso.
   */
  talkMode(on: boolean) {
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = on ? 'play-and-record' : 'playback'
  }

  /** Abaixa a música enquanto alguém fala. */
  duck(on: boolean) {
    if (on === this.ducked) return
    this.ducked = on
    this.level(on ? 0.1 : 0.5)
  }

  /** The house music makes room for another song in the ears, from 0 (none) to 1: two songs at once are only noise. */
  makeRoom(song: number) {
    const rival = Math.min(1, song * 2.5)
    if (rival === this.rival || (rival > 0 && rival < 1 && Math.abs(rival - this.rival) < 0.05)) return
    this.rival = rival
    this.level(0.5)
  }

  private level(seconds: number) {
    if (!this.ctx) return
    const volume = document.hidden || this.noMusic ? 0 : this.line || this.ducked ? 0.14 : 0.32
    this.music.gain.setTargetAtTime(volume * (1 - this.rival), this.ctx.currentTime, seconds)
  }

  toggle() {
    this.muted = !this.muted
    localStorage.setItem('desconfia:mudo', this.muted ? '1' : '0')
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.05)
  }

  toggleMusic() {
    this.noMusic = !this.noMusic
    localStorage.setItem('desconfia:sem-musica', this.noMusic ? '1' : '0')
    this.level(0.1)
  }

  /** Toca um arquivo. pan vai de -1 (esquerda) a 1 (direita). */
  play(name: string, volume = 1, pan = 0) {
    const buffer = audio(name)
    if (!this.ctx || volume <= 0.01) return
    if (buffer) this.emit(buffer, volume, pan)
    else void openAudio(name).then((b) => b && this.emit(b, volume, pan))
  }

  private emit(buffer: AudioBuffer, volume: number, pan: number) {
    if (!this.ctx) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    const gain = this.ctx.createGain()
    gain.gain.value = volume
    const panner = this.ctx.createStereoPanner()
    panner.pan.value = pan
    src.connect(gain).connect(panner).connect(this.master)
    src.start()
  }

  /** O narrador fala uma coisa por vez e abaixa a música. `now` corta o que ele estiver dizendo; sem isso, a fala espera a vez. */
  narrate(name: string, now = true) {
    if (!this.ctx || !hasAudio(name)) return
    // Quem insiste no mesmo botão não ouve a mesma frase sem parar.
    const time = performance.now()
    if (time - (this.said.get(name) ?? -Infinity) < 7000) return
    this.said.set(name, time)
    if (now) return this.cut([name])
    this.waiting = [...this.waiting, name].slice(-2)
    if (!this.line) this.speakNext()
  }

  /** Várias falas emendadas, na ordem. Corta o que o narrador estiver dizendo. */
  narrateAll(names: string[]) {
    if (!this.ctx) return
    this.cut(names.filter(hasAudio))
  }

  /** Whoever is speaking stops, and these are the next lines. */
  private cut(names: string[]) {
    this.waiting = names
    if (this.speaking) {
      this.speaking.onended = null
      this.speaking.stop()
    }
    this.speakNext()
  }

  private speakNext() {
    const name = this.waiting.shift()
    this.speaking = undefined
    const line = (this.line = name ? ++this.lines : 0)
    this.level(0.15)
    if (!name) return
    void openAudio(name).then((buffer) => {
      if (line !== this.line) return // another line took its place while this one opened
      if (!buffer) return this.speakNext()
      const src = this.ctx!.createBufferSource()
      src.buffer = buffer
      src.connect(this.master)
      src.onended = () => this.speakNext()
      src.start()
      this.speaking = src
    })
    if (this.waiting[0]) void openAudio(this.waiting[0]) // the next one opens during this one, and there is no gap between them
  }

  hush() {
    if (this.line) this.cut([])
    else this.waiting = []
  }

  playMusic(name: MusicName | null) {
    if (!this.ctx || this.track?.name === name) return
    const now = this.ctx.currentTime
    if (this.track) {
      clearTimeout(this.track.timer)
      const old = this.track.gain
      old.gain.setTargetAtTime(0, now, 0.4)
      setTimeout(() => old.disconnect(), 3000)
      this.track = undefined
    }
    if (!name) return
    const gain = this.ctx.createGain()
    gain.gain.value = 1
    gain.connect(this.music)
    const track = { name, gain, timer: 0 }
    this.track = track
    void openAudio(name).then((buffer) => {
      if (buffer && this.track === track) this.goRound(track, buffer)
    })
  }

  private goRound(track: NonNullable<Sound['track']>, buffer: AudioBuffer) {
    // Emenda uma volta na outra com um cruzamento, porque mp3 tem silêncio nas pontas.
    const cross = 1.6
    const ctx = this.ctx!
    const round = (t: number) => {
      const src = ctx.createBufferSource()
      const fade = ctx.createGain()
      src.buffer = buffer
      fade.gain.setValueAtTime(0.001, t)
      fade.gain.linearRampToValueAtTime(1, t + cross)
      fade.gain.setValueAtTime(1, t + buffer.duration - cross)
      fade.gain.linearRampToValueAtTime(0.001, t + buffer.duration)
      src.connect(fade).connect(track.gain)
      src.start(t)
      return t + buffer.duration - cross
    }
    // The next round is set by the clock of the sound, which stops with the page hidden. By the clock of the page,
    // two rounds would play together after a pause, and a late timer would trip the waltz.
    let next = round(ctx.currentTime)
    const watch = () => {
      if (this.track !== track) return
      if (next - ctx.currentTime < 3) next = round(Math.max(next, ctx.currentTime))
      track.timer = window.setTimeout(watch, 1000)
    }
    watch()
  }

  /** Um som que não para, começando mudo. */
  private loop(name: string) {
    const buffer = audio(name)
    if (!this.ctx || !buffer) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    const gain = this.ctx.createGain()
    gain.gain.value = 0
    const pan = this.ctx.createStereoPanner()
    src.connect(gain).connect(pan).connect(this.master)
    src.start()
    return { gain, pan }
  }

  /** Passos do assassino, mais altos quanto mais perto. */
  footsteps(volume: number, pan: number) {
    this.steps ??= this.loop('passos')
    if (!this.ctx || !this.steps) return
    this.steps.gain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.12)
    this.steps.pan.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.12)
  }

  private hums = new Map<string, { gain: GainNode; pan: StereoPannerNode }>()
  /** Something of a plot that goes on and on, louder or softer. It only starts to exist when somebody hears it. */
  hum(name: string, volume: number, pan = 0) {
    let h = this.hums.get(name)
    if (!h && volume > 0) {
      h = this.loop(name)
      if (h) this.hums.set(name, h)
    }
    if (!h || !this.ctx) return
    h.gain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.04)
    h.pan.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.12)
  }

  /** Everything that plays on its own stops: this page is not in the game anymore. */
  still() {
    this.hush()
    this.playMusic(null)
    this.makeRoom(0)
    this.footsteps(0, 0)
    this.rattle(0)
    for (const name of this.hums.keys()) this.hum(name, 0)
  }

  /** As taças da bandeja batendo uma na outra, de 0 a 1. */
  rattle(sway: number) {
    if (!sway && !this.glasses) return
    this.glasses ??= this.loop('balanco')?.gain
    if (this.ctx) this.glasses?.gain.setTargetAtTime(sway < 0.08 ? 0 : 0.15 + sway * 0.85, this.ctx.currentTime, 0.1)
  }

  private tone(type: OscillatorType, from: number, to: number, seconds: number, volume: number, delay = 0) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + seconds)
    gain.gain.setValueAtTime(volume, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds)
    osc.connect(gain).connect(this.master)
    osc.start(t)
    osc.stop(t + seconds)
  }

  /** Um degrau acima a cada passo certo. */
  rise(step: number) { this.tone('triangle', 330 * 2 ** (step / 6), 350 * 2 ** (step / 6), 0.22, 0.22) }
  tick() { this.tone('square', 900, 500, 0.05, 0.12) }
  step(run: boolean) { this.tone('sine', run ? 110 : 85, 45, 0.09, run ? 0.16 : 0.09) }
  buzz() { this.tone('sawtooth', 130, 95, 0.55, 0.22) }
  click() { this.tone('triangle', 520, 380, 0.06, 0.12) }
  point() { this.tone('sine', 660, 990, 0.12, 0.14); this.tone('sine', 990, 1320, 0.12, 0.1, 0.1) }
  open() { this.tone('triangle', 300, 600, 0.18, 0.18); this.tone('triangle', 450, 900, 0.25, 0.16, 0.14) }
  spring() {
    for (let i = 0; i < 7; i++) this.tone('triangle', 260 + (i % 2) * 180, 200 + (i % 2) * 120, 0.09, 0.2 - i * 0.025, i * 0.07)
  }
  /** The whistle of the ship, a bit out of tune. */
  horn() {
    for (const [f, volume] of [[98, 0.16], [124, 0.13], [147.5, 0.1]]) this.tone('sawtooth', f, f * 0.97, 1.9, volume)
    this.tone('sawtooth', 98, 92, 0.9, 0.12, 1.5)
  }
  /** The hull complains. */
  groan() {
    this.tone('triangle', 74, 46, 2.6, 0.3)
    for (let i = 0; i < 5; i++) this.tone('square', 190 + (i % 3) * 60, 150 + (i % 2) * 70, 0.16, 0.022, 0.2 + i * 0.5)
  }
  flop() { this.tone('sine', 160, 50, 0.2, 0.35); this.tone('square', 1500, 700, 0.16, 0.05, 0.12) }
}
