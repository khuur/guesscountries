export type Quiz = 'flags' | 'capitals'
export type Continent = 'europe' | 'asia' | 'africa' | 'northAmerica' | 'southAmerica' | 'oceania'
export type Answer = 'type' | 'pin'
export type Rules = 'classic' | 'time' | 'survival' | 'versus'
export type Length = 10 | 20 | 'all'

/** Everything the player chooses before a game. */
export interface Setup {
  quiz: Quiz
  /** At least one, always in the order of CONTINENTS. */
  regions: Continent[]
  answer: Answer
  /** "versus" is the game with friends, for two or more players. */
  rules: Rules
  length: Length
}

export const QUIZZES: Quiz[] = ['flags', 'capitals']
export const CONTINENTS: Continent[] = ['europe', 'asia', 'africa', 'northAmerica', 'southAmerica', 'oceania']
export const ANSWERS: Answer[] = ['type', 'pin']
export const RULES: Rules[] = ['classic', 'time', 'survival', 'versus']
export const LENGTHS: Length[] = [10, 20, 'all']

export const DEFAULT_SETUP: Setup = { quiz: 'flags', regions: ['europe'], answer: 'type', rules: 'classic', length: 10 }

export const inOrder = (regions: readonly Continent[]): Continent[] => CONTINENTS.filter((c) => regions.includes(c))
export const isWorld = (regions: readonly Continent[]): boolean => regions.length === CONTINENTS.length

/** Adds or removes one continent. From the whole world it goes straight to that continent. */
export function toggleRegion(regions: Continent[], region: Continent): Continent[] {
  if (isWorld(regions)) return [region]
  if (!regions.includes(region)) return inOrder([...regions, region])
  return regions.length > 1 ? regions.filter((r) => r !== region) : regions
}

/** These games have a chosen number of questions and three tries for each. The others run until time or lives are gone. */
export function hasRounds(rules: Rules): boolean {
  return rules === 'classic' || rules === 'versus'
}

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
    LENGTHS.includes(setup.length)
  )
}

/** For example "europe", "europe+asia" or "world". */
export const regionKey = (regions: readonly Continent[]): string => (isWorld(regions) ? 'world' : regions.join('+'))

/** Best scores are kept for each combination, because they can't be compared with each other. */
export function bestKey({ quiz, regions, answer, rules, length }: Setup): string {
  const game = answer === 'type' ? rules : rules === 'classic' ? 'map' : `map-${rules}`
  return [quiz, regionKey(regions), game, ...(hasRounds(rules) ? [length] : [])].join('-')
}

/** The setup a best score belongs to, or null if the key is not from this game. */
export function setupOf(key: string): Setup | null {
  const [quiz, where = ''] = key.split('-')
  const regions = where === 'world' ? CONTINENTS : (where.split('+') as Continent[])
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
