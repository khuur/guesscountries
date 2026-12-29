/** What the questions are about. "Mixed" takes turns with the others. */
export type Quiz =
  | 'flags'
  | 'capitals'
  | 'lookalikes'
  | 'pick'
  /** A flag that shows up piece by piece. */
  | 'reveal'
  | 'shapes'
  | 'neighbours'
  | 'bigger'
  /** Five countries to put in order. */
  | 'order'
  /** A hidden country. Each guess says how far away it is. */
  | 'distance'
  /** From one country to another over land. */
  | 'route'
  | 'mixed'
export type Continent = 'europe' | 'asia' | 'africa' | 'northAmerica' | 'southAmerica' | 'oceania'
export type Region = Continent | 'territories'
export type Answer = 'type' | 'pin'
export type Rules = 'classic' | 'time' | 'survival' | 'versus'
export type Length = 5 | 10 | 20 | 'all'
/** Seconds for each question in a game with friends. */
export type Seconds = 15 | 30 | 60
export type Tries = 1 | 3
/** How a game with friends is won. */
export type Style =
  | 'points'
  /** Every few questions the one with the fewest points drops out. */
  | 'knockout'
  /** Only the first right answer to each question counts. */
  | 'buzzer'
  /** Players bet points on their answer before they see the question. */
  | 'bet'
/** How many games win a tournament. 0 when every game stands for itself. */
export type Cup = 0 | 2 | 3 | 4

/** What the leader of a room decides about the questions. */
export interface Limits {
  seconds: Seconds
  hints: boolean
  tries: Tries
  /** Two teams instead of everybody for themselves. */
  teams: boolean
  style: Style
  cup: Cup
  /** The question is on a big screen, and the phones are only for answering. */
  screen: boolean
}

/** Everything the player chooses before a game. The limits count only in games with friends, and are missing in older ones. */
export interface Setup extends Partial<Limits> {
  quiz: Quiz
  /** At least one, always in the order of REGIONS. */
  regions: Region[]
  answer: Answer
  /** "versus" is the game with friends, for two or more players. */
  rules: Rules
  length: Length
}

export const QUIZZES: Quiz[] = [
  'flags', 'capitals', 'lookalikes', 'pick', 'reveal', 'shapes', 'neighbours',
  'bigger', 'order', 'distance', 'route', 'mixed',
]
/** Those without their own tab. */
export const MORE_QUIZZES: Quiz[] = QUIZZES.slice(2)
export const CONTINENTS: Continent[] = ['europe', 'asia', 'africa', 'northAmerica', 'southAmerica', 'oceania']
export const REGIONS: Region[] = [...CONTINENTS, 'territories']
export const ANSWERS: Answer[] = ['type', 'pin']
export const RULES: Rules[] = ['classic', 'time', 'survival', 'versus']
export const LENGTHS: Length[] = [5, 10, 20, 'all']
export const SECONDS: Seconds[] = [15, 30, 60]
export const TRY_COUNTS: Tries[] = [1, 3]
export const STYLES: Style[] = ['points', 'knockout', 'buzzer', 'bet']
export const CUPS: Cup[] = [0, 2, 3, 4]

export const DEFAULT_SETUP: Setup = { quiz: 'flags', regions: ['europe'], answer: 'type', rules: 'classic', length: 10 }

export const limitsOf = ({
  seconds = 30,
  hints = true,
  tries = 3,
  teams = false,
  style = 'points',
  cup = 0,
  screen = false,
}: Partial<Limits>): Limits => ({
  ...{ seconds, hints, tries, style, cup, screen },
  // A team can't drop out one by one.
  teams: teams && style !== 'knockout',
})

/** Everybody gets each question at the same moment, by the server's clock. Otherwise all play at their own pace. */
export const isTogether = (setup: Partial<Limits> & { rules: Rules }): boolean =>
  setup.rules === 'versus' && (limitsOf(setup).style === 'buzzer' || limitsOf(setup).screen)

export const isKnockout = (setup: Partial<Limits> & { rules: Rules }): boolean =>
  setup.rules === 'versus' && limitsOf(setup).style === 'knockout'

export const inOrder = (regions: readonly Region[]): Region[] => REGIONS.filter((c) => regions.includes(c))
const continents = (regions: readonly Region[]) => regions.filter((region) => region !== 'territories')
/** All continents, with or without the territories. */
export const isWorld = (regions: readonly Region[]): boolean => continents(regions).length === CONTINENTS.length

/** Only these can also be answered on the map. */
export const canPin = (quiz: Quiz): boolean => quiz === 'flags' || quiz === 'capitals' || quiz === 'lookalikes'
/** Tapping something ends the question, so there is only one try. */
export const isTapping = (quiz: Quiz): boolean => quiz === 'pick' || quiz === 'bigger' || quiz === 'order'
/** With several answers for each question ten of them take long. */
const isSlow = (quiz: Quiz): boolean => quiz === 'distance' || quiz === 'route'

/** Where a quiz has enough questions. The territories are only about flags and capitals. */
export function regionsFor(quiz: Quiz): Region[] {
  if (quiz === 'flags' || quiz === 'capitals' || quiz === 'pick' || quiz === 'reveal') return REGIONS
  // Only one country in Oceania has a neighbour.
  return quiz === 'neighbours' || quiz === 'route' ? CONTINENTS.filter((region) => region !== 'oceania') : CONTINENTS
}

/** The same choices, without those that make no sense in the chosen quiz. */
export function tidy(setup: Setup): Setup {
  const allowed = regionsFor(setup.quiz)
  const regions = isWorld(setup.regions)
    ? inOrder([...CONTINENTS, ...setup.regions.filter((region) => allowed.includes(region))])
    : setup.regions.filter((region) => allowed.includes(region))
  return {
    ...setup,
    regions: regions.length ? regions : ['europe'],
    answer: canPin(setup.quiz) ? setup.answer : 'type',
  }
}

/** Another quiz with the same choices, as long as they fit. */
export function withQuiz(setup: Setup, quiz: Quiz): Setup {
  const { length } = setup
  const slower = isSlow(quiz) && !isSlow(setup.quiz)
  const quicker = !isSlow(quiz) && isSlow(setup.quiz) && length === 5
  return tidy({ ...setup, quiz, length: slower && length === 10 ? 5 : quicker ? 10 : length })
}

/** Adds or removes one region. From the whole world it goes straight to that continent. */
export function toggleRegion(regions: Region[], region: Region): Region[] {
  if (region !== 'territories' && isWorld(regions)) return inOrder([region, ...regions.filter((r) => r === 'territories')])
  if (!regions.includes(region)) return inOrder([...regions, region])
  return regions.length > 1 ? regions.filter((r) => r !== region) : regions
}

/** All continents. The territories stay as they are. */
export const wholeWorld = (regions: Region[]): Region[] => inOrder([...CONTINENTS, ...regions])

/** These games have a chosen number of questions and three tries for each. The others run until time or lives are gone. */
export function hasRounds(rules: Rules): boolean {
  return rules === 'classic' || rules === 'versus'
}

const missingOr = <T>(value: T | undefined, allowed: readonly T[]) => value === undefined || allowed.includes(value)

export function isSetup(value: unknown): value is Setup {
  if (!value || typeof value !== 'object') return false
  const setup = value as Setup
  return (
    QUIZZES.includes(setup.quiz) &&
    Array.isArray(setup.regions) &&
    setup.regions.length > 0 &&
    inOrder(setup.regions).join() === setup.regions.join() &&
    ANSWERS.includes(setup.answer) &&
    RULES.includes(setup.rules) &&
    LENGTHS.includes(setup.length) &&
    missingOr(setup.seconds, SECONDS) &&
    missingOr(setup.tries, TRY_COUNTS) &&
    missingOr(setup.hints, [true, false]) &&
    missingOr(setup.teams, [true, false]) &&
    missingOr(setup.style, STYLES) &&
    missingOr(setup.cup, CUPS) &&
    missingOr(setup.screen, [true, false])
  )
}

/** For example "europe", "europe+asia", "world" or "world+territories". */
export const regionKey = (regions: readonly Region[]): string =>
  isWorld(regions) ? ['world', ...regions.filter((r) => r === 'territories')].join('+') : regions.join('+')

/** Best scores are kept for each combination, because they can't be compared with each other. */
export function bestKey({ quiz, regions, answer, rules, length }: Setup): string {
  const game = answer === 'type' ? rules : rules === 'classic' ? 'map' : `map-${rules}`
  return [quiz, regionKey(regions), game, ...(hasRounds(rules) ? [length] : [])].join('-')
}

/** The setup a best score belongs to, or null if the key is not from this game. */
export function setupOf(key: string): Setup | null {
  const [quiz, where = ''] = key.split('-')
  const regions = where.split('+').flatMap((region) => (region === 'world' ? CONTINENTS : [region as Region]))
  for (const answer of ANSWERS) {
    for (const rules of RULES) {
      for (const length of LENGTHS) {
        const setup = { quiz, regions, answer, rules, length } as Setup
        if (isSetup(setup) && bestKey(setup) === key) return setup
      }
    }
  }
  return null
}
