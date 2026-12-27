import { Check, Link, LogOut, Play, RotateCcw, Settings2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Lang } from '../data/countries'
import { describeSetup, formatNumber, type Strings } from '../i18n'
import { celebrate } from '../lib/celebrate'
import type { Game } from '../lib/game'
import type { Room } from '../lib/lobby'
import { isDecided, outcomeOf, type Standing } from '../lib/standings'
import type { Outcome } from '../lib/stats'
import type { Versus } from '../lib/useVersus'
import { Avatar } from './Avatar'
import { Bunting } from './Bunting'
import { useAsk } from './Dialogs'
import { HowTo } from './HowTo'
import { MissedList } from './MissedList'
import { SetupFields } from './SetupFields'

interface Props {
  t: Strings
  lang: Lang
  versus: Versus
  room: Room
  onLeave: () => void
}

const nameIn = (room: Room, id: string) => room.players.find((player) => player.id === id)?.name ?? ''

export function WaitingRoom({ t, lang, versus, room, onLeave }: Props) {
  const { leading, standings } = versus
  // Somebody who came in during a game, or reloaded the page and lost it, waits for the next one.
  const gameOn = room.round > 0 && !isDecided(standings)
  return (
    <section className="panel lobby">
      <div className="columns">
        <div className="stack">
          <Invite t={t} code={room.code} large />
          <div>
            <h2>{t.versus.players(room.players.length)}</h2>
            <ul className="players">
              {room.players.map(({ id, name, away }) => (
                <li key={id} className={away ? 'away' : undefined}>
                  <Avatar id={id} name={name} />
                  <b>{name}</b>
                  {id === room.you && <span> {t.versus.you}</span>}
                  {id === room.leader && <span> {t.versus.chooses}</span>}
                  {away && <span> {t.versus.awayMark}</span>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>{t.howTo.title}</h2>
            <HowTo t={t} setup={room.next} />
          </div>
        </div>
        <div className="stack">
          {gameOn && (
            <div>
              <p className="notice" role="status">
                {t.versus.gameOn}
              </p>
              <Ranking t={t} lang={lang} standings={standings} length={room.deck.length} />
            </div>
          )}
          <NextGame t={t} versus={versus} room={room} open />
        </div>
      </div>
      <div className={leading ? 'go' : 'actions'}>
        {leading && <StartButton t={t} versus={versus} room={room} label={t.versus.start} />}
        <LeaveButton t={t} onLeave={onLeave} />
      </div>
    </section>
  )
}

function LeaveButton({ t, onLeave }: { t: Strings; onLeave: () => void }) {
  return (
    <button type="button" className="secondary large" onClick={onLeave}>
      <LogOut />
      {t.versus.leave}
    </button>
  )
}

/** The code and the link, to let more friends in at any time. */
function Invite({ t, code, large = false }: { t: Strings; code: string; large?: boolean }) {
  const [copied, setCopied] = useState(false)
  const link = `${location.origin}/?join=${code}`

  async function share() {
    try {
      // On phones this opens the usual list of chat apps.
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: t.title, url: link })
        return
      }
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // Cancelled or not allowed. The link is on the screen as well.
    }
  }

  const button = (
    <button type="button" className="secondary" onClick={share}>
      {copied ? <Check /> : <Link />}
      {copied ? t.versus.copied : t.versus.copy}
    </button>
  )
  if (!large) {
    return (
      <p className="invite">
        <span>
          {t.versus.inviteMore}: <b>{code}</b>
        </span>
        {button}
      </p>
    )
  }
  return (
    <div className="ticket">
      <h1>{t.versus.inviteMore}</h1>
      <p className="big-code">{code}</p>
      <p>{t.versus.share}</p>
      <p className="link">{link}</p>
      {button}
    </div>
  )
}

interface NextGameProps {
  t: Strings
  versus: Versus
  room: Room
  /** Shows the choices at once, not only after a button. */
  open?: boolean
}

/** The leader chooses what comes next, the others see it. */
function NextGame({ t, versus, room, open = false }: NextGameProps) {
  const [changing, setChanging] = useState(open)
  const alone = room.players.length < 2
  return (
    <div className="next-game">
      <h2>{t.versus.nextGame}</h2>
      {versus.leading && changing ? (
        <div className="fields">
          <SetupFields t={t} setup={room.next} withQuiz onSetup={versus.choose} />
        </div>
      ) : (
        <p className="setup-line">{describeSetup(t, room.next)}</p>
      )}
      {versus.leading && !changing && (
        <button type="button" className="secondary" onClick={() => setChanging(true)}>
          <Settings2 />
          {t.versus.change}
        </button>
      )}
      {(alone || !versus.leading) && (
        <p className="status" role="status">
          {alone ? t.versus.waiting : t.versus.waitingHost(nameIn(room, room.leader))}
        </p>
      )}
    </div>
  )
}

function StartButton({ t, versus, room, label }: { t: Strings; versus: Versus; room: Room; label: string }) {
  const ask = useAsk()
  async function start() {
    const waiting = versus.standings.some(({ finished, left, away }) => !finished && !left && !away)
    if (waiting && !(await ask(t.versus.startNow, t.versus.start))) return
    versus.start()
  }
  return (
    <button type="button" className="primary large" disabled={room.players.length < 2 || versus.busy} onClick={start}>
      {room.round ? <RotateCcw /> : <Play />}
      {label}
    </button>
  )
}

interface CountdownProps {
  t: Strings
  at: number
  room: Room
  onDone: () => void
}

export function Countdown({ t, at, room, onDone }: CountdownProps) {
  const [left, setLeft] = useState(() => at - performance.now())
  useEffect(() => {
    const id = setInterval(() => setLeft(at - performance.now()), 100)
    return () => clearInterval(id)
  }, [at])

  const done = left <= 0
  useEffect(() => {
    if (done) onDone()
    // Runs once when the time is up, whatever happens to the callback.
  }, [done])

  const seconds = Math.max(1, Math.ceil(left / 1000))
  return (
    <div className="countdown">
      <p>{t.versus.ready}</p>
      <b key={seconds}>{seconds}</b>
      <p>{describeSetup(t, room.setup)}</p>
      <section className="panel narrow">
        <h2>{t.howTo.title}</h2>
        <HowTo t={t} setup={room.setup} />
      </section>
    </div>
  )
}

interface RankingProps {
  t: Strings
  lang: Lang
  standings: Standing[]
  length: number
}

function Ranking({ t, lang, standings, length }: RankingProps) {
  return (
    <ol className="ranking">
      {standings.map(({ id, me, name, place, score, results, left, away, finished }) => (
        <li key={id} className={me ? 'me' : undefined}>
          <span className="place">{place}</span>
          <Avatar id={id} name={name} />
          <div>
            <p>
              <b>{me ? `${name} (${t.versus.you.toLowerCase()})` : name}</b>
              {left ? <small>{t.versus.leftMark}</small> : away && !finished && <small>{t.versus.awayMark}</small>}
            </p>
            <Bunting length={length} results={results} current={!left} />
          </div>
          <div className="points">
            <b>{formatNumber(score, lang)}</b>
            <small>
              {results.filter(Boolean).length}/{length}
            </small>
          </div>
        </li>
      ))}
    </ol>
  )
}

interface ResultsProps extends Props {
  game: Game
  onOutcome: (outcome: Outcome) => void
}

export function VersusResults({ t, lang, game, versus, room, onOutcome, onLeave }: ResultsProps) {
  const { standings, leading } = versus
  const decided = isDecided(standings)
  const outcome = outcomeOf(standings)

  useEffect(() => {
    if (outcome) onOutcome(outcome)
    if (outcome === 'win') void celebrate()
    // Counted once per game by its id, so the callback doesn't matter.
  }, [outcome])

  const best = Math.max(...standings.filter(({ finished }) => finished).map(({ score }) => score))
  const names = (players: Standing[]) => players.map(({ name }) => name).join(', ')
  const missed = game.results.filter((r) => !r.correct).map((r) => r.code)
  const title = !decided
    ? t.versus.stillPlaying(names(standings.filter(({ finished, left }) => !finished && !left)))
    : outcome === 'win'
      ? t.versus.win
      : outcome === 'loss'
        ? t.versus.loss(names(standings.filter(({ score, finished }) => finished && score === best)))
        : outcome === 'draw'
          ? t.versus.draw
          : t.versus.alone

  return (
    <section className="panel narrow results lobby">
      <h1 role="status">{title}</h1>
      <Ranking t={t} lang={lang} standings={standings} length={game.deck.length} />
      <NextGame t={t} versus={versus} room={room} />
      <div className="actions">
        {leading && <StartButton t={t} versus={versus} room={room} label={t.versus.rematch} />}
        <LeaveButton t={t} onLeave={onLeave} />
      </div>
      <Invite t={t} code={room.code} />
      {missed.length > 0 && (
        <>
          <h2>{t.missedTitle}</h2>
          <MissedList lang={lang} quiz={game.setup.quiz} codes={missed} />
        </>
      )}
    </section>
  )
}

/** One line during the game: the players just before and after this one. */
export function StandingsLine({ t, lang, standings, length }: RankingProps) {
  const mine = Math.max(0, standings.findIndex(({ me }) => me))
  const first = Math.max(0, Math.min(mine - 1, standings.length - 3))
  return (
    <ol className="standings">
      {standings.map(({ id, me, name, place, score, results, left }, i) => (
        <li
          key={id}
          className={[me && 'me', left && 'left', (i < first || i > first + 2) && 'far'].filter(Boolean).join(' ')}
        >
          <span>
            {place}. {me ? t.versus.you : name}
          </span>
          <b>{formatNumber(score, lang)}</b>
          <i style={{ width: `${(results.length / length) * 100}%` }} />
        </li>
      ))}
    </ol>
  )
}
