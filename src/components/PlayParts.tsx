import { ArrowUp, Check, Clock, Flag as Goal, X } from 'lucide-react'
import { countryByCode, nameOf, type Lang } from '../data/countries'
import { describeNumber, formatNumber, type Strings } from '../i18n'
import { bearing, kilometres, warmth } from '../lib/distance'
import { BET_MS, BETS, type Bet, type Game } from '../lib/game'
import { inRightOrder, numberOf, type Question } from '../lib/question'
import { wayBetween } from '../lib/route'
import { Flag } from './Flag'

interface Props {
  t: Strings
  lang: Lang
  game: Game
  question: Question
}

/** Before a question: only its continent, and what the player risks. */
export function BetPanel({ t, lang, game, question, onBet }: Props & { onBet: (bet: Bet) => void }) {
  return (
    <section className="panel bet">
      <p>{t.bet.next}</p>
      <h1>{t.region[question.country.continent]}</h1>
      <h2>{t.bet.title}</h2>
      <div className="bets" role="group" aria-label={t.bet.title}>
        {BETS.map((bet) => (
          <button
            key={bet}
            type="button"
            aria-label={t.bet.amount(bet)}
            aria-pressed={game.bet === bet}
            onClick={() => onBet(bet)}
          >
            {bet}
          </button>
        ))}
      </div>
      <p className="status">
        <Clock /> {Math.max(0, Math.ceil((BET_MS - game.betMs) / 1000))} s
      </p>
      <p>{game.bet !== null ? t.bet.placed : t.bet.text}</p>
      <p>{t.bet.have(formatNumber(game.score, lang))}</p>
    </section>
  )
}

interface OrderProps extends Props {
  chosen: string[]
  onChosen: (codes: string[]) => void
}

/** Five countries to tap from the biggest to the smallest. Afterwards they are in the right order. */
export function OrderList({ t, lang, game, question, chosen, onChosen }: OrderProps) {
  const { options, measure } = question
  const revealed = game.phase !== 'asking'

  function tap(code: string) {
    if (chosen.includes(code)) return onChosen(chosen.filter((other) => other !== code))
    const next = [...chosen, code]
    // Only one place is left for the last one.
    onChosen(next.length === options.length - 1 ? [...next, ...options.filter((other) => !next.includes(other))] : next)
  }

  return (
    <ol className="order">
      {(revealed ? inRightOrder(question) : options).map((code, i) => {
        const place = revealed ? i + 1 : chosen.indexOf(code) + 1
        const state = !revealed || !game.found.length ? '' : game.found[i] === code ? 'is-right' : 'is-wrong'
        return (
          <li key={code}>
            <button type="button" className={state} disabled={revealed} aria-pressed={place > 0} onClick={() => tap(code)}>
              <i>{place || ''}</i>
              <Flag code={code} />
              <b>{nameOf(code, lang)}</b>
              {state === 'is-right' ? <Check /> : state === 'is-wrong' && <X />}
              {revealed && <span>{describeNumber(t, lang, numberOf(code, measure!), measure!)}</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** All guesses at a hidden country, the nearest first, each with the way from there. */
export function Guesses({ t, lang, game, question }: Props) {
  const newest = game.wrongGuesses.at(-1)
  const guesses = game.wrongGuesses
    .map((code) => ({
      code,
      km: kilometres(code, question.right),
      degrees: bearing(code, question.right),
      // Close by is not always next door: the border says more.
      borders: countryByCode(code).neighbours.includes(question.right),
    }))
    .sort((a, b) => a.km - b.km)
  return (
    <div className="track">
      <h1>{t.ask2.distance}</h1>
      {!guesses.length && <p>{t.distance.start}</p>}
      <ol className="guesses">
        {guesses.map(({ code, km, degrees, borders }) => (
          <li key={code} className={[code === newest && 'newest', borders && 'borders'].filter(Boolean).join(' ') || undefined}>
            <Flag code={code} />
            <b>{nameOf(code, lang)}</b>
            {borders && <em>{t.distance.borders}</em>}
            <span>{t.distance.away(formatNumber(km, lang))}</span>
            <ArrowUp
              style={{ rotate: `${degrees}deg` }}
              role="img"
              aria-hidden={false}
              aria-label={t.distance.direction(degrees)}
            />
            <i style={{ width: `${Math.round(warmth(km) * 100)}%` }} />
          </li>
        ))}
      </ol>
    </div>
  )
}

/** The trip so far, from the start to the destination. */
export function Way({ t, lang, game, question }: Props) {
  const { country, target } = question
  const arrived = game.phase !== 'asking' && game.results.at(-1)!.correct
  const stop = (code: string, state?: string) => (
    <li key={code} className={state}>
      <Flag code={code} />
      <b>{nameOf(code, lang)}</b>
    </li>
  )
  return (
    <div className="track">
      <h1>{t.ask2.route}</h1>
      <p>{t.route.least(wayBetween(country.code, target!).length)}</p>
      <ol className="way">
        {stop(country.code, game.found.length ? undefined : 'here')}
        {game.found.map((code, i) => stop(code, i === game.found.length - 1 ? 'here' : undefined))}
        {!arrived && <li className="gap">…</li>}
        <li className="goal">
          <Goal />
          <Flag code={target!} />
          <b>{nameOf(target!, lang)}</b>
        </li>
      </ol>
    </div>
  )
}
