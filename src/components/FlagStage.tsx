import type { ReactNode } from 'react'
import { flagUrl } from '../data/flags'
import { PIECES } from '../lib/veil'
import { Veil } from './Veil'

interface Props {
  code: string
  alt: string
  /** How many of the squares that cover the flag are already gone. Left out for a flag that is all there. */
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
        <div key={code} className={pieces === PIECES ? 'flag veiled open' : 'flag veiled'}>
          <img src={url} alt={alt} draggable={false} />
          <Veil code={code} pieces={pieces} />
        </div>
      )}
      {children}
    </div>
  )
}
