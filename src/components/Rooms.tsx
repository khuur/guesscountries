import { Eye, KeyRound, LogIn, Plus, Users } from 'lucide-react'
import type { Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { describeSetup, formatNumber, type Strings } from '../i18n'
import { useRooms, useWatch } from '../lib/api'
import { MAX_PLAYERS } from '../lib/lobby'
import { questionOf } from '../lib/question'
import { isDecided, standingsOf } from '../lib/standings'
import type { VersusError } from '../lib/useVersus'
import { Avatar } from './Avatar'
import { Bunting } from './Bunting'
import { Names } from './Names'
import { Series } from './Players'
import { Review } from './Review'
import { TeamRanking } from './VersusScreens'

interface Props {
  t: Strings
  error: VersusError | null
  busy: boolean
  onOpen: () => void
  onCode: () => void
  onJoin: (code: string) => void
  onWatch: (code: string) => void
}

export function Rooms({ t, error, busy, onOpen, onCode, onJoin, onWatch }: Props) {
  const { rooms, offline } = useRooms()
  return (
    <section className="panel narrow rooms">
      <h1>{t.rooms.title}</h1>
      <p className="intro">{t.rooms.text}</p>
      <div className="actions">
        <button type="button" className="primary large" onClick={onOpen}>
          <Plus />
          {t.rooms.open}
        </button>
        <button type="button" className="secondary large" onClick={onCode}>
          <KeyRound />
          {t.haveCode}
        </button>
      </div>
      {(error || offline) && (
        <p className="notice" role="alert">
          {error ? t.versus.errors[error] : t.versus.offline}
        </p>
      )}
      <h2>{t.rooms.online}</h2>
      {rooms === null ? (
        <p className="empty">{t.rooms.loading}</p>
      ) : rooms.length === 0 ? (
        <div className="empty">
          <Users />
          <p>{t.rooms.none}</p>
        </div>
      ) : (
        <ul className="room-list">
          {rooms.map(({ code, leader, players, setup, question, length, spectators }) => (
            <li key={code}>
              <div>
                <h3>
                  {code} <span className={question ? 'badge on' : 'badge'}>
                    {question ? t.rooms.playing(question, length) : t.rooms.waiting}
                  </span>
                </h3>
                <p>{describeSetup(t, setup)}</p>
                <p>
                  <Users /> {players}/{MAX_PLAYERS} · {t.rooms.hostedBy(leader)}
                </p>
              </div>
              <div className="room-actions">
                <button
                  type="button"
                  className="primary"
                  disabled={busy || players >= MAX_PLAYERS}
                  onClick={() => onJoin(code)}
                >
                  <LogIn />
                  {players >= MAX_PLAYERS ? t.rooms.full : t.versus.join}
                </button>
                {spectators && (
                  <button type="button" className="secondary" onClick={() => onWatch(code)}>
                    <Eye />
                    {t.rooms.watch}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

interface WatchProps {
  t: Strings
  lang: Lang
  code: string
  busy: boolean
  onJoin: () => void
  onBack: () => void
}

/** Every player's score and the question they are answering, live. */
export function Watch({ t, lang, code, busy, onJoin, onBack }: WatchProps) {
  const { room, error } = useWatch(code)
  const standings = room ? standingsOf(room, [], null) : []
  const playing = room !== null && room.round > 0 && !isDecided(standings)

  return (
    <section className="panel narrow watch">
      <h1>
        {code} <span className={playing ? 'badge on' : 'badge'}>{playing ? t.rooms.live : t.rooms.waiting}</span>
      </h1>
      {room && <p className="setup-line">{describeSetup(t, playing ? room.setup : room.next)}</p>}
      {error && (
        <p className="notice" role="status">
          {error === 'network' ? t.versus.offline : t.versus.errors[error]}
        </p>
      )}
      {room && standings.length === 0 && <p className="intro">{t.rooms.notStarted}</p>}
      {room && room.startsIn > 0 && <p className="status">{t.rooms.startsIn(Math.ceil(room.startsIn / 1000))}</p>}
      {room && <TeamRanking t={t} lang={lang} standings={standings} />}
      {room && standings.length > 0 && (
        <ol className="ranking">
          {standings.map(({ id, name, place, score, results, finished, away, side }) => {
            const now = finished ? null : questionOf(room.setup, room.deck, results.length)
            return (
              <li key={id} className={side !== null ? `side side-${side}` : undefined}>
                <span className="place">{place}</span>
                <Avatar id={id} name={name} />
                <div>
                  <p>
                    <b>{name}</b>
                    {away && !finished && <small>{t.versus.awayMark}</small>}
                  </p>
                  <Bunting length={room.deck.length} results={results} current />
                  <p className="now">
                    {now ? (
                      <>
                        <img src={flagUrl(now.country.code)} alt="" />
                        <span>
                          <Names question={now} lang={lang} />
                        </span>
                      </>
                    ) : (
                      t.rooms.finished
                    )}
                  </p>
                </div>
                <div className="points">
                  <b>{formatNumber(score, lang)}</b>
                  <small>
                    {results.filter(Boolean).length}/{room.deck.length}
                  </small>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {room && standings.length === 0 && (
        <ul className="players">
          {room.players.map(({ id, name }) => (
            <li key={id}>
              <Avatar id={id} name={name} />
              <b>{name}</b>
            </li>
          ))}
        </ul>
      )}
      {room && <Series t={t} room={room} />}
      <div className="actions">
        {room && !error && room.players.length < MAX_PLAYERS && (
          <button type="button" className="primary" disabled={busy} onClick={onJoin}>
            <LogIn />
            {playing ? t.rooms.joinNext : t.versus.join}
          </button>
        )}
        <button type="button" className="secondary" onClick={onBack}>
          {t.versus.back}
        </button>
      </div>
      {room && standings.length > 0 && !playing && (
        <Review t={t} lang={lang} setup={room.setup} deck={room.deck} standings={standings} />
      )}
    </section>
  )
}
