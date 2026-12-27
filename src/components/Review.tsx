import { Check, X } from 'lucide-react'
import { countryByCode, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import type { Strings } from '../i18n'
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
              {standings.map(({ id, results }) => {
                const correct = results[i]
                return (
                  <td key={id}>
                    {correct === undefined ? (
                      <span role="img" aria-label={t.review.none}>
                        –
                      </span>
                    ) : (
                      <span
                        className={correct ? 'mark hit' : 'mark miss'}
                        role="img"
                        aria-label={correct ? t.review.hit : t.review.miss}
                      >
                        {correct ? <Check /> : <X />}
                      </span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
