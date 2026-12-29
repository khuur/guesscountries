import { Check, Swords } from 'lucide-react'
import { useState } from 'react'
import type { Lang } from '../data/countries'
import { describeSetup, formatNumber, type Strings } from '../i18n'
import { challengeLink, type Challenge } from '../lib/challenge'
import type { Game } from '../lib/game'
import { MAX_NAME } from '../lib/lobby'
import { loadName, saveName } from '../lib/storage'
import { Avatar } from './Avatar'
import { HowTo } from './HowTo'

interface InvitationProps {
  t: Strings
  lang: Lang
  challenge: Challenge
  onAccept: () => void
  onLater: () => void
}

/** What a friend sees after opening the link. */
export function Invitation({ t, lang, challenge: { setup, rival }, onAccept, onLater }: InvitationProps) {
  return (
    <section className="panel narrow challenge">
      <h1>{t.challenge.title(rival.name)}</h1>
      <p className="intro">{t.challenge.text}</p>
      <div className="ticket">
        <p>{t.challenge.beat}</p>
        <p className="big-code">{formatNumber(rival.score, lang)}</p>
        <p>
          {t.correctCount}: {rival.right}/{rival.total}
        </p>
        <p className="setup-line">
          {t.rules[setup.rules].name} · {describeSetup(t, setup)}
        </p>
      </div>
      <HowTo t={t} setup={setup} />
      <div className="actions">
        <button type="button" className="primary large" autoFocus onClick={onAccept}>
          <Swords />
          {t.challenge.accept}
        </button>
        <button type="button" className="secondary large" onClick={onLater}>
          {t.challenge.later}
        </button>
      </div>
    </section>
  )
}

interface GameProps {
  t: Strings
  lang: Lang
  game: Game
}

/** After a game against somebody's score. */
export function Duel({ t, lang, game }: GameProps) {
  const { rival, score } = game
  if (!rival) return null
  const sides = [
    { name: t.versus.you, score, right: game.results.filter(({ correct }) => correct).length },
    { name: rival.name, score: rival.score, right: rival.right },
  ]
  const text = score === rival.score ? t.challenge.draw : (score > rival.score ? t.challenge.won : t.challenge.lost)(rival.name)
  return (
    <div className="duel">
      <h2>{text}</h2>
      <ol className="ranking">
        {sides
          .sort((a, b) => b.score - a.score)
          .map(({ name, score: points, right }, i) => (
            <li key={i} className={name === t.versus.you ? 'me' : undefined}>
              <span className="place">{score === rival.score ? 1 : i + 1}</span>
              <Avatar id={String(i)} name={name} />
              <div>
                <p>
                  <b>{name}</b>
                </p>
              </div>
              <div className="points">
                <b>{formatNumber(points, lang)}</b>
                <small>{right}</small>
              </div>
            </li>
          ))}
      </ol>
    </div>
  )
}

/** The link to send, with the player's own name and score. */
export function SendChallenge({ t, lang, game }: GameProps) {
  const [name, setName] = useState(loadName)
  const [copied, setCopied] = useState(false)
  if (!game.seed || !game.bestKey) return null

  async function share() {
    const player = name.trim() || t.versus.defaultName
    saveName(name.trim())
    const link = challengeLink(game, player, location.origin)
    if (!link) return
    const text = t.challenge.message(player, formatNumber(game.score, lang), describeSetup(t, game.setup))
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url: link })
      await navigator.clipboard.writeText(`${text}\n${link}`)
      setCopied(true)
    } catch {
      // Cancelled, or not allowed.
    }
  }

  return (
    <div className="ticket send">
      <h2>
        <Swords /> {game.rival ? t.challenge.sendBack : t.challenge.send}
      </h2>
      <p>{t.challenge.help}</p>
      <div className="send-row">
        <label>
          {t.versus.name}
          <input
            type="text"
            value={name}
            maxLength={MAX_NAME}
            autoComplete="nickname"
            onChange={(event) => {
              setName(event.target.value)
              setCopied(false)
            }}
          />
        </label>
        <button type="button" className="primary" onClick={share}>
          {copied ? <Check /> : <Swords />}
          {copied ? t.challenge.copied : t.challenge.share}
        </button>
      </div>
    </div>
  )
}
