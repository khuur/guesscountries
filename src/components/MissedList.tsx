import { countryByCode, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import type { Quiz } from '../lib/setup'
import { Names } from './Names'

interface Props {
  lang: Lang
  quiz: Quiz
  codes: string[]
  /** Shown instead of the fact. */
  detail?: (code: string) => string
}

export function MissedList({ lang, quiz, codes, detail }: Props) {
  return (
    <ul className="missed">
      {codes.map(countryByCode).map((country) => (
        <li key={country.code}>
          <img src={flagUrl(country.code)} alt="" loading="lazy" />
          <div>
            <h3>
              <Names country={country} quiz={quiz} lang={lang} />
            </h3>
            <p>{detail ? detail(country.code) : (quiz === 'flags' ? country.fact : country.capitalFact)[lang]}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
