import { seeded } from './random'

/** The squares over a flag in "Bit by bit". Flags are drawn 4:3, so these are really square. */
export const COLUMNS = 20
export const ROWS = 15
export const PIECES = COLUMNS * ROWS

/** How often the next square starts a new patch, instead of making one bigger. */
const NEW_PATCH = 1 / 18

/**
 * When each square opens: 0 for the first one. The same for everybody.
 * They grow in patches. Spread evenly, a few of them would already show what the whole flag looks like.
 */
export function openingOrder(code: string): number[] {
  const random = seeded(`veil ${code}`)
  const turns = new Array<number>(PIECES).fill(-1)
  const closed = new Set(turns.keys())
  /** Closed squares next to an open one. */
  const edge = new Set<number>()
  const oneOf = (places: Set<number>) => [...places][Math.floor(random() * places.size)]!
  for (let turn = 0; turn < PIECES; turn++) {
    const place = !edge.size || random() < NEW_PATCH ? oneOf(closed) : oneOf(edge)
    turns[place] = turn
    closed.delete(place)
    edge.delete(place)
    const column = place % COLUMNS
    const around = [column > 0 && place - 1, column < COLUMNS - 1 && place + 1, place - COLUMNS, place + COLUMNS]
    for (const next of around) if (next !== false && closed.has(next)) edge.add(next)
  }
  return turns
}
