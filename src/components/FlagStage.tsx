import { Maximize2, Minimize2 } from 'lucide-react'
import { flagUrl, isCutOut, ratioOf } from '../data/flags'
import { Veil } from './Veil'

interface Props {
  code: string
  alt: string
  /** How many of the squares that cover the flag are already gone. Left out for a flag that is all there. */
  pieces?: number
  /** Whether the answer is there. Only then the whole flag shines. */
  revealed?: boolean
  /** Makes the flag bigger or smaller on phones, with the name of the button. */
  zoom?: { label: string; on: boolean; toggle: () => void }
}

/** The flag on its pole, as big as its place allows. A new code hoists a new flag. */
export function FlagStage({ code, alt, pieces, revealed = false, zoom }: Props) {
  const shape = isCutOut(code) ? 'flag cut-out' : 'flag'
  const url = flagUrl(code)
  return (
    <div className="stage">
      <div className="pole" />
      {pieces === undefined ? (
        <img key={code} className={shape} src={url} alt={alt} draggable={false} />
      ) : (
        <div key={code} className={`${shape} veiled${revealed ? ' open' : ''}`} style={{ aspectRatio: ratioOf(code) }}>
          <img src={url} alt={alt} draggable={false} />
          <Veil code={code} pieces={pieces} revealed={revealed} />
        </div>
      )}
      {zoom && (
        <button
          type="button"
          className="zoom-flag"
          aria-label={zoom.label}
          aria-pressed={zoom.on}
          // Keeps the phone keyboard open.
          onMouseDown={(event) => event.preventDefault()}
          onClick={zoom.toggle}
        >
          {zoom.on ? <Minimize2 /> : <Maximize2 />}
        </button>
      )}
    </div>
  )
}
