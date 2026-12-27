import { describe, expect, it } from 'vitest'
import { COUNTRIES, EXTRA_NAMES, nameOf } from './countries'
import { flagUrl } from './flags'
import { normalize } from '../lib/match'

const codes = new Set(COUNTRIES.map((c) => c.code))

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

  it('have facts that do not contain the answer', () => {
    for (const country of COUNTRIES) {
      const facts = normalize(country.fact.en + country.fact.sl)
      for (const name of [country.name.en, country.name.sl]) {
        expect(facts, country.code).not.toContain(normalize(name))
      }
    }
  })
})
