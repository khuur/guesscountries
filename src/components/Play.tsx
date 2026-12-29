import { Check, ChevronRight, Clock, Flame, SkipForward, Tv, X } from 'lucide-react'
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
import { flagUrl } from '../data/flags'
import { similarTo } from '../data/similar'
import { describeNumber, formatNumber, type Strings } from '../i18n'
import { neighboursOf } from '../lib/deck'
import { bearing, kilometres } from '../lib/distance'
import {
  BET_MS,
  capitalGivesItAway,
  choices,
  currentQuestion,
  hintKinds,
  HINT_COST,
  isBetting,
  isLastQuestion,
  letterPattern,
  LIVES,
  multiplier,
  optionsLeft,
  piecesShown,
  placeOnWay,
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
import { inRightOrder, numberOf, type Topic } from '../lib/question'
import { wayBetween } from '../lib/route'
import { isTogether, limitsOf } from '../lib/setup'
import { feel, play } from '../lib/sound'
import type { Standing } from '../lib/standings'
import { PIECES } from '../lib/veil'
import { useShortView } from '../lib/viewport'
import { Bunting } from './Bunting'
import { Counter } from './Counter'
import { FlagStage } from './FlagStage'
import { International } from './Names'
import { HINT_ICONS } from './Icon'
import type { Pin } from './PinMap'
import { BetPanel, Guesses, OrderList, Way } from './PlayParts'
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
  /** Why the game waits now, instead of going on by itself. */
  hold?: string | null
  /** More buttons next to the one that ends the game. */
  children?: ReactNode
}

/** With one of these the question can only be on the big screen. The others need the phone as well. */
const ON_BIG_SCREEN: Topic[] = ['flags', 'capitals', 'pick', 'shapes', 'neighbours']

// Keeps the phone keyboard open when a button is tapped.
const keepFocus = (event: MouseEvent) => event.preventDefault()

export function Play({ t, lang, game, dispatch, onQuit, standings, hold = null, children }: Props) {
  const [text, setText] = useState('')
  /** For putting countries in order. */
  const [chosen, setChosen] = useState<string[]>([])
  const [pin, setPin] = useState<Pin | null>(null)
  const short = useShortView()
  const input = useRef<HTMLInputElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const { rules, regions } = game.setup
  const { deck, index } = game
  // Only a new question changes it. A learning round adds countries at the end.
  const question = useMemo(() => currentQuestion(game), [game.id, index])
  const { topic, answer, country, measure } = question
  const onMap = answer === 'pin'
  const ordering = answer === 'order'
  const picking = answer === 'pick' || ordering
  const typing = answer === 'type'
  const revealed = game.phase === 'revealed'
  const result = revealed ? game.results.at(-1) : undefined
  const upcoming = deck[index + 1]
  // The capital is the question here, and the flag would give the country away.
  const flagHidden = topic === 'capitals' && onMap && !revealed
  const betting = isBetting(game)
  const { screen } = limitsOf(game.setup)
  const lookUp = rules === 'versus' && screen && !revealed && ON_BIG_SCREEN.includes(topic)

  // Also when a mixed game comes back to a question with typing.
  useEffect(() => input.current?.focus({ preventScroll: true }), [index, typing, betting])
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
    setChosen([])
  }, [index, revealed])

  // With a clock the game moves on by itself, with longer to read an answer the player didn't know.
  const longRead = !['flags', 'capitals', 'shapes', 'pick'].includes(topic)
  const waits = hold !== null || isTogether(game.setup)
  const autoNext =
    (rules === 'time' || rules === 'versus') && result && !waits
      ? (result.correct ? 1100 : 2600) + (longRead ? 1500 : 0)
      : null
  useEffect(() => {
    if (autoNext === null) return
    const id = setTimeout(() => dispatch({ type: 'next' }), autoNext)
    return () => clearTimeout(id)
  }, [autoNext, dispatch])

  const heard = result && !result.beaten ? result.correct : null
  useEffect(() => {
    if (heard === null) return
    play(heard ? 'right' : 'wrong')
    feel(heard ? 'right' : 'wrong')
  }, [heard, index])
  const attempts = game.wrongGuesses.length
  useEffect(() => {
    // The last one is heard as a missed question.
    if (attempts && !revealed) feel('wrong')
  }, [attempts])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (revealed) {
      if (!waits) dispatch({ type: 'next' })
    } else if (ordering) {
      if (chosen.length === question.options.length) dispatch({ type: 'order', codes: chosen })
    } else if (picking) {
      return
    } else if (onMap) {
      if (!pin) return
      dispatch({ type: 'pin', code: pin.code })
      if (pin.code !== question.right) setPin(null)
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
  /** The country a trip has come to. */
  const place = placeOnWay(game, question)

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
        if (topic === 'route') return pattern(nameOf(wayBetween(place, question.target!)[0]!, lang))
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
    if (topic === 'route') return t.route.wrong(name[lang], nameOf(place, lang))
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
  const solution =
    topic === 'bigger'
      ? countryByCode(question.right).name
      : askedForCapital
        ? country.capital
        : country.name
  const solutionDetails =
    topic === 'neighbours' || topic === 'bigger' || ordering || topic === 'route'
      ? []
      : [
          solution[other] !== solution[lang] && solution[other],
          askedForCapital
            ? `${t.countryIs}: ${fullName(country.name, lang)}`
            : `${t.capitalIs}: ${fullName(country.capital, lang)}`,
        ].filter(Boolean)

  const factor = multiplier(game.streak)
  const left = betting ? BET_MS - game.betMs : rules === 'versus' ? questionLimit(game, question) - game.questionMs : game.timeLeft
  const seconds = Math.max(0, Math.ceil(left / 1000))
  const hurry = (rules === 'time' || rules === 'versus') && !revealed && !betting && seconds > 0 && seconds <= 5 ? seconds : null
  useEffect(() => {
    if (hurry) play('tick')
  }, [hurry])
  const shownHints = game.hints.filter((kind) => !['options', 'half', 'one'].includes(kind)).toReversed()
  const withOptions = game.hints.includes('options')
  const tries = triesFor(game, question)
  const triesLeft = tries === null ? null : result && !result.correct ? 0 : withOptions ? 1 : tries - game.wrongGuesses.length
  // Three circles as long as three tries are possible, so the row doesn't jump when the options open.
  const allTries = rules === 'versus' ? limitsOf(game.setup).tries : TRIES
  const kinds = hintKinds(question, game.setup)

  // Above the keyboard there is little room. The flag takes all of it, until there is a hint or an answer to read.
  // The player can change that, and it holds until there is something new to see.
  const something = revealed || game.feedback !== null || shownHints.length > 0
  const moment = [index, revealed, attempts, game.feedback?.kind, shownHints.length].join()
  const [zoom, setZoom] = useState({ at: '', on: false })
  const zoomed = zoom.at === moment ? zoom.on : typing && !something && short
  const missing = topic === 'neighbours' ? toFind(game, question).length : 0

  const named = topic === 'capitals' ? topic : 'flags'
  const inputLabel = {
    ...{ shapes: t.ask2.shapes, neighbours: t.neighbourPlaceholder },
    ...{ distance: t.ask2.distance, route: t.route.placeholder, capitals: t.ask.capitals.type },
  }[topic as string]
  const placeholder = {
    ...{ neighbours: t.neighbourPlaceholder, distance: t.distance.placeholder, route: t.route.placeholder },
    ...{ capitals: t.placeholder.capitals },
  }[topic as string]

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
              <b>
                {state === 'is-right' ? <Check /> : state === 'is-wrong' && <X />}
                {topic === 'bigger' || revealed ? nameOf(code, lang) : '\u00a0'}
              </b>
              {topic === 'bigger' && (
                <span>{revealed ? describeNumber(t, lang, numberOf(code, measure!), measure!) : '\u00a0'}</span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  /** What the question is about, above the answer or next to it. */
  function stage(): ReactNode {
    if (lookUp) {
      return picking ? null : (
        <div className="stage-text look-up">
          <Tv />
          <h1>{t.live.lookUp}</h1>
          <p>{t.live.lookUpText}</p>
        </div>
      )
    }
    if (picking) return null
    const parts = { t, lang, game, question }
    if (topic === 'distance') return <Guesses {...parts} />
    if (topic === 'route') return <Way {...parts} />
    if (topic === 'shapes') {
      return (
        <div className="stage">
          <Suspense fallback={null}>
            <Outline key={country.code} code={country.code} alt={revealed ? country.name[lang] : t.outlineAlt} />
          </Suspense>
        </div>
      )
    }
    if (flagHidden) {
      return (
        <div className="stage-text">
          <p>{t.ask.capitals.pin}</p>
          <h1>
            {country.capital[lang]} <International name={country.capital} lang={lang} />
          </h1>
        </div>
      )
    }
    return (
      <FlagStage
        code={country.code}
        alt={revealed || topic !== 'flags' ? country.name[lang] : t.flagAlt}
        pieces={question.veiled ? (revealed ? PIECES : piecesShown(game, question)) : undefined}
        revealed={revealed}
        zoom={{
          label: zoomed ? t.flagSmaller : t.flagBigger,
          on: zoomed,
          toggle: () => setZoom({ at: moment, on: !zoomed }),
        }}
      />
    )
  }

  function answerCard(): ReactNode {
    if (!result) return null
    const { correct } = result
    const names = (codes: string[]) => codes.map((code) => nameOf(code, lang))
    const right = inRightOrder(question)
    const title = correct
      ? topic === 'route'
        ? t.route.arrived
        : result.exact
          ? t.correct
          : t.correctTypo
      : topic === 'neighbours'
        ? t.missedNeighbours
        : topic === 'route'
          ? t.route.shortest
          : ordering
            ? t.order.right
            : t.missed
    const way = correct ? game.found : question.target ? wayBetween(country.code, question.target) : []
    const long =
      topic === 'neighbours'
        ? names(neighboursOf(country)).join(', ')
        : topic === 'route'
          ? names([country.code, ...way, question.target!]).join(' → ')
          : null
    return (
      <div className={correct ? 'answer-card hit' : 'answer-card miss'}>
        <p>
          {correct ? <Check /> : <X />}
          {title}
          {result.points !== 0 && (
            <span className={result.points > 0 ? 'gain' : 'gain loss'} aria-hidden="true">
              {t.points(result.points)}
            </span>
          )}
        </p>
        {ordering ? (
          game.found.length > 0 && (
            <p>{t.order.places(game.found.filter((code, i) => code === right[i]).length, right.length)}</p>
          )
        ) : (
          <p className={long ? 'answer-name long' : 'answer-name'}>
            {(topic === 'shapes' || topic === 'distance') && <img src={flagUrl(country.code)} alt="" />}{' '}
            {long ?? solution[lang]}
          </p>
        )}
        {solutionDetails.length > 0 && <p>{solutionDetails.join('. ')}</p>}
      </div>
    )
  }

  const layout = [
    'play',
    onMap && 'on-map',
    picking && 'picking',
    ordering && 'ordering',
    (topic === 'distance' || topic === 'route') && 'tracking',
    revealed && 'revealed',
    betting && 'betting',
    zoomed && 'zoomed',
  ]
  return (
    <div className={layout.filter(Boolean).join(' ')}>
      <div className="hud">
        <dl>
          <div>
            <dt>{t.score}</dt>
            <dd>
              <Counter value={game.score} lang={lang} />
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
                {topic === 'distance' ? triesLeft : <Pips left={triesLeft} total={picking ? 1 : allTries} />}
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

      {betting && (
        <BetPanel {...{ t, lang, game, question }} onBet={(bet) => dispatch({ type: 'bet', bet })} />
      )}
      <div className="board" hidden={betting}>
        {stage()}

        <section className="panel">
          {(topic === 'bigger' || ordering) && (
            <div className="ask">
              <h1>{ordering ? t.ask2.order[measure!] : t.ask2.bigger[measure!]}</h1>
              {ordering && !revealed && <p>{t.order.help}</p>}
            </div>
          )}
          {lookUp && picking && (
            <div className="ask">
              <h1>{t.live.lookUp}</h1>
            </div>
          )}
          {!lookUp && (askedForCapital || topic === 'pick' || topic === 'neighbours') && (
            <div className="ask">
              <p>{topic === 'pick' ? t.ask2.pick : topic === 'neighbours' ? t.ask2.neighbours : t.ask.capitals.type}</p>
              <h1>
                {country.name[lang]} <International name={country.name} lang={lang} />
              </h1>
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
          {ordering ? (
            <OrderList {...{ t, lang, game, question, chosen }} onChosen={setChosen} />
          ) : (
            picking && pickButtons()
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
                answer={revealed ? question.right : null}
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
                aria-label={inputLabel ?? t.ask.flags.type}
                placeholder={revealed ? '' : (placeholder ?? t.placeholder.flags)}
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
              disabled={picking && !ordering && !revealed}
              aria-disabled={
                (onMap && !revealed && !pin) || (ordering && !revealed && chosen.length < question.options.length)
              }
              onMouseDown={keepFocus}
            >
                {revealed ? (isLastQuestion(game) ? t.finish : t.next) : onMap ? t.go : t.check}
              {revealed ? <ChevronRight /> : <Check />}
            </button>
            {/* Over the answer box, which stays so that the keyboard does too. */}
            {revealed && hold !== null && (
              <p className="hold" role="status">
                {hold}
              </p>
            )}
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
                    <span>{kind === 'one' && topic === 'route' ? t.route.hint : t.hint[kind]}</span> <small>−{HINT_COST[kind]}</small>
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
                {answerCard()}
                {game.feedback?.kind === 'wrong' && topic === 'distance' && (
                  <p>
                    {t.distance.guess(
                      game.feedback.country.name[lang],
                      formatNumber(kilometres(game.feedback.country.code, country.code), lang),
                    )}{' '}
                    {t.distance.go(t.distance.direction(bearing(game.feedback.country.code, country.code)))}
                  </p>
                )}
                {game.feedback?.kind === 'wrong' && topic !== 'distance' && (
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
                {(game.feedback?.kind === 'step' || game.feedback?.kind === 'back') && (
                  <p className="found-one">
                    {game.feedback.kind === 'step' ? <Check /> : null}{' '}
                    {(game.feedback.kind === 'step' ? t.route.here : t.route.back)(game.feedback.country.name[lang])}
                  </p>
                )}
                {game.feedback?.kind === 'unknown' && <p>{t.unknown[named]}</p>}
              </div>
              {/* Outside the live region: with a clock it changes all the time. */}
              {!revealed && !game.feedback && (
                <p className="worth">
                  {tries === 1 && <b>{t.oneTry} </b>}
                  {game.bet ? <b>{t.bet.risk(game.bet)}. </b> : null}
                  {t.worth(worth(game, question), factor > 1 ? formatNumber(factor, lang) : null, speedBonus(game, question))}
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
