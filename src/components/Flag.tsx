import { flagUrl, isCutOut, ratioOf } from '../data/flags'

/** A small flag. */
export function Flag({ code, alt = '', lazy = false }: { code: string; alt?: string; lazy?: boolean }) {
  return (
    <img
      className={isCutOut(code) ? 'cut-out' : undefined}
      style={{ aspectRatio: ratioOf(code) }}
      src={flagUrl(code)}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      draggable={false}
    />
  )
}
