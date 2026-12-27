export type Quiz = 'flags' | 'capitals'
export type Region = 'europe' | 'asia' | 'all'
export type Answer = 'type' | 'pin'
export type Rules = 'classic' | 'time' | 'survival' | 'versus'
export type Length = 10 | 20 | 'all'

/** Everything the player chooses before a game. */
export interface Setup {
  quiz: Quiz
  region: Region
  answer: Answer
  rules: Rules
  length: Length
}

export const QUIZZES: Quiz[] = ['flags', 'capitals']
export const REGIONS: Region[] = ['europe', 'asia', 'all']
export const ANSWERS: Answer[] = ['type', 'pin']
export const RULES: Rules[] = ['classic', 'time', 'survival', 'versus']
export const LENGTHS: Length[] = [10, 20, 'all']

export const DEFAULT_SETUP: Setup = { quiz: 'flags', region: 'europe', answer: 'type', rules: 'classic', length: 10 }

/** These games have a chosen number of questions and three tries for each. The others run until time or lives are gone. */
export function hasRounds(rules: Rules): boolean {
  return rules === 'classic' || rules === 'versus'
}

export function isSetup(value: unknown): value is Setup {
  if (!value || typeof value !== 'object') return false
  const setup = value as Setup
  return (
    QUIZZES.includes(setup.quiz) &&
    REGIONS.includes(setup.region) &&
    ANSWERS.includes(setup.answer) &&
    RULES.includes(setup.rules) &&
    LENGTHS.includes(setup.length)
  )
}

/** Best scores are kept for each combination, because they can't be compared with each other. */
export function bestKey({ quiz, region, answer, rules, length }: Setup): string {
  const game = answer === 'type' ? rules : rules === 'classic' ? 'map' : `map-${rules}`
  return [quiz, region, game, ...(hasRounds(rules) ? [length] : [])].join('-')
}
