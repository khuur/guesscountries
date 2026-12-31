import { Bookmark, BookmarkCheck, Check, CircleCheckBig, Eye, Flag, Hand, Link, LogOut, Play, RotateCcw, Settings2, Trophy, Tv } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { describeSetup, formatNumber, type Strings } from '../i18n'
import { celebrate } from '../lib/celebrate'
import type { Game } from '../lib/game'
import { MAX_PLAYERS, type Champion, type Player, type Room } from '../lib/lobby'
import { questionOf } from '../lib/question'
import { isKnockout, limitsOf } from '../lib/setup'
import { feel, play } from '../lib/sound'
import { isDecided, outcomeOf, rankOf, teamScores, winnerOf, type Standing } from '../lib/standings'
import type { Outcome } from '../lib/stats'
import type { Versus } from '../lib/useVersus'
import { Avatar } from './Avatar'
import { Bunting } from './Bunting'
import { FlightPath, Globe, Hills, Road } from './Pixel'
import { useAsk } from './Dialogs'
import { Fold } from './Fold'
import { forgetRoom, loadMyRooms, rememberRoom } from '../lib/storage'
import { HowTo } from './HowTo'
import { MissedList } from './MissedList'
import { Players, Series } from './Players'
import { Chat } from './Reactions'
import { Review } from './Review'
import { RoomFields } from './RoomFields'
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
  const me = room.players.find(({ id }) => id === room.you)
  return (
    <section className="panel lobby waiting">
      <div className="lobby-sky">
        <Globe />
        <Invite t={t} code={room.code} players={room.players} />
        <Hills className="lobby-hills" />
      </div>
      <div className="columns">
        <div className="stack">
          <Series t={t} room={room} />
          <div>
            <PlayersTitle t={t} room={room} />
            <Players t={t} versus={versus} room={room} />
          </div>
          <div>
            <h2>{t.roomOptions.title}</h2>
            <div className="fields">
              <RoomFields t={t} options={room} onOptions={leading ? versus.setOptions : undefined} />
            </div>
          </div>
          {/* Opens only for those who want to read it. */}
          <div className="last how-fold">
            <Fold label={t.howTo.title} value={describeSetup(t, room.next)}>
              <HowTo t={t} setup={room.next} boost={me?.boost} players={room.players.length} />
            </Fold>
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
          <Chat t={t} room={room} onSay={versus.say} onReact={versus.react} />
          <NextGame t={t} versus={versus} room={room} open />
          <ScreenInvite t={t} room={room} />
        </div>
      </div>
      <div className="go">
        <ReadyCount t={t} room={room} />
        {leading ? (
          <StartButton t={t} versus={versus} room={room} label={t.versus.start} />
        ) : (
          <ReadyButton t={t} versus={versus} />
        )}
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
/** With the players it is the boarding pass at the top of the waiting room. */
function Invite({ t, code, players }: { t: Strings; code: string; players?: Player[] }) {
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
  if (!players) {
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
    <div className="boarding">
      <div className="boarding-card">
        <div className="boarding-main">
          <h1>{t.versus.inviteMore}</h1>
          <p className="big-code">{code}</p>
          <p>{t.versus.share}</p>
          <p className="link">{link}</p>
          <div className="boarding-actions">
            {button}
            <SaveRoom t={t} code={code} players={players.length} />
          </div>
        </div>
        <div className="boarding-stub">
          <h2>{t.versus.aboard}</h2>
          <p className="aboard-count">
            {players.length}
            <small>/{MAX_PLAYERS}</small>
          </p>
          <ul className="aboard" aria-label={players.map(({ name }) => name).join(', ')}>
            {players.map(({ id, name }) => (
              <li key={id} title={name}>
                <Avatar id={id} name={name} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** How to put the question on a TV, when the next game is played like that. */
function ScreenInvite({ t, room }: { t: Strings; room: Room }) {
  if (!limitsOf(room.next).screen) return null
  const link = `${location.origin}/?tv=${room.code}`
  return (
    <div className="ticket">
      <h2>
        <Tv /> {t.screen.title}
      </h2>
      {room.spectators ? (
        <>
          <p>{t.screen.text}</p>
          <p className="link">{link}</p>
          <a className="secondary button" href={link} target="_blank" rel="noreferrer">
            <Tv />
            {t.screen.open}
          </a>
        </>
      ) : (
        <p className="notice">{t.screen.needWatching}</p>
      )}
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
      {versus.leading && !changing ? (
        <p className="setup-line">{describeSetup(t, room.next)}</p>
      ) : (
        <div className="fields">
          <SetupFields t={t} setup={room.next} inRoom onSetup={versus.leading ? versus.choose : undefined} />
        </div>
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
      {!alone && !teamsFull(room) && (
        <p className="notice" role="status">
          {t.teams.needBoth}
        </p>
      )}
    </div>
  )
}

/** False when the next game is for teams and one of them is empty. */
const teamsFull = (room: Room) => !limitsOf(room.next).teams || new Set(room.players.map(({ team }) => team)).size === 2

/** Next to the button that starts the game, so the leader can't miss it. */
function ReadyCount({ t, room }: { t: Strings; room: Room }) {
  const guests = room.players.filter(({ id }) => id !== room.leader)
  const ready = guests.filter((player) => player.ready).length
  if (!guests.length) return null
  const all = ready === guests.length
  return (
    <p className={all ? 'ready-count all' : 'ready-count'} role="status">
      {all ? <CircleCheckBig /> : <Hand />}
      {t.versus.readyCount(ready, guests.length)}
    </p>
  )
}

/** For everybody but the leader, who sees how many are ready. */
function ReadyButton({ t, versus: { ready, setReady } }: { t: Strings; versus: Versus }) {
  return (
    <button
      type="button"
      className={ready ? 'secondary large is-ready' : 'primary large'}
      aria-pressed={ready}
      onClick={() => setReady(!ready)}
    >
      {ready ? <Check /> : <Hand />}
      {ready ? t.versus.youAreReady : t.versus.imReady}
    </button>
  )
}

function StartButton({ t, versus, room, label }: { t: Strings; versus: Versus; room: Room; label: string }) {
  const ask = useAsk()
  async function start() {
    const waiting = versus.standings.some(({ finished, left, away }) => !finished && !left && !away)
    const unready = room.players.filter(({ id, ready }) => id !== room.leader && !ready).map(({ name }) => name)
    const warning = waiting ? t.versus.startNow : unready.length ? t.versus.notReady(unready.join(', ')) : null
    if (warning && !(await ask(warning, t.versus.startAnyway))) return
    versus.start()
  }
  return (
    <button
      type="button"
      className="primary large"
      disabled={room.players.length < 2 || !teamsFull(room) || versus.busy}
      onClick={start}
    >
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
  /** For the plane, which reaches the end when the game starts. */
  const [total] = useState(() => Math.max(1, at - performance.now()))
  useEffect(() => {
    const id = setInterval(() => setLeft(at - performance.now()), 100)
    return () => clearInterval(id)
  }, [at])

  const done = left <= 0
  const beat = left <= 3000 ? Math.ceil(left / 1000) : null
  useEffect(() => {
    if (beat !== null) play(beat > 0 ? 'tick' : 'go')
  }, [beat])
  useEffect(() => {
    if (done) onDone()
    // Runs once when the time is up, whatever happens to the callback.
  }, [done])

  const seconds = Math.max(1, Math.ceil(left / 1000))
  return (
    <div className="countdown">
      <div className="count-sky">
        <Globe />
        <Road />
        <p className="count-label">{t.versus.ready}</p>
        <div className="count-stamp">
          <b key={seconds}>{seconds}</b>
        </div>
        <FlightPath part={1 - Math.max(0, left) / total} label={t.versus.ready} />
        <p className="count-tag">{describeSetup(t, room.setup)}</p>
        <Hills className="count-hills" />
      </div>
      <section className="panel narrow count-how">
        <h2>{t.howTo.title}</h2>
        <HowTo
          t={t}
          setup={room.setup}
          boost={room.players.find(({ id }) => id === room.you)?.boost}
          players={room.players.filter(({ playing }) => playing).length}
        />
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

/** `now` adds what a player is doing at the moment. */
export function Ranking({ t, lang, standings, length, now }: RankingProps & { now?: (standing: Standing) => ReactNode }) {
  return (
    <>
      <TeamRanking t={t} lang={lang} standings={standings} />
      <ol className="ranking">
        {standings.map((standing) => {
          const { id, me, name, place, score, results, left, away, finished, side, out } = standing
          const still = !left && !finished && out === null
          return (
            <li key={id} className={[me && 'me', still && 'still', side !== null && `side side-${side}`].filter(Boolean).join(' ')}>
              <span className="place">{place}</span>
              <Avatar id={id} name={name} />
              <div>
                <p>
                  <b>{me ? `${name} (${t.versus.you.toLowerCase()})` : name}</b>
                  {left ? (
                    <small>{t.versus.leftMark}</small>
                  ) : out !== null ? (
                    <small>{t.versus.outMark}</small>
                  ) : away && !finished ? (
                    <small>{t.versus.awayMark}</small>
                  ) : (
                    still && (
                      <small className="still-mark">
                        <i aria-hidden="true" />
                        {t.versus.playingMark(Math.min(results.length + 1, length), length)}
                      </small>
                    )
                  )}
                </p>
                <Bunting length={length} results={results} current={!left && !finished} />
                {now?.(standing)}
              </div>
              <div className="points">
                <b>{formatNumber(score, lang)}</b>
                <small>
                  {results.filter(Boolean).length}/{length}
                </small>
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** Both teams with the average of their players. Nothing in a game without teams. */
function TeamRanking({ t, lang, standings }: Omit<RankingProps, 'length'>) {
  const teams = teamScores(standings)
  if (!teams.length) return null
  return (
    <ol className="team-ranking">
      {teams.map(({ team, score }) => (
        <li key={team} className={`side-${team}`}>
          <span>{t.teams.names[team]}</span>
          <b>{formatNumber(score, lang)}</b>
          <small>{t.teams.average}</small>
        </li>
      ))}
    </ol>
  )
}

const championName = (t: Strings, room: Room, who: Champion): string =>
  'team' in who ? t.teams.names[who.team]! : nameIn(room, who.player)

interface ResultsProps extends Props {
  game: Game
  onOutcome: (outcome: Outcome) => void
}

export function VersusResults({ t, lang, game, versus, room, onOutcome, onLeave }: ResultsProps) {
  const { standings, leading } = versus
  const decided = isDecided(standings)
  const outcome = outcomeOf(standings)

  const me = standings.find((standing) => standing.me)
  const champion = room.cup?.champion ?? null
  const iWon = champion !== null && (('player' in champion && champion.player === room.you) || ('team' in champion && champion.team === me?.side))
  useEffect(() => {
    if (outcome) onOutcome(outcome)
    if (outcome === 'win') {
      void celebrate()
      play('win')
      feel('win')
    }
    // Counted once per game by its id, so the callback doesn't matter.
  }, [outcome])
  // Out of a knockout that goes on without this player.
  const isOut = !decided && isKnockout(room.setup) && me?.out != null
  useEffect(() => {
    if (!isOut) return
    play('out')
    feel('out')
  }, [isOut])

  const best = Math.max(...standings.filter(({ finished }) => finished).map(rankOf))
  const names = (players: Standing[]) => players.map(({ name }) => name).join(', ')
  const missed = game.results.flatMap((r, i) => (r.correct || r.beaten ? [] : [questionOf(game.setup, game.deck, i)]))
  const winner = winnerOf(standings)
  function titleOf(): string {
    if (isOut) return t.versus.out
    if (!decided) return t.versus.stillPlaying(names(standings.filter(({ finished, left }) => !finished && !left)))
    if (winner && 'team' in winner && outcome) return t.teams.won(t.teams.names[winner.team]!)
    if (outcome === 'win') return t.versus.win
    if (outcome === 'loss') {
      return t.versus.loss(names(standings.filter((other) => other.finished && rankOf(other) === best)))
    }
    return outcome === 'draw' ? t.versus.draw : t.versus.alone
  }

  return (
    <section className="panel narrow results lobby">
      <h1 role="status">{titleOf()}</h1>
      {champion && decided && (
        <p className="champion">
          <Trophy />
          {iWon ? t.cup.youWin : t.cup.champion(championName(t, room, champion))}
        </p>
      )}
      <Ranking t={t} lang={lang} standings={standings} length={game.deck.length} />
      <div className="room-pair">
        <div className="room-players">
          <PlayersTitle t={t} room={room} />
          <Players t={t} versus={versus} room={room} />
        </div>
        <div className="room-talk">
          <Invite t={t} code={room.code} />
          <Chat t={t} room={room} onSay={versus.say} onReact={versus.react} />
        </div>
      </div>
      <Series t={t} room={room} />
      <NextGame t={t} versus={versus} room={room} />
      <ScreenInvite t={t} room={room} />
      <div className="go">
        <ReadyCount t={t} room={room} />
        {leading ? (
          <StartButton t={t} versus={versus} room={room} label={!room.cup ? t.versus.rematch : champion ? t.cup.again : t.cup.next} />
        ) : (
          <ReadyButton t={t} versus={versus} />
        )}
        <LeaveButton t={t} onLeave={onLeave} />
      </div>
      <Review t={t} lang={lang} setup={game.setup} deck={game.deck} standings={standings} />
      {missed.length > 0 && (
        <>
          <h2>{t.missedTitle}</h2>
          <MissedList t={t} lang={lang} questions={missed} />
        </>
      )}
    </section>
  )
}

/** How far everybody is during the game, question by question. On phones it scrolls sideways when there are many. */
export function StandingsLine({ t, lang, standings, length }: RankingProps) {
  const list = useRef<HTMLOListElement>(null)
  const mine = standings.findIndex(({ me }) => me)
  // Keeps this player and their closest rivals in sight.
  useEffect(() => {
    const own = list.current?.children[mine] as HTMLElement | undefined
    if (own) list.current!.scrollLeft = own.offsetLeft - (list.current!.clientWidth - own.offsetWidth) / 2
  }, [mine])

  return (
    <ol className="standings" ref={list}>
      {standings.map(({ id, me, name, place, score, results, left, finished, side, out }) => (
        <li
          key={id}
          className={[me && 'me', (left || out !== null) && 'left', side !== null && `side side-${side}`].filter(Boolean).join(' ')}
        >
          <span>
            {place}. {me ? t.versus.you : name}
          </span>
          <small>
            {finished && <Flag aria-hidden="true" />}
            {results.length}/{length}
          </small>
          <b>{formatNumber(score, lang)}</b>
          <Steps length={length} results={results} />
        </li>
      ))}
    </ol>
  )
}

/** Up to this many questions can each have their own mark in the narrow space. */
const MAX_STEPS = 20

function Steps({ length, results }: { length: number; results: boolean[] }) {
  if (length > MAX_STEPS) {
    return (
      <div className="steps" aria-hidden="true">
        <i className="hit" style={{ flexGrow: results.filter(Boolean).length }} />
        <i className="miss" style={{ flexGrow: results.filter((correct) => !correct).length }} />
        <i style={{ flexGrow: length - results.length }} />
      </div>
    )
  }
  return (
    <div className="steps" aria-hidden="true">
      {Array.from({ length }, (_, i) => (
        <i key={i} className={results[i] === undefined ? undefined : results[i] ? 'hit' : 'miss'} />
      ))}
    </div>
  )
}

/** How many play, and how many only watch when watching is allowed. */
function PlayersTitle({ t, room }: { t: Strings; room: Room }) {
  const watching = room.watching
  return (
    <div className="players-title">
      <h2>{t.versus.players(room.players.length)}</h2>
      {room.spectators && watching !== undefined && (
        <span className="watching" title={t.versus.watchingHint}>
          <Eye aria-hidden size={16} strokeWidth={2.5} />
          {t.versus.watching(watching)}
        </span>
      )}
    </div>
  )
}

/** Kept only when the player wants it, so friends can meet in the same room again without typing the code. */
function SaveRoom({ t, code, players }: { t: Strings; code: string; players: number }) {
  const [saved, setSaved] = useState(() => loadMyRooms().some((room) => room.code === code))
  function toggle() {
    if (saved) forgetRoom(code)
    else rememberRoom(code, players)
    setSaved(!saved)
  }
  return (
    <button type="button" className={saved ? 'secondary save-room saved' : 'secondary save-room'} aria-pressed={saved} onClick={toggle}>
      {saved ? <BookmarkCheck /> : <Bookmark />}
      {saved ? t.versus.savedRoom : t.versus.saveRoom}
    </button>
  )
}
