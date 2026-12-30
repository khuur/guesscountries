import { Eye, LogIn, Users } from 'lucide-react'
import { useState } from 'react'
import type { Lang } from '../data/countries'
import { describeSetup, type Strings } from '../i18n'
import { useRooms, useWatch } from '../lib/api'
import { MAX_PLAYERS, normalizeCode } from '../lib/lobby'
import { loadMyRooms } from '../lib/storage'
import { questionOf } from '../lib/question'
import { isDecided, standingsOf, type Standing } from '../lib/standings'
import type { VersusError } from '../lib/useVersus'
import { Avatar } from './Avatar'
import { Flag } from './Flag'
import { Globe, Hills, PixelArrow, TicketButton } from './Pixel'
import { Names } from './Names'
import { Series } from './Players'
import { Review } from './Review'
import { Ranking } from './VersusScreens'

interface Props {
  t: Strings
  lang: Lang
  error: VersusError | null
  busy: boolean
  onOpen: () => void
  onCode: () => void
  onJoin: (code: string) => void
  onWatch: (code: string) => void
}

export function Rooms({ t, lang, error, busy, onOpen, onCode, onJoin, onWatch }: Props) {
  const { rooms, offline } = useRooms()
  const [code, setCode] = useState('')
  const [mine] = useState(loadMyRooms)
  const day = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'numeric' })
  return (
    <section className="panel rooms">
      <div className="rooms-sky">
        <Globe />
        <h1>{t.rooms.title}</h1>
        <p className="intro">{t.rooms.text}</p>
        <Hills className="rooms-hills" />
      </div>
      <div className="rooms-grid">
        <div className="rooms-start">
          <TicketButton onClick={onOpen}>{t.rooms.open}</TicketButton>
          <form
            className="code-join"
            onSubmit={(event) => {
              event.preventDefault()
              const clean = normalizeCode(code)
              if (clean) onJoin(clean)
              else onCode()
            }}
          >
            <input
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder={t.rooms.codePlaceholder}
              aria-label={t.versus.code}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="go"
            />
            <button type="submit" className="px chosen" disabled={busy}>
              {t.versus.join}
            </button>
          </form>
          {(error || offline) && (
            <p className="notice" role="alert">
              {error ? t.versus.errors[error] : t.versus.offline}
            </p>
          )}
        </div>
        <div className="rooms-mine">
          <h2>{t.rooms.mine}</h2>
          {mine.length === 0 ? (
            <p className="empty-line">{t.rooms.mineEmpty}</p>
          ) : (
            <ul className="my-rooms">
              {mine.map((room) => (
                <li key={room.code}>
                  <button type="button" className="px" disabled={busy} onClick={() => onJoin(room.code)}>
                    <b>{room.code}</b>
                    <small>
                      {t.rooms.people(room.players)} · {day.format(room.at)}
                    </small>
                    <PixelArrow />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <h2 className="rooms-online">{t.rooms.online}</h2>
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
  /** The question somebody is at. */
  function now({ finished, results }: Standing) {
    const question = finished || !room ? null : questionOf(room.setup, room.deck, results.length)
    return (
      <p className="now">
        {question ? (
          <>
            <Flag code={question.country.code} />
            <span>
              <Names question={question} lang={lang} />
            </span>
          </>
        ) : (
          t.rooms.finished
        )}
      </p>
    )
  }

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
      {room && standings.length > 0 && (
        <Ranking t={t} lang={lang} standings={standings} length={room.deck.length} now={now} />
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
