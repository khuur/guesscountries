import NumberFlow from '@number-flow/react'
import { Check, ChevronRight, Clock, Flame, SkipForward, X } from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { countryByCode, fullName, nameOf, type Lang } from '../data/countries'
import { flagUrl, similarTo } from '../data/flags'
import { describeNumber, formatNumber, type Strings } from '../i18n'
import { neighboursOf } from '../lib/deck'
import {
  capitalGivesItAway,
  choices,
  currentQuestion,
  hintKinds,
  HINT_COST,
  isLastQuestion,
  letterPattern,
  LIVES,
  multiplier,
  optionsLeft,
  questionLimit,
  speedBonus,
  toFind,
  triesFor,
  TRIES,
  worth,
  type Action,
  type Game,
  type HintKind,
} from '../lib/game'
import { numberOf } from '../lib/question'
import { limitsOf } from '../lib/setup'
import type { Standing } from '../lib/standings'
import { Bunting } from './Bunting'
import { FlagStage } from './FlagStage'
import { International } from './Names'
import { HINT_ICONS } from './Icon'
import type { Pin } from './PinMap'
import { StandingsLine } from './VersusScreens'

// The maps are bigger than the rest of the app, so they load only when they are needed.
const PinMap = lazy(() => import('./PinMap'))
const Outline = lazy(() => import('./Outline'))

interface Props {
  t: Strings
  lang: Lang
  game: Game
  dispatch: Dispatch<Action>
  onQuit: () => void
  /** Everybody in a game with friends. */
  standings?: Standing[]
  /** More buttons next to the one that ends the game. */
  children?: ReactNode
}

// Keeps the phone keyboard open when a button is tapped.
const keepFocus = (event: MouseEvent) => event.preventDefault()

export function Play({ t, lang, game, dispatch, onQuit, standings, children }: Props) {
  const [text, setText] = useState('')
  const [pin, setPin] = useState<Pin | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const { rules, regions } = game.setup
  const { deck, index } = game
  // Only a new question changes it. A learning round adds countries at the end.
  const question = useMemo(() => currentQuestion(game), [game.id, index])
  const { topic, answer, country, measure } = question
  const onMap = answer === 'pin'
  const picking = answer === 'pick'
  const typing = answer === 'type'
  const revealed = game.phase === 'revealed'
  const result = revealed ? game.results.at(-1) : undefined
  const upcoming = deck[index + 1]
  // The capital is the question here, and the flag would give the country away.
  const flagHidden = topic === 'capitals' && onMap && !revealed

  // Also when a mixed game comes back to a question with typing.
  useEffect(() => input.current?.focus({ preventScroll: true }), [index, typing])
  // Without an answer box there is nothing else for the Enter key.
  useEffect(() => {
    if (revealed && picking) nextButton.current?.focus({ preventScroll: true })
  }, [revealed, picking])

  useEffect(() => {
    if (upcoming) new Image().src = flagUrl(upcoming)
  }, [upcoming])

  // A typed answer or pin never carries over, also when the clock ended the question.
  useEffect(() => {
    setText('')
    setPin(null)
  }, [index, revealed])

  // With a clock the game moves on by itself, with longer to read an answer the player didn't know.
  const longRead = topic === 'bigger' || topic === 'neighbours'
  const autoNext = (rules === 'time' || rules === 'versus') && result ? (result.correct && !longRead ? 1100 : 2600) : null
  useEffect(() => {
    if (autoNext === null) return
    const id = setTimeout(() => dispatch({ type: 'next' }), autoNext)
    return () => clearTimeout(id)
  }, [autoNext, dispatch])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (revealed) {
      dispatch({ type: 'next' })
    } else if (picking) {
      return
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

  const askedForCapital = topic === 'capitals' && !onMap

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
      case 'letters': {
        const pattern = (name: string) => letterPattern(name).join('  ')
        if (topic === 'neighbours') return toFind(game, question).map((code) => pattern(nameOf(code, lang))).join('   ·   ')
        return pattern(askedForCapital ? country.capital[lang] : country.name[lang])
      }
      case 'options':
      case 'half':
      case 'one':
        // They can be seen where the answers are.
        return null
    }
  }

  /** Tapping one is quicker than typing it, above all on phones. */
  function optionButtons(): ReactNode {
    return choices(country, game.setup.quiz === 'lookalikes' ? similarTo(country.code) : undefined)
      .map((option) => (askedForCapital ? option.capital[lang] : option.name[lang]))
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
    if (topic === 'capitals') return t.wrongCapital(capital[lang], name[lang])
    if (topic === 'neighbours') return t.wrongNeighbour(name[lang])
    if (topic === 'shapes') return t.wrongShape(name[lang])
    return (
      <>
        {t.wrongFlag(name[lang])}
        <img src={flagUrl(code)} alt="" />
      </>
    )
  }

  const other: Lang = lang === 'en' ? 'sl' : 'en'
  const solution = topic === 'bigger' ? countryByCode(question.right).name : askedForCapital ? country.capital : country.name
  const solutionDetails =
    topic === 'neighbours' || topic === 'bigger'
      ? []
      : [
          solution[other] !== solution[lang] && solution[other],
          askedForCapital
            ? `${t.countryIs}: ${fullName(country.name, lang)}`
            : `${t.capitalIs}: ${fullName(country.capital, lang)}`,
        ].filter(Boolean)

  const factor = multiplier(game.streak)
  const seconds = Math.max(0, Math.ceil((rules === 'versus' ? questionLimit(game, question) - game.questionMs : game.timeLeft) / 1000))
  const shownHints = game.hints.filter((kind) => !['options', 'half', 'one'].includes(kind)).toReversed()
  const withOptions = game.hints.includes('options')
  const tries = triesFor(game, question)
  const triesLeft = tries === null ? null : result && !result.correct ? 0 : withOptions ? 1 : tries - game.wrongGuesses.length
  // Three circles as long as three tries are possible, so the row doesn't jump when the options open.
  const allTries = rules === 'versus' ? limitsOf(game.setup).tries : TRIES
  const kinds = hintKinds(question, game.setup)
  const missing = topic === 'neighbours' ? toFind(game, question).length : 0

  const named = topic === 'capitals' ? 'capitals' : 'flags'
  const gain = result && result.points > 0 && (
    <span className="gain" aria-hidden="true">
      {t.points(result.points)}
    </span>
  )

  /** Six flags, or two countries. */
  function pickButtons(): ReactNode {
    const left = optionsLeft(game, question)
    return (
      <div className={topic === 'bigger' ? 'picks two' : 'picks'} role="group" aria-label={topic === 'bigger' ? t.ask2.bigger[measure!] : t.ask2.pick}>
        {question.options.map((code, i) => {
          const state = !revealed ? '' : code === question.right ? 'is-right' : game.wrongGuesses.includes(code) ? 'is-wrong' : 'other'
          return (
            <button
              key={code}
              type="button"
              className={state}
              disabled={revealed || !left.includes(code)}
              onClick={() => dispatch({ type: 'pin', code })}
            >
              <img src={flagUrl(code)} alt={topic === 'pick' && !revealed ? t.pickFlag(i + 1) : ''} draggable={false} />
              {/* The space for the name is there from the start, so the flags don't move. */}
              <b>{topic === 'bigger' || revealed ? nameOf(code, lang) : '\u00a0'}</b>
              {topic === 'bigger' && (
                <span>{revealed ? describeNumber(t, lang, numberOf(code, measure!), measure!) : '\u00a0'}</span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className={['play', onMap && 'on-map', picking && 'picking', revealed && 'revealed'].filter(Boolean).join(' ')}>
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
          {triesLeft !== null && !(picking && rules === 'survival') && (
            <div>
              <dt>{t.tries}</dt>
              <dd aria-label={String(triesLeft)}>
                <Pips left={triesLeft} total={picking ? 1 : allTries} />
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
        <div className="hud-buttons">
          {children}
          <button type="button" className="ghost" onClick={onQuit}>
            <X />
            {standings ? t.versus.leave : game.daily ? t.daily.pause : t.quit}
          </button>
        </div>
      </div>

      <Bunting length={game.deck.length} results={game.results.map((r) => r.correct)} current />
      {standings && <StandingsLine t={t} lang={lang} standings={standings} length={game.deck.length} />}

      <div className="board">
        {picking ? null : topic === 'shapes' ? (
          <div className="stage">
            <Suspense fallback={null}>
              <Outline key={country.code} code={country.code} alt={revealed ? country.name[lang] : t.outlineAlt} />
            </Suspense>
            {gain}
          </div>
        ) : flagHidden ? (
          <div className="stage-text">
            <p>{t.ask.capitals.pin}</p>
            <h1>
              {country.capital[lang]} <International name={country.capital} lang={lang} />
            </h1>
          </div>
        ) : (
          <FlagStage
            code={country.code}
            alt={revealed || topic !== 'flags' ? country.name[lang] : t.flagAlt}
          >
            {gain}
          </FlagStage>
        )}

        <section className="panel">
          {topic === 'bigger' && (
            <div className="ask">
              <h1>{t.ask2.bigger[measure!]}</h1>
              {gain}
            </div>
          )}
          {(askedForCapital || topic === 'pick' || topic === 'neighbours') && (
            <div className="ask">
              <p>{topic === 'pick' ? t.ask2.pick : topic === 'neighbours' ? t.ask2.neighbours : t.ask.capitals.type}</p>
              <h1>
                {country.name[lang]} <International name={country.name} lang={lang} />
              </h1>
              {picking && gain}
            </div>
          )}
          {topic === 'neighbours' && !revealed && (
            <p className="found">
              <b>{t.foundNeighbours(game.found.length, game.found.length + missing)}</b>
              {game.found.map((code) => (
                <span key={code}>{nameOf(code, lang)}</span>
              ))}
            </p>
          )}
          {picking && pickButtons()}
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
            {picking ? null : onMap ? (
              <p className="pin-status" aria-live="polite">
                {revealed ? '' : pin ? t.pinPlaced : t.pinEmpty}
              </p>
            ) : (
              <input
                ref={input}
                type="text"
                value={text}
                onChange={(event) => !revealed && setText(event.target.value)}
                aria-label={
                  topic === 'neighbours' ? t.neighbourPlaceholder : topic === 'shapes' ? t.ask2.shapes : t.ask[named].type
                }
                placeholder={revealed ? '' : topic === 'neighbours' ? t.neighbourPlaceholder : t.placeholder[named]}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint={revealed ? 'next' : 'done'}
              />
            )}
            <button
              ref={nextButton}
              type="submit"
              className="primary"
              disabled={picking && !revealed}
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
              {!withOptions && kinds.map((kind) => {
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
                      {result.correct ? (result.exact ? t.correct : t.correctTypo) : topic === 'neighbours' ? t.missedNeighbours : t.missed}
                    </p>
                    <p className={topic === 'neighbours' ? 'answer-name long' : 'answer-name'}>
                      {topic === 'shapes' && <img src={flagUrl(country.code)} alt="" />}{' '}
                      {topic === 'neighbours'
                        ? neighboursOf(country)
                            .map((code) => nameOf(code, lang))
                            .join(', ')
                        : solution[lang]}
                    </p>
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
                {game.feedback?.kind === 'found' && (
                  <p className="found-one">
                    <Check /> {t.foundOne(game.feedback.country.name[lang], game.feedback.left)}
                  </p>
                )}
                {game.feedback?.kind === 'unknown' && <p>{t.unknown[named]}</p>}
              </div>
              {/* Outside the live region: with a clock it changes all the time. */}
              {!revealed && !game.feedback && (
                <p className="worth">
                  {tries === 1 && <b>{t.oneTry} </b>}
                  {t.worth(worth(game), factor > 1 ? formatNumber(factor, lang) : null, speedBonus(game, question))}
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
