import { currentOptions } from './options'

export type Sound = 'right' | 'wrong' | 'tick' | 'go' | 'win' | 'out'

/** Notes as [frequency, start, length] in Hz and seconds. Made in the browser, so there is nothing to download. */
const NOTES: Record<Sound, [number, number, number][]> = {
  right: [[660, 0, 0.09], [990, 0.09, 0.16]],
  wrong: [[220, 0, 0.12], [165, 0.11, 0.2]],
  tick: [[880, 0, 0.04]],
  go: [[523, 0, 0.1], [784, 0.12, 0.22]],
  win: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.35]],
  out: [[392, 0, 0.16], [330, 0.16, 0.16], [262, 0.32, 0.35]],
}
const LOUDNESS = 0.12

let context: AudioContext | null = null

/** Browsers allow sound only after the first touch or key. */
export function unlockSound(): void {
  const unlock = () => {
    try {
      context ??= new AudioContext()
      if (context.state === 'suspended') void context.resume()
    } catch {
      // No sound on this device.
    }
  }
  // Not only once: iPhones stop the sound when the page goes to the background.
  addEventListener('pointerdown', unlock, { passive: true })
  addEventListener('keydown', unlock)
}

export function play(sound: Sound): void {
  if (!currentOptions().sound || context?.state !== 'running') return
  for (const [frequency, start, length] of NOTES[sound]) {
    const from = context.currentTime + start
    const tone = context.createOscillator()
    const volume = context.createGain()
    tone.type = sound === 'wrong' || sound === 'out' ? 'triangle' : 'sine'
    tone.frequency.value = frequency
    // Without the soft start and end there would be clicks.
    volume.gain.setValueAtTime(0, from)
    volume.gain.linearRampToValueAtTime(sound === 'tick' ? LOUDNESS / 3 : LOUDNESS, from + 0.01)
    volume.gain.exponentialRampToValueAtTime(0.0001, from + length)
    tone.connect(volume).connect(context.destination)
    tone.start(from)
    tone.stop(from + length)
  }
}

const PATTERNS = { right: 35, wrong: [60, 50, 60], win: [60, 40, 60, 40, 140], out: 250 } as const

/** iPhones don't let pages do this. */
export const canVibrate = (): boolean => 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches

export function feel(what: keyof typeof PATTERNS): void {
  if (!currentOptions().vibration || !canVibrate()) return
  const pattern = PATTERNS[what]
  navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern])
}
