import { describe, expect, it } from 'vitest'
import { countriesIn } from '../lib/deck'
import { acceptedNames } from '../lib/match'
import { REGIONS } from '../lib/setup'
import { COUNTRIES, EXTRA_NAMES, nameOf } from './countries'
import { flagUrl } from './flags'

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
        if (other) expect(other.neighbours, `${code} should list ${country.code}`).toContain(country.code)
      }
    }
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

describe('maps', () => {
  it('have every country of their region', async () => {
    for (const region of REGIONS) {
      const map = (await import(`./maps/${region}.json`)) as { countries: { code: string }[] }
      expect(map.countries.map((c) => c.code).sort()).toEqual(countriesIn(region).map((c) => c.code).sort())
    }
  })
})
