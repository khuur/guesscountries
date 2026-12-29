import { CircleCheckBig, Maximize, Tv } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Logo } from './Pixel'
import { countryByCode, nameOf, type Lang } from '../data/countries'
import { describeNumber, describeSetup, formatNumber, type Strings } from '../i18n'
import { useWatch } from '../lib/api'
import { neighboursOf } from '../lib/deck'
import { BET_MS, piecesShown, questionLimit } from '../lib/game'
import type { Room } from '../lib/lobby'
import { inRightOrder, numberOf, questionOf, type Question } from '../lib/question'
import { wayBetween } from '../lib/route'
import { isTogether, limitsOf } from '../lib/setup'
import { isDecided, standingsOf, teamScores, winnerOf, type Standing } from '../lib/standings'
import { PIECES } from '../lib/veil'
import { Avatar } from './Avatar'
import { Flag } from './Flag'
import { FlagStage } from './FlagStage'

const Outline = lazy(() => import('./Outline'))

interface Props {
  t: Strings
  lang: Lang
  code: string
}

/** For a TV everybody can see: the question, the clock and the scores. Nothing on it has to be touched. */
export function BigScreen({ t, lang, code }: Props) {
  const { room, error } = useWatch(code)
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 200)
    return () => clearInterval(id)
  }, [])

  // The first answer about a question was the quickest after it was decided, so the later ones don't move the clock.
  const opens = useRef({ key: '', at: 0 })
  const key = room && `${room.round} ${room.live?.index}`
  if (room && key !== opens.current.key) {
    const wait = room.round && room.startsIn > 0 ? room.startsIn : (room.live?.opensIn ?? 0)
    opens.current = { key: key!, at: performance.now() + wait }
  }
  const elapsed = now - opens.current.at

  const standings = room ? standingsOf(room, [], null) : []
  const playing = room !== null && room.round > 0 && !isDecided(standings)
  return (
    <div className="tv">
      <header>
        <h1 className="wordmark" aria-label={t.title}>
          <Logo />
        </h1>
        <p>
          {location.host} · {t.versus.code}: <b>{code}</b>
        </p>
        {document.fullscreenEnabled && (
          <button type="button" className="ghost" onClick={() => void toggleFull()}>
            <Maximize /> {t.screen.full}
          </button>
        )}
      </header>
      {error ? (
        <p className="panel notice" role="status">
          {error === 'network' ? t.versus.offline : error === 'unwatched' ? t.screen.needWatching : t.versus.errors[error]}
        </p>
      ) : !room ? null : playing ? (
        <div className="tv-game">
          <section className="tv-question">
            <NowPlaying t={t} lang={lang} room={room} standings={standings} elapsed={elapsed} />
          </section>
          <Scores t={t} lang={lang} room={room} standings={standings} />
        </div>
      ) : (
        <Between t={t} lang={lang} room={room} standings={standings} />
      )}
    </div>
  )
}

async function toggleFull() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    // Not allowed here. The page works in a window as well.
  }
}

interface GameProps {
  t: Strings
  lang: Lang
  room: Room
  standings: Standing[]
}

/** Before the first game and after each one: the winner, and how to come in. */
function Between({ t, lang, room, standings }: GameProps) {
  const winner = winnerOf(standings)
  const champion = room.cup?.champion
  const nameFor = (who: NonNullable<typeof winner>) =>
    'team' in who ? t.teams.names[who.team]! : (room.players.find(({ id }) => id === who.player)?.name ?? '')
  return (
    <div className="tv-between">
      {standings.length > 0 && (
        <h1>
          {champion ? t.cup.champion(nameFor(champion)) : winner ? t.screen.winner(nameFor(winner)) : t.versus.draw}
        </h1>
      )}
      {standings.length > 0 && <Scores t={t} lang={lang} room={room} standings={standings} />}
      <div className="ticket">
        <h2>{t.screen.join}</h2>
        <p>
          {t.screen.joinText}: <b>{location.host}</b>
        </p>
        <p className="big-code">{room.code}</p>
        <p>{describeSetup(t, room.next)}</p>
      </div>
      {standings.length === 0 && (
        <ul className="players">
          {room.players.map(({ id, name, ready }) => (
            <li key={id}>
              <Avatar id={id} name={name} />
              <b>{name}</b>
              {ready && <CircleCheckBig />}
            </li>
          ))}
        </ul>
      )}
      <p className="status">{t.screen.wait}</p>
    </div>
  )
}

/** The best first. In a knockout those who are out stay at the end. */
function Scores({ t, lang, room, standings }: GameProps) {
  const teams = teamScores(standings)
  const at = room.live?.index ?? 0
  return (
    <ol className="tv-scores">
      {teams.map(({ team, score }) => (
        <li key={team} className={`team side side-${team}`}>
          <b>{t.teams.names[team]}</b>
          <span>{formatNumber(score, lang)}</span>
        </li>
      ))}
      {standings.map(({ id, name, place, score, results, out, side }) => (
        <li
          key={id}
          className={[out !== null && 'left', side !== null && `side side-${side}`].filter(Boolean).join(' ') || undefined}
        >
          <i>{place}</i>
          <Avatar id={id} name={name} />
          <b>{name}</b>
          {out !== null ? <small>{t.versus.outMark}</small> : isTogether(room.setup) && results.length > at && <CircleCheckBig />}
          <span>{formatNumber(score, lang)}</span>
        </li>
      ))}
    </ol>
  )
}

function NowPlaying({ t, lang, room, standings, elapsed }: GameProps & { elapsed: number }) {
  const { setup, deck, live } = room
  if (room.startsIn > 0 && elapsed < 0) {
    return (
      <div className="tv-text">
        <p>{t.versus.ready}</p>
        <b className="tv-count">{Math.max(1, Math.ceil(-elapsed / 1000))}</b>
        <p>{describeSetup(t, setup)}</p>
      </div>
    )
  }
  if (!live || !isTogether(setup)) {
    return (
      <div className="tv-text">
        <Tv />
        <h1>{describeSetup(t, setup)}</h1>
        <p>{t.screen.onPhones}</p>
      </div>
    )
  }
  // In the pause the last question is still there, with its answer.
  const pause = live.index > 0 && (elapsed < 0 || live.index >= deck.length)
  const index = pause ? live.index - 1 : live.index
  const question = questionOf(setup, deck, index)
  const count = `${index + 1}/${deck.length}`
  if (pause) {
    const first = standings.find(({ id }) => id === live.winners[index])
    return (
      <>
        <p className="tv-count-line">{count}</p>
        <Picture t={t} lang={lang} question={question} pieces={PIECES} revealed />
        <h1>{answerOf(lang, question)}</h1>
        {limitsOf(setup).style === 'buzzer' && <p className="tv-first">{first ? t.live.first(first.name) : t.live.nobody}</p>}
      </>
    )
  }
  const betting = limitsOf(setup).style === 'bet' ? BET_MS : 0
  if (elapsed < betting) {
    return (
      <div className="tv-text">
        <p>{count}</p>
        <h1>{t.screen.betting}</h1>
        <p>{t.bet.next}</p>
        <h1>{t.region[question.country.continent]}</h1>
        <b className="tv-count">{Math.max(1, Math.ceil((betting - elapsed) / 1000))}</b>
      </div>
    )
  }
  const questionMs = elapsed - betting
  const left = Math.max(0, Math.ceil((questionLimit({ setup, boost: null }, question) - questionMs) / 1000))
  const here = standings.filter(({ out, away }) => out === null && !away)
  const answered = here.filter(({ results }) => results.length > index).length
  return (
    <>
      <p className="tv-count-line">
        {count} <b className={left <= 5 ? 'urgent' : undefined}>{left}</b>
      </p>
      <Picture
        t={t}
        lang={lang}
        question={question}
        pieces={piecesShown({ setup, questionMs, boost: null }, question)}
        revealed={false}
      />
      <p className="tv-answered">{t.screen.answered(answered, here.length)}</p>
    </>
  )
}

/** The words for the right answer. */
function answerOf(lang: Lang, question: Question): string {
  const { topic, country, right, target } = question
  if (topic === 'capitals') return `${country.capital[lang]} (${country.name[lang]})`
  if (topic === 'neighbours') return neighboursOf(country).map((code) => nameOf(code, lang)).join(', ')
  if (topic === 'route') {
    return [country.code, ...wayBetween(country.code, target!), target!].map((code) => nameOf(code, lang)).join(' → ')
  }
  if (topic === 'order') return ''
  return nameOf(right, lang)
}

interface PictureProps {
  t: Strings
  lang: Lang
  question: Question
  pieces: number
  revealed: boolean
}

/** What is asked, big enough for the whole room. */
function Picture({ t, lang, question, pieces, revealed }: PictureProps): ReactNode {
  const { topic, answer, country, options, measure, target, veiled } = question
  const name = country.name[lang]
  const text = (small: string, big: string) => (
    <div className="tv-text">
      <p>{small}</p>
      <h1>{big}</h1>
    </div>
  )
  switch (topic) {
    case 'flags':
      return (
        <>
          {!revealed && <h2>{t.ask.flags[answer === 'pin' ? 'pin' : 'type']}</h2>}
          <FlagStage code={country.code} alt={revealed ? name : t.flagAlt} pieces={veiled ? pieces : undefined} revealed={revealed} />
        </>
      )
    case 'capitals':
      if (answer === 'pin') return text(t.ask.capitals.pin, country.capital[lang])
      return (
        <>
          <h2>
            {t.ask.capitals.type} {name}
          </h2>
          <FlagStage code={country.code} alt={name} />
        </>
      )
    case 'shapes':
      return (
        <>
          <h2>{t.ask2.shapes}</h2>
          <div className="stage">
            <Suspense fallback={null}>
              <Outline key={country.code} code={country.code} alt={t.outlineAlt} />
            </Suspense>
          </div>
        </>
      )
    case 'pick':
      return revealed ? <FlagStage code={country.code} alt={name} /> : text(t.ask2.pick, name)
    case 'neighbours':
      return text(t.ask2.neighbours, name)
    case 'route':
      return text(t.ask2.route, `${name} → ${nameOf(target!, lang)}`)
    case 'distance':
      return revealed ? <FlagStage code={country.code} alt={name} /> : text(t.ask2.distance, '?')
    case 'bigger':
    case 'order':
      return (
        <>
          <h2>{(topic === 'order' ? t.ask2.order : t.ask2.bigger)[measure!]}</h2>
          <ol className="tv-options">
            {(revealed ? inRightOrder(question) : options).map((code) => (
              <li key={code}>
                <Flag code={code} />
                <b>{countryByCode(code).name[lang]}</b>
                {revealed && <span>{describeNumber(t, lang, numberOf(code, measure!), measure!)}</span>}
              </li>
            ))}
          </ol>
        </>
      )
  }
}
