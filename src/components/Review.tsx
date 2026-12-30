import { Check, X } from 'lucide-react'
import { nameOf, type Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import type { HintKind } from '../lib/game'
import { questionOf } from '../lib/question'
import type { Setup } from '../lib/setup'
import type { Standing } from '../lib/standings'
import { Avatar } from './Avatar'
import { useCountryPage } from './CountryPage'
import { Flag } from './Flag'
import { HINT_ICONS } from './Icon'
import { Names } from './Names'

const KINDS = Object.keys(HINT_ICONS) as HintKind[]

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  /** The questions, in the order in which everybody got them. */
  deck: string[]
  standings: Standing[]
}

/** What the pennants stand for: each question, and who knew the answer. */
export function Review({ t, lang, setup, deck, standings }: Props) {
  const openCountry = useCountryPage()
  // A knockout can be over before all questions were asked.
  const asked = deck.slice(0, Math.max(...standings.map(({ results }) => results.length)))
  // The legend explains only the icons that are in the table.
  const used = KINDS.filter((kind) => standings.some(({ hints }) => hints.some((kinds) => kinds.includes(kind))))
  return (
    <div className="review">
      <h2>{t.review.title}</h2>
      <ul className="legend" aria-hidden="true">
        <li>
          <span className="mark hit">1</span> {t.review.tries}
        </li>
        {standings.length > 1 && (
          <li>
            <span className="best-swatch" /> {t.review.best}
          </li>
        )}
        {used.length > 0 && <li>{t.review.hints}</li>}
        {used.map((kind) => (
          <li key={kind}>
            <HintIcon kind={kind} /> {t.hint[kind]}
          </li>
        ))}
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
            {asked.map((_, i) => questionOf(setup, deck, i)).map((question, i) => {
              // The most points for this question, when somebody knew it.
              const top = Math.max(0, ...standings.map(({ results, points }) => (results[i] ? (points[i] ?? 0) : 0)))
              return (
              <tr key={question.country.code}>
                <th scope="row">
                  <div>
                    <span>{i + 1}</span>
                    <button
                      type="button"
                      className="plain"
                      aria-label={t.country.more(nameOf(question.right, lang))}
                      onClick={() => openCountry(question.right)}
                    >
                      <Flag code={question.right} lazy />
                    </button>
                    <b>
                      <Names question={question} lang={lang} />
                    </b>
                  </div>
                </th>
                {standings.map(({ id, results, points, tries, hints }) => (
                  <td key={id} className={standings.length > 1 && top > 0 && results[i] && points[i] === top ? 'best' : undefined}>
                    <Mark t={t} correct={results[i]} tries={tries[i] ?? 0} />
                    {points[i] !== undefined && <small>{formatNumber(points[i], lang)}</small>}
                    <Hints t={t} kinds={hints[i] ?? []} />
                  </td>
                ))}
              </tr>
              )
            })}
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
}

function Mark({ t, correct, tries }: MarkProps) {
  const label = correct === undefined ? t.review.none : !correct ? t.review.miss : tries ? t.review.inTry(tries) : t.review.hit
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
    </span>
  )
}

function HintIcon({ kind }: { kind: HintKind }) {
  const Icon = HINT_ICONS[kind]
  return <Icon className="used-hint" />
}

/** Which hints a player used for one question. */
function Hints({ t, kinds }: { t: Strings; kinds: HintKind[] }) {
  const known = KINDS.filter((kind) => kinds.includes(kind))
  if (!known.length) return null
  const label = `${t.review.hints} ${known.map((kind) => t.hint[kind]).join(', ')}`
  return (
    <span className="used-hints" role="img" aria-label={label} title={label}>
      {known.map((kind) => (
        <HintIcon key={kind} kind={kind} />
      ))}
    </span>
  )
}
