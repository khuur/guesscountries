import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../data/countries'
import { acceptedNames, distance, identify } from './match'

const code = (text: string) => identify(text, 'flags')?.country.code ?? null
const capital = (text: string) => identify(text, 'capitals')?.country.code ?? null

describe('identify', () => {
  it('recognises every accepted name as its own country', () => {
    for (const quiz of ['flags', 'capitals'] as const) {
      for (const country of COUNTRIES) {
        for (const name of acceptedNames(country, quiz)) {
          // Two territories have a capital with the same name as another one.
          expect(identify(name, quiz, [country]), name).toMatchObject({ country: { code: country.code }, exact: true })
        }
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
    expect(code('juzna koreja')).toBe('kr')
    expect(capital('Sanaa')).toBe('ye')
    expect(capital('kisinjev')).toBe('md')
  })

  it('forgives small typos', () => {
    expect(identify('Germnay', 'flags')).toMatchObject({ country: { code: 'de' }, exact: false })
    expect(code('Lichtenstien')).toBe('li')
    expect(code('Madzraska')).toBe('hu')
    expect(capital('Ljubjana')).toBe('si')
    expect(capital('Copenhagn')).toBe('dk')
  })

  it('does not guess between two similar countries', () => {
    expect(code('Slovania')).toBeNull()
    expect(code('Latva')).toBeNull()
    expect(code('Korea')).toBeNull()
    expect(code('Iceland')).toBe('is')
    expect(code('Ireland')).toBe('ie')
    expect(code('Iran')).toBe('ir')
    expect(code('Irak')).toBe('iq')
    expect(code('Sirija')).toBe('sy')
    expect(code('Srbija')).toBe('rs')
    expect(code('Niger')).toBe('ne')
    expect(code('Nigerija')).toBe('ng')
    expect(code('Dominika')).toBe('dm')
    expect(code('Dominikana')).toBe('do')
    expect(code('Gvineja')).toBe('gn')
    expect(code('Kongo')).toBe('cg')
    expect(code('Malavi')).toBe('mw')
    expect(capital('Kingston')).toBe('jm')
    expect(capital('Kingstown')).toBe('vc')
  })

  it('does not match other words', () => {
    for (const text of ['', '   ', '?', 'Atlantis', 'Narnia', 'Europe', 'asdf', 'Paris']) {
      expect(code(text), text).toBeNull()
    }
    for (const text of ['France', 'Sydney', 'Dubai']) expect(capital(text), text).toBeNull()
  })

  it('counts a swap as one edit', () => {
    expect(distance('abcd', 'abdc')).toBe(1)
    expect(distance('abc', '')).toBe(3)
  })
})
