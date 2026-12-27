import { use } from 'react'

type Outlines = Record<string, [width: number, height: number, path: string]>
let loaded: Promise<Outlines> | null = null
/** Like the maps, the outlines load only when they are needed. */
const load = () => (loaded ??= import('../data/outlines.json').then(({ default: data }) => data as unknown as Outlines))

/** One country cut out of the map, as big as its place allows. */
export default function Outline({ code, alt }: { code: string; alt: string }) {
  const shape = use(load())[code]
  if (!shape) return null
  const [width, height, path] = shape
  return (
    <svg className="outline" viewBox={`-6 -6 ${width + 12} ${height + 12}`} role="img" aria-label={alt}>
      <path d={path} />
    </svg>
  )
}
