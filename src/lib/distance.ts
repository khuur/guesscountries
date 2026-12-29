import CENTRES from '../data/centres.json'

const EARTH_KM = 6371
const FARTHEST_KM = 20_015
const radians = (degrees: number) => (degrees * Math.PI) / 180
const centreOf = (code: string) => (CENTRES as unknown as Record<string, [number, number]>)[code]!.map(radians) as [number, number]

/** Between the middles of two countries, over the surface of the earth. */
export function kilometres(from: string, to: string): number {
  const [x1, y1] = centreOf(from)
  const [x2, y2] = centreOf(to)
  const h = Math.sin((y2 - y1) / 2) ** 2 + Math.cos(y1) * Math.cos(y2) * Math.sin((x2 - x1) / 2) ** 2
  return Math.round(2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h))))
}

/** The way to go, in degrees: 0 is north, 90 east. */
export function bearing(from: string, to: string): number {
  const [x1, y1] = centreOf(from)
  const [x2, y2] = centreOf(to)
  const y = Math.sin(x2 - x1) * Math.cos(y2)
  const x = Math.cos(y1) * Math.sin(y2) - Math.sin(y1) * Math.cos(y2) * Math.cos(x2 - x1)
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360)
}

/** From 0 on the other side of the world to 1 at the right place. Near ones are spread out more. */
export const warmth = (km: number): number => Math.max(0, 1 - Math.sqrt(km / FARTHEST_KM))
