import { flagUrl } from '../data/flags'

/** A small flag. */
export function Flag({ code, alt = '', lazy = false }: { code: string; alt?: string; lazy?: boolean }) {
  return <img src={flagUrl(code)} alt={alt} loading={lazy ? 'lazy' : undefined} draggable={false} />
}
