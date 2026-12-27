import type { ReactNode } from 'react'
import { flagUrl } from '../data/flags'
import { Veil } from './Veil'

interface Props {
  code: string
  alt: string
  /** How many of the squares that cover the flag are already gone. Left out for a flag that is all there. */
  pieces?: number
  /** Whether the answer is there. Only then the whole flag shines. */
  revealed?: boolean
  children?: ReactNode
}

/** The flag on its pole, as big as its place allows. A new code hoists a new flag. */
export function FlagStage({ code, alt, pieces, revealed = false, children }: Props) {
  // Nepal's flag is not a rectangle, so it can't have a frame.
  const shape = code === 'np' ? 'flag cut-out' : 'flag'
  const url = flagUrl(code)
  return (
    <div className="stage">
      <div className="pole" />
      {pieces === undefined ? (
        <img key={code} className={shape} src={url} alt={alt} draggable={false} />
      ) : (
        <div key={code} className={revealed ? 'flag veiled open' : 'flag veiled'}>
          <img src={url} alt={alt} draggable={false} />
          <Veil code={code} pieces={pieces} revealed={revealed} />
        </div>
      )}
      {children}
    </div>
  )
}
