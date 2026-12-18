'use client'

// Pure Web Audio API Karplus-Strong plucked-string synthesizer with synthetic stereo reverb.
// Starts muted by default; audio context is created only after an explicit user click.

const PENTATONIC_HZ = [
  146.83, // D3
  174.61, // F3
  220.00, // A3
  261.63, // C4
  293.66, // D4
  329.63, // E4
  349.23, // F4
  440.00, // A4
  523.25, // C5
  587.33, // D5
]

class AcousticEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.reverb = null
    this.enabled = false
    this.lastPluckAt = 0
  }

  _ensureContext() {
    if (this.ctx) return true
    if (typeof window === 'undefined') return false
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return false

    this.ctx = new AudioCtx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.24

    // Subtle 2.6s stereo impulse reverb for warm studio decay
    const rate = this.ctx.sampleRate
    const len = Math.floor(rate * 2.6)
    const impulse = this.ctx.createBuffer(2, len, rate)
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.8)
        data[i] = (Math.random() * 2 - 1) * env * 0.45
      }
    }
    this.reverb = this.ctx.createConvolver()
    this.reverb.buffer = impulse

    const wet = this.ctx.createGain()
    wet.gain.value = 0.34
    const dry = this.ctx.createGain()
    dry.gain.value = 0.72

    this.master.connect(dry)
    dry.connect(this.ctx.destination)
    this.master.connect(this.reverb)
    this.reverb.connect(wet)
    wet.connect(this.ctx.destination)
    return true
  }

  async toggle() {
    if (!this.enabled) {
      if (!this._ensureContext()) return false
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume()
      }
      this.enabled = true
      // Gentle ascending 4-note bloom on enable
      ;[0, 2, 4, 7].forEach((idx, i) => {
        setTimeout(() => this.pluck(idx, 0.28, (i - 1.5) * 0.22), i * 85)
      })
      return true
    } else {
      this.enabled = false
      return false
    }
  }

  pluck(noteIndex = 0, gainLevel = 0.18, pan = 0, force = false) {
    if ((!this.enabled && !force) || !this.ctx || this.ctx.state !== 'running') return
    const nowMs = performance.now()
    if (nowMs - this.lastPluckAt < 75 && !force) return
    this.lastPluckAt = nowMs

    const freq = PENTATONIC_HZ[((noteIndex % PENTATONIC_HZ.length) + PENTATONIC_HZ.length) % PENTATONIC_HZ.length]
    const sr = this.ctx.sampleRate
    const duration = 1.9
    const buf = this.ctx.createBuffer(1, Math.floor(sr * duration), sr)
    const out = buf.getChannelData(0)

    // Karplus-Strong delay line
    const period = Math.max(2, Math.round(sr / freq))
    const ring = new Float32Array(period)
    for (let i = 0; i < period; i++) {
      ring[i] = Math.random() * 2 - 1
    }
    const damping = 0.992
    let ptr = 0
    for (let i = 0; i < out.length; i++) {
      const next = (ptr + 1) % period
      const avg = 0.5 * (ring[ptr] + ring[next]) * damping
      out[i] = ring[ptr]
      ring[ptr] = avg
      ptr = next
    }

    const src = this.ctx.createBufferSource()
    src.buffer = buf

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = Math.min(2600, freq * 5.2)

    const g = this.ctx.createGain()
    const t0 = this.ctx.currentTime
    g.gain.setValueAtTime(0.001, t0)
    g.gain.linearRampToValueAtTime(gainLevel, t0 + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + duration)

    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner()
      panner.pan.value = Math.max(-0.8, Math.min(0.8, pan))
      src.connect(filter)
      filter.connect(g)
      g.connect(panner)
      panner.connect(this.master)
    } else {
      src.connect(filter)
      filter.connect(g)
      g.connect(this.master)
    }

    src.start(t0)
    src.stop(t0 + duration + 0.05)
  }

  gravityShift(isZeroG) {
    if (!this.enabled) return
    const chord = isZeroG ? [4, 6, 8] : [5, 2, 0]
    chord.forEach((n, i) => setTimeout(() => this.pluck(n, 0.16, (i - 1) * 0.3, true), i * 70))
  }
}

export const audioEngine = new AcousticEngine()
