import { countryByCode, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import type { Quiz } from '../lib/setup'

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
      {codes.map(countryByCode).map(({ code, name, capital, fact, capitalFact }) => (
        <li key={code}>
          <img src={flagUrl(code)} alt="" loading="lazy" />
          <div>
            <h3>{quiz === 'flags' ? name[lang] : `${name[lang]}: ${capital[lang]}`}</h3>
            <p>{detail ? detail(code) : (quiz === 'flags' ? fact : capitalFact)[lang]}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
