'use client'

// Original royalty-free ambient dark-synth engine (Web Audio API).
// Zero copyrighted MP3 bundled. If a licensed file is placed at /public/audio/ambient.mp3,
// the toggle automatically plays that file instead; otherwise it synthesizes a calm
// nocturnal analog pad + sub pulse loop inspired by late-night electronic production.

const PROGRESSION = [
  [110.0, 164.81, 220.0, 261.63],   // Am7
  [98.0, 146.83, 196.0, 246.94],    // Gmaj7
  [87.31, 130.81, 174.61, 220.0],   // Fmaj7
  [92.5, 146.83, 185.0, 220.0],     // Bm7/F# moody lift
]

class AmbientEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.audioEl = null
    this.playing = false
    this.loopTimer = null
    this.chordIdx = 0
  }

  _tryMp3() {
    if (typeof window === 'undefined') return null
    if (!this.audioEl) {
      const a = new Audio('/audio/ambient.mp3')
      a.loop = true
      a.volume = 0.42
      this.audioEl = a
    }
    return this.audioEl
  }

  _ensureSynth() {
    if (this.ctx) return true
    if (typeof window === 'undefined') return false
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return false

    this.ctx = new AudioCtx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.0

    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 780
    lp.Q.value = 0.9

    this.master.connect(lp)
    lp.connect(this.ctx.destination)
    return true
  }

  _triggerChord() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return
    const notes = PROGRESSION[this.chordIdx % PROGRESSION.length]
    this.chordIdx++

    const now = this.ctx.currentTime
    const dur = 4.6

    // Warm detuned analog saw/triangle pad
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator()
      const osc2 = this.ctx.createOscillator()
      osc.type = i === 0 ? 'triangle' : 'sawtooth'
      osc2.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)
      osc2.frequency.setValueAtTime(freq * 1.003, now)

      const g = this.ctx.createGain()
      const peak = i === 0 ? 0.14 : 0.042
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(peak, now + 1.1)
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur)

      osc.connect(g)
      osc2.connect(g)
      g.connect(this.master)

      osc.start(now)
      osc2.start(now)
      osc.stop(now + dur + 0.1)
      osc2.stop(now + dur + 0.1)
    })

    // Subtle deep nocturnal sub pulse
    const kick = this.ctx.createOscillator()
    const kg = this.ctx.createGain()
    kick.type = 'sine'
    kick.frequency.setValueAtTime(72, now)
    kick.frequency.exponentialRampToValueAtTime(34, now + 0.24)
    kg.gain.setValueAtTime(0.18, now)
    kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.35)
    kick.connect(kg)
    kg.connect(this.master)
    kick.start(now)
    kick.stop(now + 0.38)
  }

  async toggle() {
    if (this.playing) {
      this.playing = false
      if (this.loopTimer) {
        clearInterval(this.loopTimer)
        this.loopTimer = null
      }
      if (this.audioEl) {
        this.audioEl.pause()
      }
      if (this.ctx && this.master) {
        this.master.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2)
      }
      return false
    }

    // Check first if user placed their own licensed /public/audio/ambient.mp3
    try {
      const head = await fetch('/audio/ambient.mp3', { method: 'HEAD' })
      if (head.ok) {
        const el = this._tryMp3()
        if (el) {
          await el.play()
          this.playing = true
          return true
        }
      }
    } catch {}

    // Fallback to original Web Audio atmospheric synth
    if (!this._ensureSynth()) return false
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }
    this.playing = true
    this.master.gain.setTargetAtTime(0.65, this.ctx.currentTime, 0.35)
    this._triggerChord()
    this.loopTimer = setInterval(() => this._triggerChord(), 4200)
    return true
  }

  hoverTick() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(523.25, now)
    osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.09)
    g.gain.setValueAtTime(0.04, now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11)
    osc.connect(g)
    g.connect(this.ctx.destination)
    osc.start(now)
    osc.stop(now + 0.12)
  }

  destroy() {
    this.playing = false
    if (this.loopTimer) clearInterval(this.loopTimer)
    if (this.audioEl) this.audioEl.pause()
    if (this.ctx) this.ctx.close().catch(() => {})
  }
}

export const ambientAudio = new AmbientEngine()
