import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../data/countries'
import { distance, identify } from './match'

const code = (text: string) => identify(text)?.country.code ?? null

describe('identify', () => {
  it('recognises every name and alias as its own country', () => {
    for (const c of COUNTRIES) {
      for (const name of [c.name.en, c.name.sl, ...(c.aliases ?? [])]) {
        expect(identify(name), name).toMatchObject({ country: { code: c.code }, exact: true })
      }
    }
  })

  it('ignores case, accents, spaces and "the"', () => {
    expect(code('  sPANIJA ')).toBe('es')
    expect(code('crna gora')).toBe('me')
    expect(code('crnagora')).toBe('me')
    expect(code('The Netherlands')).toBe('nl')
    expect(code('bosnia & herzegovina')).toBe('ba')
    expect(code('Zdruzeno kraljestvo')).toBe('gb')
    expect(code('Turkiye')).toBe('tr')
  })

  it('forgives small typos', () => {
    expect(identify('Germnay')).toMatchObject({ country: { code: 'de' }, exact: false })
    expect(code('Lichtenstien')).toBe('li')
    expect(code('Madzraska')).toBe('hu')
  })

  it('does not guess between two similar countries', () => {
    expect(code('Slovania')).toBeNull()
    expect(code('Latva')).toBeNull()
    expect(code('Iceland')).toBe('is')
    expect(code('Ireland')).toBe('ie')
  })

  it('does not match other words', () => {
    for (const text of ['', '   ', '?', 'Australia', 'Avstralija', 'Japan', 'asdf']) expect(code(text), text).toBeNull()
  })

  it('counts a swap as one edit', () => {
    expect(distance('abcd', 'abdc')).toBe(1)
    expect(distance('abc', '')).toBe(3)
  })
})
