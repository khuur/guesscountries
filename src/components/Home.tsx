import { useMemo, type ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import { MORE_QUIZZES, regionKey, withQuiz, type Quiz, type Setup } from '../lib/setup'
import { GameOptions, useHowTo } from './GameOptions'
import { QUIZ_ICONS } from './Icon'
import { Flag } from './Flag'
import { Hills, Passport, PixelArrow, PixelMap } from './Pixel'
import { WavingFlag } from './WavingFlag'

interface Props {
  t: Strings
  lang: Lang
  /** Always flags or capitals: the other games have a page of their own. */
  setup: Setup
  best: number | undefined
  notice: string | null
  /** The daily challenge, right under the hills. */
  children: ReactNode
  /** Which version is open, in the corner at the bottom. */
  version: ReactNode
  onSetup: (setup: Setup) => void
  onStart: () => void
  /** To the profile, from the banner at the bottom. */
  onProfile: () => void
  /** To the rooms, from the banner next to it. */
  onRooms: () => void
}

export function Home({ t, lang, setup, best, notice, children, version, onSetup, onStart, onProfile, onRooms }: Props) {
  // The flags change only when the chosen continents do.
  const flags = useMemo(() => newDeck(setup).slice(0, 3), [setup.quiz, regionKey(setup.regions)])
  const howTo = useHowTo(t, setup, onStart)
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-art" aria-hidden="true">
          <PixelMap />
          <Masts codes={flags} />
        </div>
        <div className="hero-text">
          <h1>{t.homeTitle[setup.quiz]}</h1>
          <button type="button" className="text-link" onClick={howTo.open}>
            {t.howTo.title}
          </button>
        </div>
        <Hills />
      </section>
      <div className="home-body">
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {children}
        <QuizStamps t={t} setup={setup} onSetup={onSetup} />
        <GameOptions t={t} lang={lang} setup={setup} best={best} onSetup={onSetup} onStart={onStart} />
        <div className="banners">
          <Banner className="profile" art={<AlbumArt />} onClick={onProfile}>
            {t.tabs.me}
          </Banner>
          <Banner
            className="friends"
            art={
              <>
                <Passport />
                <Passport />
              </>
            }
            onClick={onRooms}
          >
            {t.rules.versus.name}
          </Banner>
        </div>
        {version}
      </div>
      {howTo.dialog}
    </div>
  )
}

/** Every game as a postage stamp: flags and capitals big, the others smaller right under them. */
function QuizStamps({ t, setup, onSetup }: { t: Strings; setup: Setup; onSetup: (setup: Setup) => void }) {
  const stamp = (quiz: Quiz) => {
    const Icon = QUIZ_ICONS[quiz]
    return (
      <li key={quiz}>
        <button
          type="button"
          className="stamp"
          aria-pressed={setup.quiz === quiz}
          title={t.quiz[quiz].text}
          onClick={() => onSetup(withQuiz(setup, quiz))}
        >
          <Icon />
          <span>{t.quiz[quiz].name}</span>
        </button>
      </li>
    )
  }
  return (
    <div className="quiz-pick field">
      <h2 id="quiz-title">{t.chooseQuiz}</h2>
      <ul className="stamps main" aria-labelledby="quiz-title">
        {(['flags', 'capitals'] as const).map(stamp)}
      </ul>
      <ul className="stamps" aria-label={t.tabs.more}>
        {MORE_QUIZZES.map(stamp)}
      </ul>
    </div>
  )
}

/** A way to another page at the bottom of the first one: two postcards with a band across. */
function Banner({
  codes,
  art,
  className = '',
  children,
  onClick,
}: {
  /** Two flags, each on a postcard with the map, unless there is a drawing instead. */
  codes?: [string, string]
  art?: ReactNode
  className?: string
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button type="button" className={`more-banner ${className}`} onClick={onClick}>
      {art}
      {codes?.map((code, i) => (
        <span key={code} className={`postcard ${i ? 'second' : 'first'}`} aria-hidden="true">
          <PixelMap />
          <span className="postcard-stamp">
            <Flag code={code} />
          </span>
        </span>
      ))}
      <span className="more-band">
        {children}
        <PixelArrow />
      </span>
    </button>
  )
}

/** Up to three flags on their poles behind the hills, waving a little and bobbing in turn: the first is the big one in the middle. */
function Masts({ codes }: { codes: string[] }) {
  const places = ['main', 'left', 'right']
  return (
    <>
      {codes.slice(0, 3).map((code, i) => (
        <div key={places[i]} className={`mast ${places[i]}`}>
          <WavingFlag key={code} code={code} moving />
        </div>
      ))}
    </>
  )
}

/** A medal of pixels on its ribbon. */
function Medal({ kind }: { kind: 'gold' | 'silver' | 'bronze' }) {
  return (
    <svg className={`album-medal ${kind}`} viewBox="0 0 20 28" shapeRendering="crispEdges">
      <path className="ribbon-a" d="M4 0h5v10H4z" />
      <path className="ribbon-b" d="M11 0h5v10h-5z" />
      <path className="medal" d="M7 10h6v2h2v2h2v6h-2v2h-2v2H7v-2H5v-2H3v-6h2v-2h2z" />
      <path className="shine" d="M8 14h2v2H8zM7 16h2v2H7z" />
    </svg>
  )
}

/** The profile: how the games went, as bars that grow, and what was won, as a cup and medals. */
function AlbumArt() {
  return (
    <span className="album-art" aria-hidden="true">
      <svg className="profile-chart" viewBox="0 0 120 42" shapeRendering="crispEdges">
        <rect className="card" width="120" height="42" />
        <path className="axis" d="M10 36h100" />
        {[8, 12, 10, 16, 14, 20, 26].map((height, i) => (
          <rect key={i} className={i === 6 ? 'bar best' : 'bar'} x={14 + i * 13} y={35 - height} width="9" height={height} />
        ))}
      </svg>
      <span className="profile-prizes">
        <Medal kind="silver" />
        <svg className="profile-cup" viewBox="0 0 24 26" shapeRendering="crispEdges">
          <path className="medal" d="M4 0h16v2h4v6h-2v2h-2v2h-2v2h-2v4h3v2h3v4H2v-4h3v-2h3v-4H6v-2H4v-2H2V8H0V2h4zM2 4v3h2V4zm18 0v3h2V4z" />
          <path className="shine" d="M7 3h2v5H7z" />
        </svg>
        <Medal kind="gold" />
        <Medal kind="bronze" />
      </span>
    </span>
  )
}
