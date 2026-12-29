import { useLayoutEffect, useMemo, useRef } from 'react'
import { flagUrl, isCutOut, ratioOf } from '../data/flags'
import { currentOptions } from '../lib/options'
import { gridOf, openingOrder } from '../lib/veil'

/** How long one square takes to go. */
const SQUARE_MS = 320
/** With the answer the rest go in a wave, from the last one that opened to the farthest corner. */
const WAVE_MS = 360
/** Then a light runs once over the whole flag. Nothing shines before that. */
const SHINE_MS = 620

interface Props {
  code: string
  /** How many are open. */
  pieces: number
  /** The answer is there: somebody knew it, or the time is up. */
  revealed: boolean
}

/** The squares over a flag. Drawn on a canvas, so hundreds of them also move smoothly on a phone. */
export function Veil({ code, pieces, revealed }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const turns = useMemo(() => openingOrder(code, ratioOf(code)), [code])
  const { columns, rows } = useMemo(() => gridOf(ratioOf(code)), [code])
  /** When each square starts to go. After a reload the ones from before are gone already. */
  const starts = useRef<number[]>([])
  const last = useRef({ pieces: 0, revealed, at: 0, shineAt: Infinity })
  const redraw = useRef(() => {})

  // Both before the browser paints, or the flag would be there for a moment.
  useLayoutEffect(() => {
    const element = canvas.current!
    const context = element.getContext('2d')!
    // Slightly different dark browns, so it looks like a mosaic. Almost no flag has any.
    const covers = turns.map((turn) => {
      const tone = ((turn * 7919) % 97) / 97
      return `rgb(${66 + tone * 16} ${44 + tone * 12} ${28 + tone * 10})`
    })
    let frame = 0

    function draw(now: number) {
      frame = 0
      const { width, height } = element
      const still = !currentOptions().animations
      const line = Math.max(1, Math.round(width / 500))
      let moving = false
      context.clearRect(0, 0, width, height)
      for (let place = 0; place < turns.length; place++) {
        const start = starts.current[place] ?? Infinity
        const part = Math.max(0, (now - start) / SQUARE_MS)
        if (part >= 1 || (still && start < Infinity)) continue
        if (start < Infinity) moving = true
        const column = place % columns
        const row = Math.floor(place / columns)
        const left = Math.round((column * width) / columns)
        const top = Math.round((row * height) / rows)
        const w = Math.round(((column + 1) * width) / columns) - left
        const h = Math.round(((row + 1) * height) / rows) - top
        // It fades and gets a little smaller.
        const eased = part * part * (3 - 2 * part)
        const dx = Math.round(w * eased * 0.2)
        const dy = Math.round(h * eased * 0.2)
        context.globalAlpha = 1 - eased
        context.fillStyle = covers[place]!
        context.fillRect(left + dx, top + dy, w - 2 * dx, h - 2 * dy)
        if (part > 0) continue
        context.fillStyle = 'rgb(255 255 255 / 0.13)'
        context.fillRect(left, top, w, line)
        context.fillRect(left, top, line, h)
        context.fillStyle = 'rgb(0 0 0 / 0.28)'
        context.fillRect(left, top + h - line, w, line)
        context.fillRect(left + w - line, top, line, h)
      }
      context.globalAlpha = 1
      const { shineAt } = last.current
      const shine = (now - shineAt) / SHINE_MS
      if (!still && shine > 0 && shine < 1) {
        const middle = (shine * 1.8 - 0.4) * width
        const band = context.createLinearGradient(middle - width * 0.2, 0, middle + width * 0.2, height * 0.35)
        band.addColorStop(0, 'rgb(255 255 255 / 0)')
        band.addColorStop(0.5, 'rgb(255 255 255 / 0.6)')
        band.addColorStop(1, 'rgb(255 255 255 / 0)')
        context.fillStyle = band
        context.fillRect(0, 0, width, height)
      }
      // Between two squares nothing has to be drawn.
      if (!still && (moving || (shineAt < Infinity && shine < 1))) frame = requestAnimationFrame(draw)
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
  }, [turns, columns, rows])

  useLayoutEffect(() => {
    const now = performance.now()
    const before = last.current
    const fresh = before.at === 0
    const count = pieces - before.pieces
    const opening = (turn: number) => turn >= before.pieces && turn < pieces
    if (fresh) {
      starts.current = turns.map((turn) => (turn < pieces ? -Infinity : Infinity))
    } else if (revealed) {
      const from = turns.indexOf(Math.max(...turns.filter((turn) => turn < Math.max(1, before.pieces))))
      const distances = turns.map((_, place) =>
        Math.hypot((place % columns) - (from % columns), Math.floor(place / columns) - Math.floor(from / columns)),
      )
      const farthest = Math.max(...distances)
      turns.forEach((turn, place) => {
        if (opening(turn)) starts.current[place] = now + (distances[place]! / farthest) * WAVE_MS
      })
    } else {
      // The clock opens a few at a time. One after another until its next step looks better.
      const step = Math.min(250, now - before.at) / Math.max(1, count)
      turns.forEach((turn, place) => {
        if (opening(turn)) starts.current[place] = now + (turn - before.pieces) * step
      })
    }
    const answered = revealed && !before.revealed
    const shineAt = answered ? now + (count > 0 ? WAVE_MS + SQUARE_MS * 0.3 : 0) : before.shineAt
    last.current = { pieces, revealed, at: now, shineAt }
    redraw.current()
  }, [pieces, revealed, turns, columns])

  // Only over the flag, not over the empty corner next to Nepal's.
  const maskImage = isCutOut(code) ? `url("${flagUrl(code)}")` : undefined
  return <canvas ref={canvas} className="veil" style={{ maskImage }} aria-hidden="true" />
}
