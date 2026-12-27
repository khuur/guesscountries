import { Check, Lightbulb, X } from 'lucide-react'
import { countryByCode, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { formatNumber, type Strings } from '../i18n'
import type { Quiz } from '../lib/setup'
import type { Standing } from '../lib/standings'
import { Avatar } from './Avatar'
import { Names } from './Names'

interface Props {
  t: Strings
  lang: Lang
  quiz: Quiz
  /** The questions, in the order in which everybody got them. */
  deck: string[]
  standings: Standing[]
}

/** What the pennants stand for: each question, and who knew the answer. */
export function Review({ t, lang, quiz, deck, standings }: Props) {
  return (
    <div className="review">
      <h2>{t.review.title}</h2>
      <ul className="legend" aria-hidden="true">
        <li>
          <span className="mark hit">1</span> {t.review.tries}
        </li>
        <li>
          <Lightbulb /> {t.review.hint}
        </li>
      </ul>
      <div className="scroller">
        <table>
          <thead>
            <tr>
              <td />
              {standings.map(({ id, name }) => (
                <th key={id} scope="col" aria-label={name} title={name}>
                  <Avatar id={id} name={name} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {deck.map(countryByCode).map((country, i) => (
              <tr key={country.code}>
                <th scope="row">
                  <div>
                    <span>{i + 1}</span>
                    <img src={flagUrl(country.code)} alt="" loading="lazy" />
                    <b>
                      <Names country={country} quiz={quiz} lang={lang} />
                    </b>
                  </div>
                </th>
                {standings.map(({ id, results, points, tries, helped }) => (
                  <td key={id}>
                    <Mark t={t} correct={results[i]} tries={tries[i] ?? 0} helped={helped[i] ?? false} />
                    {points[i] !== undefined && <small>{formatNumber(points[i], lang)}</small>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

interface MarkProps {
  t: Strings
  correct: boolean | undefined
  tries: number
  helped: boolean
}

function Mark({ t, correct, tries, helped }: MarkProps) {
  const text = correct === undefined ? t.review.none : !correct ? t.review.miss : tries ? t.review.inTry(tries) : t.review.hit
  const label = helped ? `${text}, ${t.review.hint.toLowerCase()}` : text
  if (correct === undefined) {
    return (
      <span role="img" aria-label={label}>
        –
      </span>
    )
  }
  return (
    <span className={correct ? 'mark hit' : 'mark miss'} role="img" aria-label={label} title={label}>
      {!correct ? <X /> : tries || <Check />}
      {helped && <Lightbulb className="bulb" />}
    </span>
  )
}
