import type { ReactNode } from 'react'
import { flagUrl } from '../data/flags'

interface Props {
  code: string
  alt: string
  /** The smaller sizes leave room for the choices or the map below. */
  size?: 'large' | 'medium' | 'small'
  children?: ReactNode
}

/** The flag on its pole. A new code hoists a new flag. */
export function FlagStage({ code, alt, size = 'large', children }: Props) {
  return (
    <div className={`stage ${size}`}>
      <div className="pole" />
      {/* Nepal's flag is not a rectangle, so it can't have a frame. */}
      <img key={code} className={code === 'np' ? 'flag cut-out' : 'flag'} src={flagUrl(code)} alt={alt} draggable={false} />
      {children}
    </div>
  )
}
