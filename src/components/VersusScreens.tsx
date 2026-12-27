import { useEffect, useState } from 'react'
import type { Lang } from '../data/countries'
import { describeSetup, formatNumber, type Strings } from '../i18n'
import type { Game } from '../lib/game'
import type { Room } from '../lib/lobby'
import type { Outcome } from '../lib/stats'
import type { Rival, Versus } from '../lib/useVersus'
import { Bunting } from './Bunting'
import { MissedList } from './MissedList'

interface WaitingProps {
  t: Strings
  versus: Versus
  room: Room
  onLeave: () => void
}

export function WaitingRoom({ t, versus, room, onLeave }: WaitingProps) {
  const [copied, setCopied] = useState(false)
  const { rival } = versus
  const hosting = room.slot === 'host'
  const link = `${location.origin}/?join=${room.code}`
  const here = rival && !rival.left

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

  return (
    <section className="panel lobby">
      <h1>{hosting ? t.versus.lobby : t.versus.joinTitle}</h1>
      <p className="setup-line">{describeSetup(t, room.setup)}</p>
      <p className="big-code">{room.code}</p>
      {hosting && !here && (
        <>
          <p>{t.versus.share}</p>
          <p className="link">{link}</p>
          <button type="button" className="secondary" onClick={share}>
            {copied ? t.versus.copied : t.versus.copy}
          </button>
        </>
      )}
      <p className="status" role="status">
        {rival?.left
          ? t.versus.left(rival.name)
          : !rival
            ? t.versus.waiting
            : hosting
              ? t.versus.joined(rival.name)
              : t.versus.waitingHost(rival.name)}
      </p>
      <div className="actions">
        {hosting && (
          <button type="button" className="primary large" disabled={!here || versus.busy} onClick={versus.start}>
            {t.versus.start}
          </button>
        )}
        <button type="button" className="quiet" onClick={onLeave}>
          {t.versus.leave}
        </button>
      </div>
    </section>
  )
}

interface CountdownProps {
  t: Strings
  at: number
  rival: Rival | null
  onDone: () => void
}

export function Countdown({ t, at, rival, onDone }: CountdownProps) {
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
    <div className="countdown" role="status">
      <p>{t.versus.ready}</p>
      <b key={seconds}>{seconds}</b>
      {rival && <p>{t.versus.against(rival.name)}</p>}
    </div>
  )
}

interface VersusResultsProps {
  t: Strings
  lang: Lang
  game: Game
  versus: Versus
  onOutcome: (outcome: Outcome) => void
  onLeave: () => void
}

export function VersusResults({ t, lang, game, versus, onOutcome, onLeave }: VersusResultsProps) {
  const { rival } = versus
  const finished = rival !== null && rival.results.length >= game.deck.length
  const outcome: Outcome | null = !finished
    ? null
    : game.score > rival.score
      ? 'win'
      : game.score < rival.score
        ? 'loss'
        : 'draw'

  useEffect(() => {
    if (outcome) onOutcome(outcome)
    // Counted once per game by its id, so the callback doesn't matter.
  }, [outcome])

  const missed = game.results.filter((r) => !r.correct).map((r) => r.code)
  const title = !rival
    ? t.versus.offline
    : outcome === 'win'
      ? t.versus.win
      : outcome === 'loss'
        ? t.versus.loss(rival.name)
        : outcome === 'draw'
          ? t.versus.draw
          : rival.left
            ? t.versus.left(rival.name)
            : t.versus.stillPlaying(rival.name)

  const players = [
    { key: 'me', name: t.versus.you, score: game.score, results: game.results.map((r) => r.correct) },
    ...(rival ? [{ key: 'rival', name: rival.name, score: rival.score, results: rival.results }] : []),
  ]
  // When the other player left before the end, the title says so already.
  const status =
    rival?.left && finished ? t.versus.left(rival.name) : rival?.away && !rival.left ? t.versus.away(rival.name) : null

  return (
    <section className="panel results">
      <h1 role="status">{title}</h1>
      {status && <p className="status">{status}</p>}
      <div className="duel">
        {players.map((player) => (
          <div key={player.key}>
            <p>{player.name}</p>
            <b>{formatNumber(player.score, lang)}</b>
            <p>
              {t.correctCount}: {player.results.filter(Boolean).length}/{game.deck.length}
            </p>
            <Bunting length={game.deck.length} results={player.results} />
          </div>
        ))}
      </div>
      <div className="actions">
        {finished && !rival.left && (
          <button type="button" className="primary large" disabled={versus.busy} onClick={versus.start}>
            {t.versus.rematch}
          </button>
        )}
        <button type="button" className="quiet" onClick={onLeave}>
          {t.versus.leave}
        </button>
      </div>
      {missed.length > 0 && (
        <>
          <h2>{t.missedTitle}</h2>
          <MissedList lang={lang} quiz={game.setup.quiz} codes={missed} />
        </>
      )}
    </section>
  )
}
