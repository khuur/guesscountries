import { useLayoutEffect, useMemo, useRef } from 'react'
import { COLUMNS, openingOrder, PIECES, ROWS } from '../lib/veil'

/** How long one square takes to go. */
const SQUARE_MS = 420
/** The rest of the squares go in a wave, from the last one that opened to the farthest corner. */
const WAVE_MS = 420
/** Then a light runs once over the whole flag. */
const SHINE_MS = 650
/** The light that passes over the closed squares while everybody is thinking. */
const GLINT_EVERY_MS = 3_600
/** More squares at once than time alone opens: the answer is there. */
const MANY = 30

type Rgb = [number, number, number]
const COVER: Rgb = [18, 42, 86]
const GLINT: Rgb = [74, 124, 200]
const GOLD: Rgb = [255, 212, 59]

/** The colours of a square that goes, and when it has them. Straight from blue to gold it would turn brown. */
const GLOW: [number, Rgb][] = [
  [0, COVER],
  [0.12, [112, 170, 246]],
  [0.26, [255, 250, 226]],
  [0.5, GOLD],
  [1, [255, 176, 32]],
]

const mix = (a: Rgb, b: Rgb, part: number) =>
  `rgb(${a.map((from, i) => Math.round(from + (b[i]! - from) * part)).join(' ')})`
function glow(part: number): string {
  const next = Math.max(1, GLOW.findIndex(([at]) => at >= part))
  const [from, a] = GLOW[next - 1]!
  const [to, b] = GLOW[next]!
  return mix(a, b, (part - from) / (to - from))
}
const easeIn = (x: number) => x * x * x

/** The squares over a flag. Drawn on a canvas, so hundreds of them also move smoothly on a phone. */
export function Veil({ code, pieces }: { code: string; pieces: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const turns = useMemo(() => openingOrder(code), [code])
  /** When each square starts to go. After a reload the ones from before are gone already. */
  const starts = useRef<number[]>([])
  const last = useRef({ pieces: 0, at: 0, shineAt: Infinity })
  const redraw = useRef(() => {})

  // Before the browser paints, or the flag would be there for a moment.

  useLayoutEffect(() => {
    const element = canvas.current!
    const context = element.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const tones = turns.map((turn) => ((turn * 7919) % 97) / 97)
    let frame = 0

    function draw(now: number) {
      frame = 0
      const { width, height } = element
      const still = calm.matches
      const line = Math.max(1, Math.round(width / 500))
      // From before the first corner to after the last one, with a pause in between.
      const glint = ((now % GLINT_EVERY_MS) / GLINT_EVERY_MS) * 2.6 - 0.3
      let closed = 0
      context.clearRect(0, 0, width, height)
      for (let place = 0; place < PIECES; place++) {
        const column = place % COLUMNS
        const row = Math.floor(place / COLUMNS)
        const left = Math.round((column * width) / COLUMNS)
        const top = Math.round((row * height) / ROWS)
        const w = Math.round(((column + 1) * width) / COLUMNS) - left
        const h = Math.round(((row + 1) * height) / ROWS) - top
        const part = (now - (starts.current[place] ?? Infinity)) / SQUARE_MS
        if (part >= 1 || (still && part > -Infinity)) continue
        closed++
        const near = still ? 0 : Math.max(0, 1 - Math.abs(column / COLUMNS + (row / ROWS) * 0.5 - glint) / 0.16)
        const light = tones[place]! * 0.14 + near * near * 0.55
        if (part <= 0) {
          context.fillStyle = mix(COVER, GLINT, light)
          context.fillRect(left, top, w, h)
          context.fillStyle = 'rgb(255 255 255 / 0.13)'
          context.fillRect(left, top, w, line)
          context.fillRect(left, top, line, h)
          context.fillStyle = 'rgb(0 0 0 / 0.28)'
          context.fillRect(left, top + h - line, w, line)
          context.fillRect(left + w - line, top, line, h)
          continue
        }
        // It lights up, then turns and shrinks away. A golden edge stays a little longer.
        const size = 1 - easeIn(part)
        context.save()
        context.translate(left + w / 2, top + h / 2)
        context.globalAlpha = 1 - part
        context.strokeStyle = mix(GOLD, [255, 255, 255], 0.35)
        context.lineWidth = line * 1.5
        context.strokeRect(-w / 2, -h / 2, w, h)
        context.globalAlpha = Math.min(1, 1.6 - part * 1.6)
        context.rotate(easeIn(part) * (turns[place]! % 2 ? 1.2 : -1.2))
        context.scale(size, size)
        context.fillStyle = glow(part)
        context.fillRect(-w / 2, -h / 2, w, h)
        context.restore()
      }
      const shine = (now - last.current.shineAt) / SHINE_MS
      if (!still && shine > 0 && shine < 1) {
        const middle = (shine * 1.8 - 0.4) * width
        const band = context.createLinearGradient(middle - width * 0.2, 0, middle + width * 0.2, height * 0.35)
        band.addColorStop(0, 'rgb(255 255 255 / 0)')
        band.addColorStop(0.5, 'rgb(255 255 255 / 0.6)')
        band.addColorStop(1, 'rgb(255 255 255 / 0)')
        context.fillStyle = band
        context.fillRect(0, 0, width, height)
      }
      // Nothing left to move.
      if (!still && (closed || (last.current.shineAt < Infinity && shine < 1))) frame = requestAnimationFrame(draw)
    }
    redraw.current = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = element
      const scale = Math.min(2, devicePixelRatio || 1)
      element.width = Math.round(clientWidth * scale)
      element.height = Math.round(clientHeight * scale)
      // At once: a canvas is empty after its size has changed, and would show the flag.
      cancelAnimationFrame(frame)
      draw(performance.now())
    })
    resize.observe(element)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame)
      frame = 0
    }
  }, [turns])

  useLayoutEffect(() => {
    const now = performance.now()
    const before = last.current
    const fresh = before.at === 0
    const count = pieces - before.pieces
    if (fresh) {
      starts.current = turns.map((turn) => (turn < pieces ? -Infinity : Infinity))
    } else if (count > MANY) {
      const from = turns.indexOf(Math.max(0, before.pieces - 1))
      const distance = (place: number) =>
        Math.hypot((place % COLUMNS) - (from % COLUMNS), Math.floor(place / COLUMNS) - Math.floor(from / COLUMNS))
      const farthest = Math.max(...turns.map((_, place) => distance(place)))
      turns.forEach((turn, place) => {
        if (turn >= before.pieces && turn < pieces) starts.current[place] = now + (distance(place) / farthest) * WAVE_MS
      })
    } else {
      // The clock opens a few at a time. One after another until its next step looks better.
      const step = Math.min(250, now - before.at) / Math.max(1, count)
      turns.forEach((turn, place) => {
        if (turn >= before.pieces && turn < pieces) starts.current[place] = now + (turn - before.pieces) * step
      })
    }
    const done = pieces === PIECES && !fresh && count > 0
    last.current = { pieces, at: now, shineAt: done ? now + (count > MANY ? WAVE_MS * 0.8 : SQUARE_MS) : before.shineAt }
    redraw.current()
  }, [pieces, turns])

  return <canvas ref={canvas} className="veil" aria-hidden="true" />
}
