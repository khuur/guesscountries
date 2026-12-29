import { seeded } from './random'

/** The steps in which a flag opens in "Bit by bit". On a 4:3 flag each of them is one square. */
export const PIECES = 300

/** About as many squares as steps, and really square also on a flag that is not 4:3. */
export function gridOf(ratio: number): { columns: number; rows: number } {
  const rows = Math.round(Math.sqrt(PIECES / ratio))
  return { columns: Math.round(rows * ratio), rows }
}

/** How often the next square starts a new patch, instead of making one bigger. */
const NEW_PATCH = 1 / 18

/**
 * The step in which each square opens: 0 for the first one. The same for everybody.
 * They grow in patches. Spread evenly, a few of them would already show what the whole flag looks like.
 */
export function openingOrder(code: string, ratio = 4 / 3): number[] {
  const { columns, rows } = gridOf(ratio)
  const count = columns * rows
  const random = seeded(`veil ${code}`)
  const turns = new Array<number>(count).fill(-1)
  const closed = new Set(turns.keys())
  /** Closed squares next to an open one. */
  const edge = new Set<number>()
  const oneOf = (places: Set<number>) => [...places][Math.floor(random() * places.size)]!
  for (let turn = 0; turn < count; turn++) {
    const place = !edge.size || random() < NEW_PATCH ? oneOf(closed) : oneOf(edge)
    turns[place] = Math.floor((turn * PIECES) / count)
    closed.delete(place)
    edge.delete(place)
    const column = place % columns
    const around = [column > 0 && place - 1, column < columns - 1 && place + 1, place - columns, place + columns]
    for (const next of around) if (next !== false && closed.has(next)) edge.add(next)
  }
  return turns
}
