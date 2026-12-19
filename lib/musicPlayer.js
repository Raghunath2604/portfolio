'use client'

// Real HTML5 audio controller for "All The Stars" (Kendrick Lamar, SZA).
// Streams the official Apple CDN studio preview directly on click (synchronous user gesture,
// zero synthetic beat, zero login gate) or plays /public/audio/ambient.mp3 if supplied locally.

export const ITUNES_ALL_THE_STARS =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ea/8b/2c/ea8b2cf4-95f2-b0b3-ffc5-10f4611bf98f/mzaf_6758805407695014001.plus.aac.p.m4a'
export const YT_ALL_THE_STARS_EMBED =
  'https://www.youtube-nocookie.com/embed/JQbjS0_ZfJ0?rel=0&modestbranding=1'
export const SPOTIFY_ALL_THE_STARS =
  'https://open.spotify.com/track/3GCdLUSnKSMJhs4Tj6CV3s'

class MusicController {
  constructor() {
    this.audio = null
    this.playing = false
    this.loading = false
    this.error = false
    this.currentTime = 0
    this.duration = 30
    this.listeners = new Set()
    this._checkedCustom = false
  }

  subscribe(fn) {
    this.listeners.add(fn)
    fn(this.snapshot())
    return () => this.listeners.delete(fn)
  }

  snapshot() {
    return {
      playing: this.playing,
      loading: this.loading,
      error: this.error,
      currentTime: this.currentTime,
      duration: this.duration,
    }
  }

  _emit() {
    const snap = this.snapshot()
    this.listeners.forEach((fn) => fn(snap))
  }

  _ensureAudio() {
    if (this.audio || typeof window === 'undefined') return this.audio
    const a = new Audio(ITUNES_ALL_THE_STARS)
    a.loop = true
    a.preload = 'metadata'
    a.volume = 0.72

    a.addEventListener('playing', () => {
      this.playing = true
      this.loading = false
      this.error = false
      this._emit()
    })
    a.addEventListener('pause', () => {
      this.playing = false
      this.loading = false
      this._emit()
    })
    a.addEventListener('timeupdate', () => {
      this.currentTime = a.currentTime || 0
      this.duration = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 30
      this._emit()
    })
    a.addEventListener('error', () => {
      this.playing = false
      this.loading = false
      this.error = true
      this._emit()
    })

    this.audio = a

    // Optional drop-in custom audio override if present at /audio/ambient.mp3
    if (!this._checkedCustom) {
      this._checkedCustom = true
      fetch('/audio/ambient.mp3', { method: 'HEAD' })
        .then((res) => {
          if (res.ok && this.audio && !this.playing) {
            this.audio.src = '/audio/ambient.mp3'
          }
        })
        .catch(() => {})
    }

    return this.audio
  }

  async toggle() {
    const a = this._ensureAudio()
    if (!a) return false

    if (this.playing) {
      a.pause()
      return false
    }

    this.loading = true
    this.error = false
    this._emit()

    try {
      // Called directly inside user click handler so browser autoplay never blocks
      await a.play()
      return true
    } catch {
      // Fallback: query fresh preview URL from iTunes Search API if cached URL rotated
      try {
        const res = await fetch('https://itunes.apple.com/search?term=All+The+Stars+Kendrick+Lamar+SZA&entity=song&limit=1')
        const json = await res.json()
        const freshUrl = json?.results?.[0]?.previewUrl
        if (freshUrl && freshUrl !== a.src) {
          a.src = freshUrl
          await a.play()
          return true
        }
      } catch {}

      this.playing = false
      this.loading = false
      this.error = true
      this._emit()
      return false
    }
  }

  pause() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause()
    }
  }

  destroy() {
    if (this.audio) {
      this.audio.pause()
      this.audio.src = ''
      this.audio = null
    }
  }
}

export const musicPlayer = new MusicController()
