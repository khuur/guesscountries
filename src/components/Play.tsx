import NumberFlow from '@number-flow/react'
import { Check, ChevronRight, Clock, Flame, SkipForward, X } from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { fullName, nameOf, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { formatNumber, type Strings } from '../i18n'
import {
  capitalGivesItAway,
  choices,
  currentCountry,
  hintKinds,
  HINT_COST,
  isLastQuestion,
  letterPattern,
  LIVES,
  multiplier,
  QUESTION_MS,
  speedBonus,
  TRIES,
  worth,
  type Action,
  type Game,
  type HintKind,
} from '../lib/game'
import { hasRounds } from '../lib/setup'
import type { Standing } from '../lib/standings'
import { Bunting } from './Bunting'
import { FlagStage } from './FlagStage'
import { International } from './Names'
import { HINT_ICONS } from './Icon'
import type { Pin } from './PinMap'
import { StandingsLine } from './VersusScreens'

// The maps are bigger than the rest of the app, so they load only when they are needed.
const PinMap = lazy(() => import('./PinMap'))

interface Props {
  t: Strings
  lang: Lang
  game: Game
  dispatch: Dispatch<Action>
  onQuit: () => void
  /** Everybody in a game with friends. */
  standings?: Standing[]
}

// Keeps the phone keyboard open when a button is tapped.
const keepFocus = (event: MouseEvent) => event.preventDefault()

export function Play({ t, lang, game, dispatch, onQuit, standings }: Props) {
  const [text, setText] = useState('')
  const [pin, setPin] = useState<Pin | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const { quiz, answer, rules, regions } = game.setup
  const country = currentCountry(game)
  const onMap = answer === 'pin'
  const revealed = game.phase === 'revealed'
  const result = revealed ? game.results.at(-1) : undefined
  const upcoming = game.deck[game.index + 1]
  // The capital is the question here, and the flag would give the country away.
  const flagHidden = quiz === 'capitals' && onMap && !revealed

  useEffect(() => input.current?.focus({ preventScroll: true }), [])

  useEffect(() => {
    if (upcoming) new Image().src = flagUrl(upcoming)
  }, [upcoming])

  // A typed answer or pin never carries over, also when the clock ended the question.
  useEffect(() => {
    setText('')
    setPin(null)
  }, [game.index, revealed])

  // With a clock the game moves on by itself, with longer to read an answer the player didn't know.
  const autoNext = (rules === 'time' || rules === 'versus') && result ? (result.correct ? 1100 : 2600) : null
  useEffect(() => {
    if (autoNext === null) return
    const id = setTimeout(() => dispatch({ type: 'next' }), autoNext)
    return () => clearTimeout(id)
  }, [autoNext, dispatch])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (revealed) {
      dispatch({ type: 'next' })
    } else if (onMap) {
      if (!pin) return
      dispatch({ type: 'pin', code: pin.code })
      if (pin.code !== country.code) setPin(null)
    } else if (text.trim()) {
      dispatch({ type: 'guess', text })
      setText('')
    }
    input.current?.focus({ preventScroll: true })
  }

  function skip() {
    dispatch({ type: 'skip' })
    input.current?.focus({ preventScroll: true })
  }

  function hintContent(kind: HintKind): ReactNode {
    switch (kind) {
      case 'fact':
        return country.fact[lang]
      case 'city':
        return country.capitalFact[lang]
      case 'neighbours':
        return country.neighbours.length
          ? country.neighbours.map((code) => nameOf(code, lang)).join(', ')
          : t.noNeighbours
      case 'capital':
        return fullName(country.capital, lang)
      case 'name':
        return fullName(country.name, lang)
      case 'flag':
        return <img className="hint-flag" src={flagUrl(country.code)} alt={t.hint.flag} />
      case 'letters':
        return letterPattern(quiz === 'flags' ? country.name[lang] : country.capital[lang]).join('  ')
      case 'options':
        // They take the place of the hint buttons.
        return null
    }
  }

  /** Tapping one is quicker than typing it, above all on phones. */
  function optionButtons(): ReactNode {
    return choices(country)
      .map((option) => (quiz === 'flags' ? option.name[lang] : option.capital[lang]))
      .sort((a, b) => a.localeCompare(b, lang))
      .map((name) => (
        <button
          key={name}
          type="button"
          className="option"
          disabled={revealed}
          onMouseDown={keepFocus}
          onClick={() => dispatch({ type: 'guess', text: name })}
        >
          {name}
        </button>
      ))
  }

  function wrongText(): ReactNode {
    if (game.feedback?.kind !== 'wrong') return null
    const { name, capital, code } = game.feedback.country
    if (quiz === 'capitals') return t.wrongCapital(capital[lang], name[lang])
    return (
      <>
        {t.wrongFlag(name[lang])}
        <img src={flagUrl(code)} alt="" />
      </>
    )
  }

  const other: Lang = lang === 'en' ? 'sl' : 'en'
  const askedForCapital = quiz === 'capitals' && !onMap
  const solution = askedForCapital ? country.capital : country.name
  const solutionDetails = [
    solution[other] !== solution[lang] && solution[other],
    askedForCapital ? `${t.countryIs}: ${fullName(country.name, lang)}` : `${t.capitalIs}: ${fullName(country.capital, lang)}`,
  ].filter(Boolean)

  const factor = multiplier(game.streak)
  const seconds = Math.max(0, Math.ceil((rules === 'versus' ? QUESTION_MS - game.questionMs : game.timeLeft) / 1000))
  const shownHints = game.hints.filter((kind) => kind !== 'options').toReversed()
  const withOptions = game.hints.includes('options')
  const triesLeft = withOptions ? (result && !result.correct ? 0 : 1) : TRIES - game.wrongGuesses.length

  return (
    <div className={['play', onMap && 'on-map', revealed && 'revealed'].filter(Boolean).join(' ')}>
      <div className="hud">
        <dl>
          <div>
            <dt>{t.score}</dt>
            <dd>
              <NumberFlow value={game.score} locales={lang} />
            </dd>
          </div>
          {rules !== 'versus' && (
            <div>
              <dt>{t.streak}</dt>
              <dd>
                <Flame className={game.streak >= 3 ? 'hot' : undefined} />
                {game.streak}
              </dd>
            </div>
          )}
          {(rules === 'time' || rules === 'versus') && (
            <div className={seconds <= 10 ? 'clock urgent' : 'clock'}>
              <dt>{t.time}</dt>
              <dd>
                <Clock />
                {seconds}
              </dd>
            </div>
          )}
          {rules === 'survival' && (
            <div>
              <dt>{t.lives}</dt>
              <dd aria-label={String(game.lives)}>
                <Pips left={game.lives} total={LIVES} />
              </dd>
            </div>
          )}
          {hasRounds(rules) && (
            <div>
              <dt>{t.tries}</dt>
              <dd aria-label={String(triesLeft)}>
                <Pips left={triesLeft} total={TRIES} />
              </dd>
            </div>
          )}
          <div>
            <dt>{t.question}</dt>
            <dd>
              {game.index + 1}
              <small>/{game.deck.length}</small>
            </dd>
          </div>
        </dl>
        <button type="button" className="ghost" onClick={onQuit}>
          <X />
          {standings ? t.versus.leave : t.quit}
        </button>
      </div>

      <Bunting length={game.deck.length} results={game.results.map((r) => r.correct)} current />
      {standings && <StandingsLine t={t} lang={lang} standings={standings} length={game.deck.length} />}

      <div className="board">
        {flagHidden ? (
          <div className="stage-text">
            <p>{t.ask.capitals.pin}</p>
            <h1>
              {country.capital[lang]} <International name={country.capital} lang={lang} />
            </h1>
          </div>
        ) : (
          <FlagStage
            code={country.code}
            alt={revealed || quiz === 'capitals' ? country.name[lang] : t.flagAlt}
          >
            {result?.correct && (
              <span className="gain" aria-hidden="true">
                {t.points(result.points)}
              </span>
            )}
          </FlagStage>
        )}

        <section className="panel">
          {askedForCapital && (
            <div className="ask">
              <p>{t.ask.capitals.type}</p>
              <h1>
                {country.name[lang]} <International name={country.name} lang={lang} />
              </h1>
            </div>
          )}
          {onMap && (
            <Suspense fallback={<p className="map-loading">{t.mapLoading}</p>}>
              <PinMap
                t={t}
                lang={lang}
                regions={regions}
                pin={pin}
                onPin={setPin}
                wrong={game.wrongGuesses}
                answer={revealed ? country.code : null}
                missed={result ? !result.correct : false}
              />
            </Suspense>
          )}
          <form className="answer" onSubmit={submit}>
            {onMap ? (
              <p className="pin-status" aria-live="polite">
                {revealed ? '' : pin ? t.pinPlaced : t.pinEmpty}
              </p>
            ) : (
              <input
                ref={input}
                type="text"
                value={text}
                onChange={(event) => !revealed && setText(event.target.value)}
                aria-label={t.ask[quiz].type}
                placeholder={revealed ? '' : t.placeholder[quiz]}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint={revealed ? 'next' : 'done'}
              />
            )}
            <button
              type="submit"
              className="primary"
              aria-disabled={onMap && !revealed && !pin}
              onMouseDown={keepFocus}
            >
                {revealed ? (isLastQuestion(game) ? t.finish : t.next) : onMap ? t.go : t.check}
              {revealed ? <ChevronRight /> : <Check />}
            </button>
          </form>

          <div className="below">
            {/* Hidden, not removed, so the flag keeps its size on phones when the answer appears. */}
            <div
              // A new element for the options, so the row on phones starts at the first one.
              key={withOptions ? 'options' : 'hints'}
              className="hints"
              role="group"
              aria-label={withOptions ? t.hint.options : t.hints}
            >
              {withOptions && optionButtons()}
              {!withOptions && hintKinds(game.setup).map((kind) => {
                const blocked = kind === 'capital' && capitalGivesItAway(country)
                const Icon = HINT_ICONS[kind]
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={revealed || blocked || game.hints.includes(kind)}
                    title={blocked ? t.capitalBlocked : undefined}
                    onMouseDown={keepFocus}
                    onClick={() => dispatch({ type: 'hint', kind })}
                  >
                    <Icon />
                    <span>{t.hint[kind]}</span> <small>−{HINT_COST[kind]}</small>
                  </button>
                )
              })}
              <button type="button" className="skip" disabled={revealed} onMouseDown={keepFocus} onClick={skip}>
                <SkipForward />
                <span>{t.skip[rules]}</span>
              </button>
            </div>
            <div className="info">
              <div className="feedback" aria-live="polite">
                {result && (
                  <div className={result.correct ? 'answer-card hit' : 'answer-card miss'}>
                    <p>
                      {result.correct ? <Check /> : <X />}
                      {result.correct ? (result.exact ? t.correct : t.correctTypo) : t.missed}
                    </p>
                    <p className="answer-name">{solution[lang]}</p>
                    <p>{solutionDetails.join('. ')}</p>
                  </div>
                )}
                {game.feedback?.kind === 'wrong' && (
                  <p className="wrong" key={game.wrongGuesses.length}>
                    {wrongText()}
                  </p>
                )}
                {game.feedback?.kind === 'repeat' && (
                  <p>{t.repeat((askedForCapital ? game.feedback.country.capital : game.feedback.country.name)[lang])}</p>
                )}
                {game.feedback?.kind === 'twin' && <p>{t.twin(game.feedback.country.name[lang])}</p>}
                {game.feedback?.kind === 'unknown' && <p>{t.unknown[quiz]}</p>}
              </div>
              {/* Outside the live region: with a clock it changes all the time. */}
              {!revealed && !game.feedback && (
                <p className="worth">
                  {withOptions && <b>{t.oneTry} </b>}
                  {t.worth(worth(game), factor > 1 ? formatNumber(factor, lang) : null, speedBonus(game))}
                </p>
              )}
              {!revealed && shownHints.length > 0 && (
                <dl className="hint-list" aria-live="polite">
                  {/* The newest first, where there is room for only one. */}
                  {shownHints.map((kind) => (
                    <div key={kind}>
                      <dt>{t.hint[kind]}</dt>
                      <dd className={kind === 'letters' ? 'letters' : undefined}>{hintContent(kind)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function Pips({ left, total }: { left: number; total: number }) {
  return (
    <span className="pips" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < left ? 'on' : undefined} />
      ))}
    </span>
  )
}
