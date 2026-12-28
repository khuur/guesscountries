import type { CSSProperties } from 'react'
import { flagUrl, isCutOut, ratioOf } from '../data/flags'

const SLICES = 28
/** How far the cloth goes up and down, as a part of its height. */
const HEIGHT = 0.045
const TURN = 2 * Math.PI

/**
 * Upright slices of any flag, moved along a sine curve. Each one is also slanted, so the edge is smooth and not a staircase.
 * At the pole the cloth is held, so the curve grows from there.
 */
function slicesOf(ratio: number): CSSProperties[] {
  return Array.from({ length: SLICES }, (_, i) => {
    const x = (i + 0.5) / SLICES
    const free = 1 - (1 - x) ** 3
    const move = 100 * HEIGHT * free
    // The slope of the curve, split into the parts that go with the sine and with the cosine.
    const slantSin = (HEIGHT / ratio) * 3 * (1 - x) ** 2
    const slantCos = (HEIGHT / ratio) * free * TURN
    const [sin, cos] = [Math.sin(TURN * x), Math.cos(TURN * x)]
    return {
      '--i': i,
      '--move': move.toFixed(3),
      '--sin': slantSin.toFixed(4),
      '--cos': slantCos.toFixed(4),
      '--start': (x - 1).toFixed(4),
      transform: `translateY(${(move * sin).toFixed(3)}%) skewY(${Math.atan(slantSin * sin + slantCos * cos).toFixed(4)}rad)`,
    } as CSSProperties
  })
}

const SHAPES = new Map<number, CSSProperties[]>()
function shapeFor(ratio: number): CSSProperties[] {
  if (!SHAPES.has(ratio)) SHAPES.set(ratio, slicesOf(ratio))
  return SHAPES.get(ratio)!
}

/** A flag in the wind, only for decoration. In the game flags are always flat, so they can be recognised. */
export function WavingFlag({ code, moving = false }: { code: string; moving?: boolean }) {
  const aspectRatio = ratioOf(code)
  // Slices of a flag that isn't a rectangle would show where they are cut.
  if (isCutOut(code)) return <img className="waving cut-out" style={{ aspectRatio }} src={flagUrl(code)} alt="" draggable={false} />
  return (
    <span
      className={moving ? 'waving moving' : 'waving'}
      style={{ aspectRatio, '--flag': `url("${flagUrl(code)}")`, '--slices': SLICES } as CSSProperties}
      aria-hidden="true"
    >
      {shapeFor(aspectRatio).map((style, i) => (
        <i key={i} style={style} />
      ))}
    </span>
  )
}

/** Up to three flags on their poles behind the hills: the first is the big one in the middle. */
export function Masts({ codes }: { codes: string[] }) {
  const places = ['main', 'left', 'right']
  return (
    <div className="masts" aria-hidden="true">
      {codes.slice(0, 3).map((code, i) => (
        <div key={places[i]} className={`mast ${places[i]}`}>
          <WavingFlag key={code} code={code} moving />
        </div>
      ))}
    </div>
  )
}
