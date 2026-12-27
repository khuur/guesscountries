import { useMemo, type ReactNode } from 'react'
import { flagUrl } from '../data/flags'
import { PIECES } from '../lib/game'
import { seeded, shuffle } from '../lib/random'

interface Props {
  code: string
  alt: string
  /** How many of the pieces that cover the flag are already gone. Left out for a flag that is all there. */
  pieces?: number
  children?: ReactNode
}

/** The flag on its pole, as big as its place allows. A new code hoists a new flag. */
export function FlagStage({ code, alt, pieces, children }: Props) {
  // Nepal's flag is not a rectangle, so it can't have a frame.
  const shape = code === 'np' ? 'flag cut-out' : 'flag'
  const url = flagUrl(code)
  return (
    <div className="stage">
      <div className="pole" />
      {pieces === undefined ? (
        <img key={code} className={shape} src={url} alt={alt} draggable={false} />
      ) : (
        <div key={code} className="flag veiled">
          <img src={url} alt={alt} draggable={false} />
          <Veil code={code} pieces={pieces} />
        </div>
      )}
      {children}
    </div>
  )
}

/** The same pieces go first for everybody. */
function Veil({ code, pieces }: { code: string; pieces: number }) {
  const turns = useMemo(() => shuffle([...Array(PIECES).keys()], seeded(`veil ${code}`)), [code])
  return (
    <div className="veil" aria-hidden="true">
      {turns.map((turn, place) => (
        <i key={place} className={turn < pieces ? 'gone' : undefined} />
      ))}
    </div>
  )
}
