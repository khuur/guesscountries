import { countryByCode, nameOf, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { describeNumber, type Strings } from '../i18n'
import { numberOf, type Question } from '../lib/question'
import { useCountryPage } from './CountryPage'
import { Names } from './Names'

interface Props {
  t: Strings
  lang: Lang
  questions: Question[]
  /** Shown instead of the fact. */
  detail?: (question: Question) => string
}

export function factOf(t: Strings, lang: Lang, { topic, country, options, measure }: Question): string {
  if (topic === 'capitals') return country.capitalFact[lang]
  if (topic === 'neighbours') return country.neighbours.map((code) => nameOf(code, lang)).join(', ')
  if (topic === 'bigger') {
    return options
      .map((code) => `${countryByCode(code).name[lang]}: ${describeNumber(t, lang, numberOf(code, measure!), measure!)}`)
      .join(', ')
  }
  return country.fact[lang]
}

/** A country that was missed several times is listed once. */
export function MissedList({ t, lang, questions, detail }: Props) {
  const openCountry = useCountryPage()
  const list = [...new Map(questions.map((question) => [`${question.topic}:${question.country.code}`, question])).values()]
  return (
    <ul className="missed">
      {list.map((question) => {
        const { topic, right, country } = question
        return (
          <li key={`${topic}:${country.code}`}>
            <button
              type="button"
              className="plain"
              aria-label={t.country.more(countryByCode(right).name[lang])}
              onClick={() => openCountry(right)}
            >
              <img src={flagUrl(right)} alt="" loading="lazy" />
            </button>
            <div>
              <h3>
                <Names question={question} lang={lang} />
              </h3>
              <p>{(detail ?? ((q: Question) => factOf(t, lang, q)))(question)}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
