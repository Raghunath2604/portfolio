'use client'

// Original royalty-free 98 BPM nocturnal cosmic synth-soul instrumental (Web Audio API)
// + real-time AnalyserNode driving studio shaders, starfield pulse, and equalizer bars.
// Note: No copyrighted MP3 is bundled. If a licensed file is placed at /public/audio/ambient.mp3,
// the beat engine plays it automatically through the same FFT analyser.

// Lush Ebmaj7 -> Cm9 -> Abmaj7 -> Bb6 nocturnal harmonic palette
const CHORDS = [
  { bass: 77.78, notes: [155.56, 196.0, 233.08, 293.66, 349.23] }, // Ebmaj9
  { bass: 65.41, notes: [130.81, 155.56, 196.0, 233.08, 293.66] }, // Cm9
  { bass: 51.91, notes: [155.56, 196.0, 207.65, 261.63, 311.13] }, // Abmaj7
  { bass: 58.27, notes: [146.83, 174.61, 207.65, 233.08, 293.66] }, // Bb6/9sus4
]

// Airy starlight pentatonic chime motif
const STAR_ARP = [
  { step: 0, note: 2, oct: 2 },
  { step: 2, note: 3, oct: 2 },
  { step: 5, note: 4, oct: 2 },
  { step: 8, note: 1, oct: 4 },
  { step: 11, note: 3, oct: 2 },
  { step: 14, note: 4, oct: 2 },
]

const KICK_STEPS = [0, 6, 10]
const CLAP_STEPS = [4, 12]
const HAT_STEPS = [0, 2, 4, 6, 7, 8, 10, 12, 13, 14, 15]
const BPM = 98
const STEP_SEC = 60 / BPM / 4

function makeSoftClipCurve(amount = 2.2) {
  const n = 512
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount)
  }
  return curve
}

function makeReverbImpulse(ctx, seconds = 2.8, decay = 2.4) {
  const rate = ctx.sampleRate
  const len = Math.floor(rate * seconds)
  const impulse = ctx.createBuffer(2, len, rate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
  }
  return impulse
}

class AmbientEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.musicBus = null
    this.reverbSend = null
    this.delaySend = null
    this.analyser = null
    this.freqData = null
    this.noiseBuffer = null
    this.clipCurve = null
    this.audioEl = null
    this.mediaSource = null
    this.playing = false
    this.mode = 'synth'
    this.step = 0
    this.bar = 0
    this.nextNoteTime = 0
    this.schedulerId = null
    this.beatPulse = 0
    this.listeners = new Set()
    this.levels = { bass: 0, mid: 0, high: 0, energy: 0, beat: 0, bars: [0, 0, 0, 0, 0, 0] }
  }

  subscribe(fn) {
    this.listeners.add(fn)
    fn({ playing: this.playing, mode: this.mode })
    return () => this.listeners.delete(fn)
  }

  _emit() {
    const state = { playing: this.playing, mode: this.mode }
    this.listeners.forEach((fn) => fn(state))
  }

  _ensureGraph() {
    if (this.ctx) return true
    if (typeof window === 'undefined') return false
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return false

    const ctx = new AudioCtx()
    this.ctx = ctx

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -11
    comp.knee.value = 18
    comp.ratio.value = 5.5
    comp.attack.value = 0.005
    comp.release.value = 0.16

    const analyser = ctx.createAnalyser()
    analyser.fftSize = 128
    analyser.smoothingTimeConstant = 0.8
    this.analyser = analyser
    this.freqData = new Uint8Array(analyser.frequencyBinCount)

    const master = ctx.createGain()
    master.gain.value = 0.0
    this.master = master

    const musicBus = ctx.createGain()
    musicBus.gain.value = 0.92
    this.musicBus = musicBus

    const reverb = ctx.createConvolver()
    reverb.buffer = makeReverbImpulse(ctx, 2.8, 2.5)
    const revGain = ctx.createGain()
    revGain.gain.value = 0.42
    const revLp = ctx.createBiquadFilter()
    revLp.type = 'lowpass'
    revLp.frequency.value = 4800
    this.reverbSend = revGain
    revGain.connect(reverb)
    reverb.connect(revLp)
    revLp.connect(master)

    const delay = ctx.createDelay(1.0)
    delay.delayTime.value = STEP_SEC * 3
    const delayFb = ctx.createGain()
    delayFb.gain.value = 0.38
    const delayLp = ctx.createBiquadFilter()
    delayLp.type = 'lowpass'
    delayLp.frequency.value = 2600
    const delayGain = ctx.createGain()
    delayGain.gain.value = 0.3
    this.delaySend = delayGain
    delayGain.connect(delay)
    delay.connect(delayLp)
    delayLp.connect(delayFb)
    delayFb.connect(delay)
    delayLp.connect(master)

    musicBus.connect(master)
    master.connect(comp)
    comp.connect(analyser)
    analyser.connect(ctx.destination)

    const nLen = Math.floor(ctx.sampleRate * 0.45)
    const nb = ctx.createBuffer(1, nLen, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1
    this.noiseBuffer = nb
    this.clipCurve = makeSoftClipCurve(2.2)

    return true
  }

  _playPad(chord, time, dur) {
    const ctx = this.ctx
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(720, time)
    lp.frequency.linearRampToValueAtTime(1950, time + dur * 0.48)
    lp.frequency.exponentialRampToValueAtTime(840, time + dur)
    lp.Q.value = 1.2

    const padGain = ctx.createGain()
    padGain.gain.setValueAtTime(0.0001, time)
    padGain.gain.linearRampToValueAtTime(0.24, time + 0.45)
    padGain.gain.setValueAtTime(0.21, time + dur * 0.72)
    padGain.gain.exponentialRampToValueAtTime(0.0008, time + dur)

    lp.connect(padGain)
    padGain.connect(this.musicBus)
    padGain.connect(this.reverbSend)

    chord.notes.forEach((f, idx) => {
      const o1 = ctx.createOscillator()
      const o2 = ctx.createOscillator()
      o1.type = idx % 2 === 0 ? 'triangle' : 'sawtooth'
      o2.type = 'sine'
      o1.frequency.setValueAtTime(f, time)
      o2.frequency.setValueAtTime(f * (idx % 2 === 0 ? 1.0035 : 0.9965), time)
      const g = ctx.createGain()
      g.gain.value = idx === 0 ? 0.14 : 0.095
      o1.connect(g)
      o2.connect(g)
      g.connect(lp)
      o1.start(time)
      o2.start(time)
      o1.stop(time + dur + 0.08)
      o2.stop(time + dur + 0.08)
    })
  }

  _play808(freq, time, dur, isDownbeat) {
    const ctx = this.ctx
    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    osc.type = 'triangle'
    sub.type = 'sine'

    const startF = isDownbeat ? freq * 2.6 : freq * 1.9
    osc.frequency.setValueAtTime(startF, time)
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.06)
    sub.frequency.setValueAtTime(startF, time)
    sub.frequency.exponentialRampToValueAtTime(freq, time + 0.06)

    const shaper = ctx.createWaveShaper()
    shaper.curve = this.clipCurve
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(320, time)
    lp.frequency.exponentialRampToValueAtTime(140, time + dur * 0.65)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, time)
    g.gain.linearRampToValueAtTime(isDownbeat ? 0.54 : 0.4, time + 0.014)
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur)

    const sg = ctx.createGain()
    sg.gain.value = 0.28

    osc.connect(sg)
    sg.connect(shaper)
    sub.connect(shaper)
    shaper.connect(lp)
    lp.connect(g)
    g.connect(this.musicBus)

    osc.start(time)
    sub.start(time)
    osc.stop(time + dur + 0.05)
    sub.stop(time + dur + 0.05)

    this.beatPulse = Math.max(this.beatPulse, isDownbeat ? 1.0 : 0.68)
  }

  _playClap(time) {
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1650
    bp.Q.value = 1.05

    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.22, time)
    ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)

    src.connect(bp)
    bp.connect(ng)
    ng.connect(this.musicBus)
    ng.connect(this.reverbSend)
    src.start(time)
    src.stop(time + 0.17)

    const body = ctx.createOscillator()
    const bg = ctx.createGain()
    body.type = 'triangle'
    body.frequency.setValueAtTime(195, time)
    body.frequency.exponentialRampToValueAtTime(98, time + 0.06)
    bg.gain.setValueAtTime(0.16, time)
    bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.075)
    body.connect(bg)
    bg.connect(this.musicBus)
    body.start(time)
    body.stop(time + 0.085)
  }

  _playHat(time, accent, open) {
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = open ? 6600 : 8400

    const g = ctx.createGain()
    g.gain.setValueAtTime(accent ? 0.085 : 0.046, time)
    g.gain.exponentialRampToValueAtTime(0.0001, time + (open ? 0.14 : 0.04))

    src.connect(hp)
    hp.connect(g)
    g.connect(this.musicBus)
    src.start(time)
    src.stop(time + (open ? 0.16 : 0.05))
  }

  _playStarPluck(freq, time) {
    const ctx = this.ctx
    const o = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o.type = 'sine'
    o2.type = 'triangle'
    o.frequency.setValueAtTime(freq, time)
    o2.frequency.setValueAtTime(freq * 2, time)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, time)
    g.gain.linearRampToValueAtTime(0.115, time + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.56)

    const g2 = ctx.createGain()
    g2.gain.value = 0.22

    o.connect(g)
    o2.connect(g2)
    g2.connect(g)
    g.connect(this.musicBus)
    g.connect(this.delaySend)
    g.connect(this.reverbSend)

    o.start(time)
    o2.start(time)
    o.stop(time + 0.6)
    o2.stop(time + 0.6)
  }

  _scheduleStep(step, bar, time) {
    const chord = CHORDS[bar % CHORDS.length]

    if (step === 0) {
      this._playPad(chord, time, STEP_SEC * 16.5)
    }

    if (KICK_STEPS.includes(step)) {
      const dur = step === 0 ? STEP_SEC * 6.8 : STEP_SEC * 4.2
      this._play808(chord.bass, time, dur, step === 0)
    }

    if (CLAP_STEPS.includes(step)) {
      this._playClap(time)
    }

    if (HAT_STEPS.includes(step)) {
      const accent = step % 4 === 0
      const open = step === 14
      this._playHat(time, accent, open)
      if (bar % 2 === 1 && step === 15) {
        this._playHat(time + STEP_SEC / 3, false, false)
        this._playHat(time + (STEP_SEC * 2) / 3, false, false)
      }
    }

    const arp = STAR_ARP.find((a) => a.step === step)
    if (arp) {
      const base = chord.notes[arp.note % chord.notes.length]
      this._playStarPluck(base * (arp.oct === 4 ? 2 : 1), time)
    }
  }

  _tickScheduler() {
    if (!this.playing || !this.ctx || this.mode !== 'synth') return
    while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
      this._scheduleStep(this.step, this.bar, this.nextNoteTime)
      this.nextNoteTime += STEP_SEC
      this.step++
      if (this.step >= 16) {
        this.step = 0
        this.bar++
      }
    }
  }

  getLevels() {
    if (!this.playing || !this.analyser || !this.freqData) {
      this.levels.bass *= 0.9
      this.levels.mid *= 0.9
      this.levels.high *= 0.9
      this.levels.energy *= 0.9
      this.levels.beat *= 0.88
      for (let i = 0; i < 6; i++) this.levels.bars[i] *= 0.88
      return this.levels
    }

    this.analyser.getByteFrequencyData(this.freqData)
    const d = this.freqData
    const avg = (from, to) => {
      let s = 0
      const n = Math.max(1, to - from)
      for (let i = from; i < to; i++) s += d[i]
      return s / (n * 255)
    }

    const bass = Math.min(1, avg(0, 5) * 1.45)
    const mid = Math.min(1, avg(5, 16) * 1.65)
    const high = Math.min(1, avg(16, 40) * 2.1)
    this.beatPulse *= 0.86

    this.levels.bass = bass
    this.levels.mid = mid
    this.levels.high = high
    this.levels.energy = Math.min(1, bass * 0.5 + mid * 0.35 + high * 0.25)
    this.levels.beat = Math.max(this.beatPulse, bass)

    const slices = [[0, 3], [3, 6], [6, 11], [11, 18], [18, 28], [28, 42]]
    for (let i = 0; i < 6; i++) {
      this.levels.bars[i] = Math.min(1, avg(slices[i][0], slices[i][1]) * 1.85)
    }
    return this.levels
  }

  async toggle() {
    if (this.playing) {
      this.stop()
      return false
    }
    return this.play()
  }

  async play() {
    if (!this._ensureGraph()) return false
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }

    if (!this.audioEl) {
      try {
        const head = await fetch('/audio/ambient.mp3', { method: 'HEAD' })
        if (head.ok) {
          const el = new Audio('/audio/ambient.mp3')
          el.loop = true
          el.crossOrigin = 'anonymous'
          el.volume = 0.85
          this.audioEl = el
          this.mediaSource = this.ctx.createMediaElementSource(el)
          this.mediaSource.connect(this.master)
        }
      } catch {}
    }

    if (this.audioEl) {
      try {
        await this.audioEl.play()
        this.mode = 'mp3'
        this.playing = true
        this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.15)
        this._emit()
        return true
      } catch {}
    }

    this.mode = 'synth'
    this.playing = true
    this.step = 0
    this.bar = 0
    this.nextNoteTime = this.ctx.currentTime + 0.05
    this.master.gain.setTargetAtTime(0.82, this.ctx.currentTime, 0.14)
    this._tickScheduler()
    if (this.schedulerId) clearInterval(this.schedulerId)
    this.schedulerId = setInterval(() => this._tickScheduler(), 25)
    this._emit()
    return true
  }

  stop() {
    this.playing = false
    if (this.schedulerId) {
      clearInterval(this.schedulerId)
      this.schedulerId = null
    }
    if (this.audioEl) {
      this.audioEl.pause()
    }
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.12)
    }
    this._emit()
  }

  hoverTick() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(783.99, now)
    osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.07)
    g.gain.setValueAtTime(0.04, now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085)
    osc.connect(g)
    g.connect(this.master)
    osc.start(now)
    osc.stop(now + 0.095)
  }

  destroy() {
    this.stop()
    if (this.ctx) this.ctx.close().catch(() => {})
  }
}

export const ambientAudio = new AmbientEngine()
