interface Props {
  length: number
  results: boolean[]
  /** Marks the question after the last result. */
  current?: boolean
}

/** One pennant for each question in the round. */
export function Bunting({ length, results, current = false }: Props) {
  return (
    <div className={length > 60 ? 'bunting many' : 'bunting'} aria-hidden="true">
      {Array.from({ length }, (_, i) => {
        const done = results[i]
        const state = done === undefined ? (current && i === results.length ? 'now' : '') : done ? 'hit' : 'miss'
        return <i key={i} className={state} />
      })}
    </div>
  )
}
