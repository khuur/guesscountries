import { lazy, Suspense, useEffect, useRef, useState, type Dispatch, type FormEvent, type MouseEvent } from 'react'
import { nameOf, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { formatNumber, type Strings } from '../i18n'
import {
  capitalGivesItAway,
  currentCountry,
  HINT_COST,
  hasRounds,
  hintKinds,
  isLastFlag,
  letterPattern,
  LIVES,
  multiplier,
  TRIES,
  worth,
  type Action,
  type Game,
  type HintKind,
} from '../lib/game'
import { FlagStage } from './FlagStage'
import type { Pin } from './PinMap'

// The map is about as big as the rest of the app, so it loads only when it is needed.
const PinMap = lazy(() => import('./PinMap'))

interface Props {
  t: Strings
  lang: Lang
  game: Game
  dispatch: Dispatch<Action>
}

// Keeps the phone keyboard open when a button is tapped.
const keepFocus = (event: MouseEvent) => event.preventDefault()

export function Play({ t, lang, game, dispatch }: Props) {
  const [text, setText] = useState('')
  const [pin, setPin] = useState<Pin | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const country = currentCountry(game)
  const onMap = game.mode === 'map'
  const revealed = game.phase === 'revealed'
  const result = revealed ? game.results.at(-1) : undefined
  const upcoming = game.deck[game.index + 1]

  useEffect(() => input.current?.focus(), [])

  useEffect(() => {
    if (upcoming) new Image().src = flagUrl(upcoming)
  }, [upcoming])

  // Time attack moves on by itself, with longer to read an answer the player didn't know.
  const autoNext = game.mode === 'time' && result ? (result.correct ? 1100 : 2600) : null
  useEffect(() => {
    if (autoNext === null) return
    const id = setTimeout(() => dispatch({ type: 'next' }), autoNext)
    return () => clearTimeout(id)
  }, [autoNext, dispatch])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (revealed) {
      dispatch({ type: 'next' })
      setPin(null)
    } else if (onMap) {
      if (!pin) return
      dispatch({ type: 'pin', code: pin.code })
      if (pin.code !== country.code) setPin(null)
    } else if (text.trim()) {
      dispatch({ type: 'guess', text })
      setText('')
    }
    input.current?.focus()
  }

  function skip() {
    setText('')
    setPin(null)
    dispatch({ type: 'skip' })
    input.current?.focus()
  }

  function hintText(kind: HintKind): string {
    switch (kind) {
      case 'fact':
        return country.fact[lang]
      case 'neighbours':
        return country.neighbours.length
          ? country.neighbours.map((code) => nameOf(code, lang)).join(', ')
          : t.noNeighbours
      case 'capital':
        return country.capital[lang]
      case 'letters':
        return letterPattern(country.name[lang]).join('  ')
      case 'name':
        return country.name[lang]
    }
  }

  const seconds = Math.ceil(game.timeLeft / 1000)
  const factor = formatNumber(multiplier(game.streak), lang)

  return (
    <>
      <div className="hud">
        <dl>
          <div>
            <dt>{t.score}</dt>
            <dd>{formatNumber(game.score, lang)}</dd>
          </div>
          <div>
            <dt>{t.streak}</dt>
            <dd>{game.streak}</dd>
          </div>
          {game.mode === 'time' && (
            <div className={seconds <= 10 ? 'urgent' : undefined}>
              <dt>{t.time}</dt>
              <dd>{seconds}</dd>
            </div>
          )}
          {game.mode === 'survival' && (
            <div>
              <dt>{t.lives}</dt>
              <dd aria-label={String(game.lives)}>
                <Pips left={game.lives} total={LIVES} />
              </dd>
            </div>
          )}
          {hasRounds(game.mode) && (
            <div>
              <dt>{t.tries}</dt>
              <dd aria-label={String(TRIES - game.wrongGuesses.length)}>
                <Pips left={TRIES - game.wrongGuesses.length} total={TRIES} />
              </dd>
            </div>
          )}
          <div>
            <dt>{t.flag}</dt>
            <dd>
              {game.index + 1}
              <small>/{game.deck.length}</small>
            </dd>
          </div>
        </dl>
        <button type="button" className="quiet" onClick={() => dispatch({ type: 'quit' })}>
          {t.quit}
        </button>
      </div>

      <div className="bunting" aria-hidden="true">
        {game.deck.map((code, i) => {
          const done = game.results[i]
          const state = done ? (done.correct ? 'hit' : 'miss') : i === game.index ? 'now' : ''
          return <i key={code} className={state} />
        })}
      </div>

      <FlagStage small={onMap} code={country.code} alt={revealed ? country.name[lang] : t.flagAlt}>
        {result?.correct && (
          <span className="gain" aria-hidden="true">
            {t.points(result.points)}
          </span>
        )}
      </FlagStage>

      <section className="panel">
        {onMap && (
          <Suspense fallback={<p className="map-loading">{t.mapLoading}</p>}>
            <PinMap
              t={t}
              lang={lang}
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
              aria-label={t.answerLabel}
              placeholder={revealed ? '' : t.placeholder}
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
            {revealed ? (isLastFlag(game) ? t.finish : t.next) : onMap ? t.go : t.check}
          </button>
        </form>

        <div className="feedback" aria-live="polite">
          {result && (
            <div className={result.correct ? 'answer-card hit' : 'answer-card miss'}>
              <p>{result.correct ? (result.exact ? t.correct : t.correctTypo) : t.missed}</p>
              <p className="answer-name">{country.name[lang]}</p>
              <p>
                {country.name[lang === 'en' ? 'sl' : 'en']}. {t.capitalIs}: {country.capital[lang]}.
              </p>
            </div>
          )}
          {game.feedback?.kind === 'wrong' && (
            <p className="wrong" key={game.wrongGuesses.length}>
              {t.wrong(game.feedback.country.name[lang])}
              <img src={flagUrl(game.feedback.country.code)} alt="" />
            </p>
          )}
          {game.feedback?.kind === 'repeat' && <p>{t.repeat(game.feedback.country.name[lang])}</p>}
          {game.feedback?.kind === 'unknown' && <p>{t.unknown}</p>}
          {!result && !game.feedback && <p className="worth">{t.worth(worth(game), factor)}</p>}
        </div>

        {!revealed && (
          <>
            <div className="hints" role="group" aria-label={t.hints}>
              <span className="hints-title">{t.hints}</span>
              {hintKinds(game.mode).map((kind) => {
                const blocked = kind === 'capital' && capitalGivesItAway(country)
                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={blocked || game.hints.includes(kind)}
                    title={blocked ? t.capitalBlocked : undefined}
                    onMouseDown={keepFocus}
                    onClick={() => dispatch({ type: 'hint', kind })}
                  >
                    {t.hint[kind]} <small>−{HINT_COST[kind]}</small>
                  </button>
                )
              })}
              <button type="button" className="quiet skip" onMouseDown={keepFocus} onClick={skip}>
                {t.skip[game.mode]}
              </button>
            </div>
            {game.hints.length > 0 && (
              <dl className="hint-list" aria-live="polite">
                {game.hints.map((kind) => (
                  <div key={kind}>
                    <dt>{t.hint[kind]}</dt>
                    <dd className={kind === 'letters' ? 'letters' : undefined}>{hintText(kind)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </section>
    </>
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
