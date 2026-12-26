// Tiny Web Audio toolkit: one shared context, a "tape deck" synth, beeps and FM static.

let ctx: AudioContext | null = null

export function audio(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

/** Short LCD-watch style "pi-pi" beep. */
export function beep(freq = 2800, count = 1, len = 0.06) {
  const ac = audio()
  const t0 = ac.currentTime + 0.01
  for (let i = 0; i < count; i++) {
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = 'square'
    o.frequency.value = freq
    const t = t0 + i * len * 1.8
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(ac.destination)
    o.start(t)
    o.stop(t + len + 0.02)
  }
}

export interface Track {
  title: string
  artist: string
  bpm: number
  /** 4 chords, MIDI notes each */
  chords: number[][]
  length: number // seconds
}

/**
 * A small city-pop machine: maj7 pads, a square arpeggio, a round bass,
 * everything through a "tape" lowpass with wow & flutter on the pitch.
 */
export class TapeDeck {
  private master: GainNode
  private filter: BiquadFilterNode
  private wow: OscillatorNode
  private wowGain: GainNode
  readonly analyser: AnalyserNode
  private timer: number | null = null
  private nextTime = 0
  private step = 0
  private track: Track | null = null

  constructor() {
    const ac = audio()
    this.master = ac.createGain()
    this.master.gain.value = 0.5
    this.filter = ac.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 3200
    this.filter.Q.value = 0.4
    this.analyser = ac.createAnalyser()
    this.analyser.fftSize = 256
    this.master.connect(this.filter).connect(this.analyser).connect(ac.destination)

    this.wow = ac.createOscillator()
    this.wow.frequency.value = 0.55
    this.wowGain = ac.createGain()
    this.wowGain.gain.value = 9 // cents
    this.wow.connect(this.wowGain)
    this.wow.start()
  }

  set volume(v: number) {
    this.master.gain.setTargetAtTime(v * 0.7, audio().currentTime, 0.05)
  }

  play(track: Track) {
    this.stop()
    this.track = track
    this.step = 0
    this.nextTime = audio().currentTime + 0.08
    this.timer = window.setInterval(() => this.schedule(), 25)
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer)
    this.timer = null
  }

  private voice(type: OscillatorType, midi: number, t: number, dur: number, peak: number) {
    const ac = audio()
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = type
    o.frequency.value = mtof(midi)
    this.wowGain.connect(o.detune)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.02, dur / 4))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + dur + 0.05)
    o.onended = () => this.wowGain.disconnect(o.detune)
  }

  private schedule() {
    const ac = audio()
    const tr = this.track
    if (!tr) return
    const eighth = 60 / tr.bpm / 2
    while (this.nextTime < ac.currentTime + 0.12) {
      const bar = Math.floor(this.step / 8) % tr.chords.length
      const inBar = this.step % 8
      const chord = tr.chords[bar] ?? [60, 64, 67, 71]
      const t = this.nextTime

      if (inBar === 0) {
        for (const n of chord) this.voice('triangle', n, t, eighth * 8, 0.035)
      }
      if (inBar === 0 || inBar === 3 || inBar === 6) {
        this.voice('sine', (chord[0] ?? 48) - 12, t, eighth * 1.6, 0.16)
      }
      const order = [0, 1, 2, 3, 2, 1, 3, 2]
      const note = chord[order[inBar] ?? 0] ?? 60
      this.voice('square', note + 12, t, eighth * 0.8, 0.018)
      if (inBar === 2 || inBar === 6) this.hat(t)

      this.nextTime += eighth
      this.step++
    }
  }

  private hat(t: number) {
    const ac = audio()
    const src = ac.createBufferSource()
    src.buffer = noiseBuffer()
    const hp = ac.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7000
    const g = ac.createGain()
    g.gain.setValueAtTime(0.05, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
    src.connect(hp).connect(g).connect(this.master)
    src.start(t)
    src.stop(t + 0.06)
  }
}

let noise: AudioBuffer | null = null
function noiseBuffer(): AudioBuffer {
  const ac = audio()
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noise
}

/** Looping radio hiss; level 0..1. */
export class Static {
  private src: AudioBufferSourceNode
  private gain: GainNode

  constructor() {
    const ac = audio()
    this.src = ac.createBufferSource()
    this.src.buffer = noiseBuffer()
    this.src.loop = true
    const bp = ac.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2500
    bp.Q.value = 0.6
    this.gain = ac.createGain()
    this.gain.gain.value = 0
    this.src.connect(bp).connect(this.gain).connect(ac.destination)
    this.src.start()
  }

  set level(v: number) {
    this.gain.gain.setTargetAtTime(v * 0.09, audio().currentTime, 0.04)
  }

  dispose() {
    this.src.stop()
    this.gain.disconnect()
  }
}
