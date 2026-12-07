const MUTE_KEY = 'parcheesi.muted'

let muted = false
let ctx: AudioContext | null = null
const lastAt = new Map<string, number>()

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode */
  }
}

export function loadMuted(): boolean {
  return storageGet(MUTE_KEY) === '1'
}

export function soundMuted(): boolean {
  return muted
}

export function initSound(): void {
  muted = loadMuted()
  const unlock = () => {
    const ac = audio()
    if (ac?.state === 'suspended') void ac.resume()
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
}

export function persistMuted(next: boolean): void {
  muted = next
  storageSet(MUTE_KEY, next ? '1' : '0')
}

function audio(): AudioContext | null {
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  return ctx
}

function gate(name: string): boolean {
  if (muted) return false
  const now = performance.now()
  const prev = lastAt.get(name) ?? 0
  if (now - prev < 90) return false
  lastAt.set(name, now)
  return true
}

function tone(
  ac: AudioContext,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  peak: number,
  slideTo?: number,
): void {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), start + dur)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain)
  gain.connect(ac.destination)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

function withAudio(name: string, play: (ac: AudioContext, t: number) => void): void {
  if (!gate(name)) return
  const ac = audio()
  if (!ac) return
  if (ac.state === 'suspended') void ac.resume()
  play(ac, ac.currentTime)
}

export function playRoll(): void {
  withAudio('roll', (ac, t) => {
    for (let i = 0; i < 8; i++) {
      const freq = 160 + ((i * 97) % 260)
      tone(ac, freq, t + i * 0.038, 0.05, 'triangle', 0.07, 80)
    }
  })
}

export function playMove(): void {
  withAudio('move', (ac, t) => {
    tone(ac, 196, t, 0.1, 'sine', 0.14, 90)
    tone(ac, 520, t, 0.07, 'triangle', 0.05, 280)
  })
}

export function playCapture(): void {
  withAudio('capture', (ac, t) => {
    tone(ac, 640, t, 0.16, 'square', 0.05, 180)
    tone(ac, 320, t + 0.07, 0.2, 'triangle', 0.09, 110)
  })
}

export function playWin(): void {
  withAudio('win', (ac, t) => {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, i) => tone(ac, freq, t + i * 0.14, 0.46, 'sine', 0.08))
  })
}
