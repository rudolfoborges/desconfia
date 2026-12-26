/** Segundos de som que cada volta da fita cobre. Menos que isso picota; mais, vira eco. */
const LOOP = 0.09

export interface Squeak {
  input: AudioNode
  output: AudioNode
  stop(): void
}

/**
 * Afina uma voz ao vivo sem mexer na velocidade dela, como quem respirou gás de balão.
 * São duas fitas atrasadas que correm mais rápido que o som. Quando uma chega ao fim e volta, só a outra está audível.
 */
export function squeak(ctx: AudioContext, times: number): Squeak {
  const [input, output] = [ctx.createGain(), ctx.createGain()]
  const size = Math.round(LOOP * ctx.sampleRate)
  const tape = (value: (t: number) => number) => {
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < size; i++) data[i] = value(i / size)
    return buffer
  }
  const slide = tape((t) => (1 - t) * (times - 1) * LOOP)
  const fade = tape((t) => Math.sin(Math.PI * t) ** 2)
  const running: AudioBufferSourceNode[] = []
  const run = (buffer: AudioBuffer, to: AudioParam, at: number, offset: number) => {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.connect(to)
    src.start(at, offset)
    running.push(src)
  }
  const at = ctx.currentTime + 0.03
  for (const offset of [0, LOOP / 2]) {
    const delay = ctx.createDelay(1)
    const gain = ctx.createGain()
    delay.delayTime.value = 0
    gain.gain.value = 0
    run(slide, delay.delayTime, at, offset)
    run(fade, gain.gain, at, offset)
    input.connect(delay).connect(gain).connect(output)
  }
  return {
    input,
    output,
    stop() {
      for (const src of running) src.stop()
      input.disconnect()
      output.disconnect()
    },
  }
}
