import { countryByCode, type Country } from '../data/countries'
import { looksLike, similarTo } from '../data/similar'
import { NUMBERS } from '../data/numbers'
import { countriesIn, NO_SHAPE } from './deck'
import { seeded, shuffle } from './random'
import { destinationOf } from './route'
import { CONTINENTS, type Answer, type Quiz, type Setup } from './setup'

/** What a single question asks. */
export type Topic = Exclude<Quiz, 'lookalikes' | 'reveal' | 'mixed'>
export type Measure = 'people' | 'land'

export interface Question {
  topic: Topic
  /** "pick" is a tap on one of the options, "order" on all of them. */
  answer: Answer | 'pick' | 'order'
  country: Country
  /** What can be tapped, by country. Empty when the answer is typed or pinned. */
  options: string[]
  /** The country to type, pin or tap. */
  right: string
  measure: Measure | null
  /** Where a trip goes. */
  target: string | null
  /** The flag shows up piece by piece. */
  veiled: boolean
}

/** Mixed games go through these in turn. */
const MIXED: [Topic, Answer | 'pick'][] = [
  ['flags', 'type'],
  ['capitals', 'type'],
  ['pick', 'pick'],
  ['flags', 'pin'],
  ['shapes', 'type'],
]

const FLAGS_TO_PICK = 6
const TO_ORDER = 5
/** How many times as big one of two countries has to be, so a new census doesn't change the answer. */
const CLEARLY = 1.2

export const numberOf = (code: string, measure: Measure): number => NUMBERS[code]![measure === 'people' ? 0 : 1]

function taskOf({ quiz, answer }: Setup, country: Country, index: number): [Topic, Question['answer']] {
  if (quiz === 'mixed') {
    const task = MIXED[index % MIXED.length]!
    return task[0] === 'shapes' && NO_SHAPE.includes(country.code) ? ['flags', 'type'] : task
  }
  if (quiz === 'flags' || quiz === 'lookalikes') return ['flags', answer]
  if (quiz === 'capitals') return ['capitals', answer]
  if (quiz === 'reveal') return ['flags', 'type']
  if (quiz === 'order') return ['order', 'order']
  return [quiz, quiz === 'pick' || quiz === 'bigger' ? 'pick' : 'type']
}

/** Similar flags first, so knowing roughly what it looks like is not enough. */
function flagsToPick(country: Country, random: () => number): string[] {
  const usable = (code: string) => code !== country.code && !looksLike(code, country.code)
  const similar = shuffle(similarTo(country.code).filter(usable), random).slice(0, 3)
  const near = shuffle(countriesIn([country.continent]).map((c) => c.code), random).filter(
    (code) => usable(code) && !similar.includes(code) && !similar.some((other) => looksLike(other, code)),
  )
  return shuffle([country.code, ...[...similar, ...near].slice(0, FLAGS_TO_PICK - 1)], random)
}

function rivalOf(country: Country, setup: Setup, measure: Measure, random: () => number): string {
  const size = numberOf(country.code, measure)
  const ratio = (code: string) => {
    const other = numberOf(code, measure)
    return Math.max(size, other) / Math.min(size, other)
  }
  const others = countriesIn(setup.regions)
    .map((c) => c.code)
    .filter((code) => code !== country.code && ratio(code) >= CLEARLY)
  // The closer ones are more fun: one of the nearest third.
  const close = others.sort((a, b) => ratio(a) - ratio(b)).slice(0, Math.max(4, Math.ceil(others.length / 3)))
  // Practice can be about a single country.
  return close[Math.floor(random() * close.length)] ?? (country.code === 'si' ? 'hr' : 'si')
}

/** Five countries that are clearly different in size. */
function countriesToOrder(country: Country, setup: Setup, measure: Measure, random: () => number): string[] {
  const chosen = [country.code]
  const near = countriesIn(setup.regions)
  // A round of practice can be about too few countries.
  for (const { code } of [...shuffle(near, random), ...shuffle(countriesIn([...CONTINENTS]), random)]) {
    const size = numberOf(code, measure)
    const clear = chosen.every((other) => {
      const rival = numberOf(other, measure)
      return Math.max(size, rival) / Math.min(size, rival) >= CLEARLY
    })
    if (clear) chosen.push(code)
    if (chosen.length === TO_ORDER) break
  }
  return shuffle(chosen, random)
}

/** The options of such a question as they should be, the biggest first. */
export const inRightOrder = ({ options, measure }: Pick<Question, 'options' | 'measure'>): string[] =>
  options.toSorted((a, b) => numberOf(b, measure!) - numberOf(a, measure!))

/** Everything about one question. It depends only on the deck, so players in a room get the same. */
export function questionOf(setup: Setup, deck: readonly string[], index: number): Question {
  const country = countryByCode(deck[index]!)
  const [topic, answer] = taskOf(setup, country, index)
  const question: Question = {
    ...{ topic, answer, country, options: [], measure: null, target: null },
    right: country.code,
    veiled: setup.quiz === 'reveal',
  }
  if (answer !== 'pick' && answer !== 'order' && topic !== 'route') return question

  // Only by the questions so far: a learning round adds others later.
  const random = seeded(deck.slice(0, index + 1).join(' '))
  if (topic === 'route') {
    const places = countriesIn(setup.regions).map(({ code }) => code)
    return { ...question, target: destinationOf(country.code, places, random) }
  }
  if (topic === 'pick') return { ...question, options: flagsToPick(country, random) }
  const measure: Measure = random() < 0.5 ? 'people' : 'land'
  if (topic === 'order') return { ...question, measure, options: countriesToOrder(country, setup, measure, random) }
  const options = shuffle([country.code, rivalOf(country, setup, measure, random)], random)
  const [a, b] = options as [string, string]
  return { ...question, measure, options, right: numberOf(a, measure) > numberOf(b, measure) ? a : b }
}

/** The options left after the hint that takes half of them away. */
export function halfOf({ options, right }: Question): string[] {
  const kept = options.filter((code) => code !== right).slice(0, Math.ceil(options.length / 2) - 1)
  return options.filter((code) => code === right || kept.includes(code))
}
