import { describe, expect, it } from 'vitest'
import { acceptedNames } from '../lib/match'
import { NO_SHAPE } from '../lib/deck'
import { CONTINENTS, REGIONS, type Region } from '../lib/setup'
import CENTRES from './centres.json'
import { COUNTRIES, EXTRA_NAMES, nameOf } from './countries'
import { flagUrl } from './flags'
import { NUMBERS } from './numbers'
import { similarTo } from './similar'

const codes = new Set(COUNTRIES.map((c) => c.code))
const words = (text: string) =>
  ` ${text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ')} `

describe('countries', () => {
  it('have unique codes and a flag', () => {
    expect(codes.size).toBe(COUNTRIES.length)
    for (const { code } of COUNTRIES) expect(flagUrl(code)).toBeTruthy()
  })

  it('have neighbours that are mutual and have a name', () => {
    for (const country of COUNTRIES) {
      for (const code of country.neighbours) {
        expect(nameOf(code, 'sl')).toBeTruthy()
        const other = COUNTRIES.find((c) => c.code === code)
        // Spain doesn't list Gibraltar, because it isn't a country.
        if (other && country.continent !== 'territories') expect(other.neighbours, `${code} should list ${country.code}`).toContain(country.code)
      }
    }
  })

  it('are complete', () => {
    const count = (continent: string) => COUNTRIES.filter((c) => c.continent === continent).length
    expect(REGIONS.map(count)).toEqual([47, 47, 54, 23, 12, 14, 28])
    expect(Object.keys(NUMBERS).sort()).toEqual([...codes].sort())
  })

  it('are not also listed as extra names', () => {
    expect(Object.keys(EXTRA_NAMES).filter((code) => codes.has(code))).toEqual([])
  })

  it('have hints that do not contain the answer', () => {
    for (const country of COUNTRIES) {
      const names = acceptedNames(country, 'flags').map(words)
      const capitals = acceptedNames(country, 'capitals').map(words)
      for (const text of Object.values(country.fact)) {
        for (const name of names) expect(words(text), country.code).not.toContain(name)
      }
      for (const text of Object.values(country.capitalFact)) {
        for (const name of [...names, ...capitals]) expect(words(text), country.code).not.toContain(name)
      }
    }
  })
})

describe('flags', () => {
  it('that are similar are all in the game', () => {
    const similar = COUNTRIES.filter(({ code }) => similarTo(code).length)
    expect(similar.length).toBeGreaterThan(70)
    for (const { code } of similar) expect(similarTo(code).every((other) => codes.has(other)), code).toBe(true)
  })
})

describe('maps', () => {
  it('have an outline for each country that needs one', async () => {
    const outlines = (await import('./outlines.json')).default as unknown as Record<string, unknown>
    const needed = COUNTRIES.filter((c) => c.continent !== 'territories' && !NO_SHAPE.includes(c.code))
    expect(needed.filter(({ code }) => !outlines[code])).toEqual([])
  })

  it('have every country of their region', async () => {
    const maps = Object.fromEntries(CONTINENTS.map((c) => [c as string, [c as Region]]))
    for (const [name, regions] of Object.entries({ ...maps, eurasia: ['europe', 'asia'], world: REGIONS } as Record<string, Region[]>)) {
      const map = (await import(`./maps/${name}.json`)) as { countries: { code: string }[] }
      const expected = COUNTRIES.filter((c) => regions.includes(c.continent)).map((c) => c.code)
      expect(map.countries.map((c) => c.code).sort(), name).toEqual(expected.sort())
    }
  })
})

it('every country has a middle to measure distances from', () => {
  expect(COUNTRIES.filter(({ code }) => !(code in CENTRES))).toEqual([])
})
