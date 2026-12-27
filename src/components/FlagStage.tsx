import type { ReactNode } from 'react'
import { flagUrl } from '../data/flags'

interface Props {
  code: string
  alt: string
  /** Leaves room for the map. */
  small?: boolean
  children?: ReactNode
}

/** The flag on its pole. A new code hoists a new flag. */
export function FlagStage({ code, alt, small, children }: Props) {
  return (
    <div className={small ? 'stage small' : 'stage'}>
      <div className="pole" />
      <img key={code} className="flag" src={flagUrl(code)} alt={alt} draggable={false} />
      {children}
    </div>
  )
}
