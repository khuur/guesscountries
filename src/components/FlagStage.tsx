import type { ReactNode } from 'react'
import { flagUrl } from '../data/flags'

interface Props {
  code: string
  alt: string
  children?: ReactNode
}

/** The flag on its pole, as big as its place allows. A new code hoists a new flag. */
export function FlagStage({ code, alt, children }: Props) {
  return (
    <div className="stage">
      <div className="pole" />
      {/* Nepal's flag is not a rectangle, so it can't have a frame. */}
      <img key={code} className={code === 'np' ? 'flag cut-out' : 'flag'} src={flagUrl(code)} alt={alt} draggable={false} />
      {children}
    </div>
  )
}
