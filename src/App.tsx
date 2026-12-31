import { RefreshCw } from 'lucide-react'
import { useEffect, useReducer, useState, type CSSProperties } from 'react'
import { Archive } from './components/Archive'
import { NewBadges } from './components/Badges'
import { BigScreen } from './components/BigScreen'
import { Invitation } from './components/Challenge'
import { CountryProvider } from './components/CountryPage'
import { AskProvider, useAsk } from './components/Dialogs'
import { DailyTicket, Practice } from './components/Extras'
import { Header, type Tab } from './components/Header'
import { Home } from './components/Home'
import { LobbyForm } from './components/LobbyForm'
import { Play } from './components/Play'
import { ReactionBubbles, ReactionMenu } from './components/Reactions'
import { Results } from './components/Results'
import { Rooms, Watch } from './components/Rooms'
import { Statistics } from './components/Statistics'
import { Study } from './components/Study'
import { Version } from './components/Version'
import { Countdown, VersusResults, WaitingRoom } from './components/VersusScreens'
import { countryByCode, type Lang } from './data/countries'
import { STRINGS, type Strings } from './i18n'
import { readChallenge, type Challenge } from './lib/challenge'
import { DAILY_SETUP, dailyDeck, dailyId, dayOf, isLate, saveDay } from './lib/daily'
import { newDeck, shuffle } from './lib/deck'
import { hasClock, reducer, START_MS } from './lib/game'
import { canLearn, dueCount, learnDeck } from './lib/learn'
import { normalizeCode } from './lib/lobby'
import { newSeed } from './lib/random'
import { bestKey, inOrder, isTogether, limitsOf, tidy, type Setup } from './lib/setup'
import {
  loadArchive,
  loadBests,
  loadDaily,
  loadLang,
  loadName,
  loadSetup,
  saveArchive,
  saveBests,
  saveDaily,
  saveLang,
  saveSetup,
} from './lib/storage'
import { useSection, useTheme } from './lib/theme'
import { useBadges } from './lib/useBadges'
import { useStats } from './lib/useStats'
import { restoreVersus, useVersus, type Versus } from './lib/useVersus'
import { useNewVersion } from './lib/version'

const savedVersus = restoreVersus()

// An invitation link looks like /?join=fox.
const address = new URLSearchParams(location.search)
const invitation = address.get('join')
// One from a friend like /?challenge=…, and the big screen has /?tv=fox, which stays, so it can be loaded again.
const received = readChallenge(location.search)
const tv = normalizeCode(address.get('tv') ?? '')
if (invitation !== null || received !== null) history.replaceState(null, '', location.pathname)

type LobbyFormState = { mode: 'host' | 'join'; code: string } | null

/** Games with friends start in the rooms. The first page has only the games alone. */
const alone = (setup: Setup): Setup => (setup.rules === 'versus' ? { ...setup, rules: 'classic' } : setup)

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang)
  return (
    <AskProvider t={STRINGS[lang]}>
      {tv ? <BigScreen t={STRINGS[lang]} lang={lang} code={tv} /> : <Game lang={lang} setLang={setLang} />}
    </AskProvider>
  )
}

/** Why the game waits before the next question, in games where everybody waits for the others. */
function holdText(t: Strings, { hold, first, room }: Versus): string | null {
  if (!hold || !room) return null
  if (hold === 'others') return isTogether(room.setup) ? t.live.waiting : t.live.cut
  if (limitsOf(room.setup).style !== 'buzzer') return t.live.next
  if (!first) return t.live.nobody
  return first === room.you ? t.live.firstYou : t.live.first(room.players.find(({ id }) => id === first)?.name ?? '?')
}

function Game({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  const ask = useAsk()
  const [tab, setTab] = useState<Tab>('play')
  const [setup, setSetup] = useState(loadSetup)
  const [bests, setBests] = useState(loadBests)
  const [game, dispatch] = useReducer(reducer, savedVersus?.game ?? null)
  const [form, setForm] = useState<LobbyFormState>(
    invitation && !savedVersus ? { mode: 'join', code: invitation } : null,
  )
  /** The code of the room being watched. */
  const [watching, setWatching] = useState<string | null>(null)
  const [studying, setStudying] = useState(false)
  const [daily, setDaily] = useState(loadDaily)
  /** The daily games of the last weeks, and whether their list is open. */
  const [archive, setArchive] = useState(loadArchive)
  const [browsing, setBrowsing] = useState(false)
  const [notice, setNotice] = useState<string | null>(received === 'broken' ? STRINGS[lang].challenge.broken : null)
  const [challenge, setChallenge] = useState<Challenge | null>(
    received === 'broken' || savedVersus ? null : received,
  )
  const appearance = useTheme()
  const { theme } = appearance
  const newVersion = useNewVersion()
  const versus = useVersus(savedVersus, game, dispatch)
  const { stats, addOutcome, reset } = useStats(game)
  const t = STRINGS[lang]

  const quiz = setup.quiz
  const visibleGame = versus.active || (!form && !studying && !browsing && !challenge && game && tab === 'play') ? game : null
  const { badges, fresh, progress, seen, reset: resetBadges } = useBadges(stats, game, daily?.run ?? 0)

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.description)
    saveLang(lang)
  }, [lang, t])
  useEffect(() => saveSetup(setup), [setup])
  useEffect(() => saveBests(bests), [bests])
  useEffect(() => saveDaily(daily), [daily])
  // After every step, so the one attempt goes on where it stopped.
  useEffect(() => {
    if (!game?.daily) return
    const { daily: day, id } = game
    setArchive((old) => ({ ...old, [day]: game }))
    if (!isLate(id)) setDaily((old) => saveDay(old, game))
  }, [game])
  useEffect(() => saveArchive(archive), [archive])

  // Each screen starts at the top, wherever the button that opened it was.
  const screenId = [
    versus.active ? `versus ${versus.room?.round}` : form ? `form ${form.mode}` : `${tab} ${watching} ${studying} ${browsing} ${!!challenge}`,
    versus.startsAt !== null,
    visibleGame && (visibleGame.phase === 'over' ? 'over' : 'play'),
  ].join()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screenId])

  // The clock runs only while a question on the screen is waiting for an answer.
  const ticking = visibleGame?.phase === 'asking' && hasClock(visibleGame.setup)
  useEffect(() => {
    if (!ticking) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      dispatch({ type: 'tick', ms: now - last })
      last = now
    }, 100)
    return () => clearInterval(id)
  }, [ticking])

  const finished = game?.phase === 'over' ? game : null
  useEffect(() => {
    if (!finished?.bestKey) return
    const { bestKey: key, score } = finished
    setBests((old) => (score > (old[key] ?? 0) ? { ...old, [key]: score } : old))
  }, [finished])

  function start(chosen: Setup, from?: Challenge) {
    const key = bestKey(chosen)
    // With the seed a friend can get the same questions.
    const seed = from?.seed ?? newSeed()
    dispatch({
      type: 'start',
      id: String(Date.now()),
      setup: chosen,
      deck: newDeck(chosen, { seed }),
      bestKey: key,
      bestBefore: bests[key] ?? 0,
      seed,
      rival: from?.rival ?? null,
    })
  }

  function practise(codes: string[], chosen: Setup, learning = false) {
    dispatch({
      type: 'start',
      id: String(Date.now()),
      // The map shows only the continents that are needed.
      setup: tidy({
        ...chosen,
        rules: 'classic',
        regions: inOrder(codes.map((code) => countryByCode(code).continent)),
      }),
      deck: shuffle(codes),
      bestKey: null,
      bestBefore: 0,
      learning,
    })
    show('play')
  }

  /** A round with what this player doesn't know yet. */
  function learn(chosen: Setup) {
    const codes = learnDeck(stats, chosen)
    if (codes.length) return practise(codes, chosen, true)
    dispatch({ type: 'quit' })
    setNotice(t.learn.none)
  }

  /** The one game of a day: from the start, from where it stopped, or its result. */
  function playDaily(day = dayOf(new Date())) {
    const id = dailyId(day, dayOf(new Date()))
    const saved = archive[day]
    // One that goes on after its day is late as well.
    if (saved) dispatch({ type: 'resume', game: saved.phase === 'over' ? saved : { ...saved, id } })
    else {
      dispatch({ type: 'start', id, setup: DAILY_SETUP, deck: dailyDeck(day), bestKey: null, bestBefore: 0, daily: day })
    }
    show('play')
  }

  /** From the first page, the end of a daily game or Me. Back goes to where it was opened. */
  function openArchive() {
    dispatch({ type: 'quit' })
    setNotice(null)
    setBrowsing(true)
  }

  /** Goes to a tab and closes whatever was open over it. */
  function show(next: Tab) {
    versus.clearError()
    setNotice(null)
    setForm(null)
    setWatching(null)
    setStudying(false)
    setBrowsing(false)
    setChallenge(null)
    setTab(next)
  }

  /** Returns false when the player decides to stay in the lobby. */
  /** `detail` says what is lost, when the player leaves in the middle of a game. */
  async function leaveVersus(detail?: string): Promise<boolean> {
    if (versus.active) {
      const others = (versus.room?.players.length ?? 0) > 1
      if (others && !(await ask(t.versus.confirmLeave, t.versus.leave, detail))) return false
      versus.leave()
    }
    return true
  }

  /** The daily game only pauses, any other game is lost, so the player says so first. */
  async function quitGame() {
    if (!game?.daily && !(await ask(t.quitAsk.title, t.quit, t.quitAsk.solo))) return
    dispatch({ type: 'quit' })
  }

  async function goHome() {
    if (!(await leaveVersus())) return
    dispatch({ type: 'quit' })
    show('play')
    window.scrollTo(0, 0)
  }

  function openForm(mode: 'host' | 'join') {
    versus.clearError()
    setForm({ mode, code: '' })
  }

  /** Straight into the room when the name is known, otherwise through the form. */
  async function joinRoom(code: string) {
    const name = loadName()
    if (!name) return setForm({ mode: 'join', code })
    // If it didn't work, the list of rooms says why.
    await versus.join(code, name)
    setWatching(null)
  }

  /** A saved room: in, if friends are already there, or opened again with the same code. */
  async function openMine(code: string) {
    const name = loadName()
    if (!name) return setForm({ mode: 'host', code })
    if ((await versus.join(code, name)) === 'missing') {
      await versus.create(code, name, tidy({ ...setup, rules: 'versus' }), { listed: false, spectators: true })
    }
    setWatching(null)
  }

  function watch(code: string) {
    versus.clearError()
    setForm(null)
    setTab('rooms')
    setWatching(code)
  }

  function versusScreen() {
    const { room } = versus
    if (!room) return versus.offline ? <p className="panel notice">{t.versus.offline}</p> : null
    if (versus.startsAt !== null) {
      return <Countdown key={room.round} t={t} at={versus.startsAt} room={room} onDone={versus.begin} />
    }
    if (!game) return <WaitingRoom t={t} lang={lang} versus={versus} room={room} onLeave={leaveVersus} />
    if (game.phase === 'over') {
      return (
        <VersusResults
          t={t}
          lang={lang}
          game={game}
          versus={versus}
          room={room}
          onOutcome={(outcome) => addOutcome(game.id, outcome)}
          onLeave={leaveVersus}
        />
      )
    }
    return (
      <Play
        t={t}
        lang={lang}
        game={game}
        dispatch={dispatch}
        onQuit={() => leaveVersus(t.quitAsk.room)}
        standings={versus.standings}
        hold={holdText(t, versus)}
      >
        <ReactionMenu t={t} onReact={versus.react} />
      </Play>
    )
  }

  function screen() {
    if (versus.active) return versusScreen()
    if (form) {
      return (
        <LobbyForm
          key={form.mode}
          t={t}
          lang={lang}
          mode={form.mode}
          code={form.code}
          setup={tidy({ ...setup, rules: 'versus' })}
          versus={versus}
          onEntered={() => {
            setForm(null)
            setWatching(null)
          }}
          onWatch={watch}
          onBack={() => setForm(null)}
        />
      )
    }
    if (challenge) {
      return (
        <Invitation
          t={t}
          lang={lang}
          challenge={challenge}
          onAccept={() => {
            start(challenge.setup, challenge)
            show('play')
          }}
          onLater={() => setChallenge(null)}
        />
      )
    }
    if (studying) {
      return (
        <Study
          t={t}
          lang={lang}
          region={setup.regions[0]!}
          side={quiz === 'capitals' ? 'capitals' : 'flags'}
          onBack={() => setStudying(false)}
        />
      )
    }
    if (browsing) {
      return (
        <Archive
          t={t}
          lang={lang}
          today={dayOf(new Date())}
          games={archive}
          onPlay={playDaily}
          onBack={() => setBrowsing(false)}
        />
      )
    }
    if (tab === 'rooms') {
      if (watching) {
        return (
          <Watch
            t={t}
            lang={lang}
            code={watching}
            busy={versus.busy}
            onJoin={() => void joinRoom(watching)}
            onBack={() => setWatching(null)}
          />
        )
      }
      return (
        <Rooms
          t={t}
          lang={lang}
          error={versus.error}
          busy={versus.busy}
          onOpen={() => openForm('host')}
          onCode={() => openForm('join')}
          onJoin={(code) => void joinRoom(code)}
          onMine={(code) => void openMine(code)}
          onWatch={watch}
        />
      )
    }
    const chosen = tidy(alone(setup))
    if (tab === 'me') {
      return (
        <Statistics
          t={t}
          lang={lang}
          stats={stats}
          bests={bests}
          badges={badges}
          progress={progress}
          setup={setup}
          onPractise={(codes, chosenQuiz) => practise(codes, { ...setup, quiz: chosenQuiz })}
          onReset={async () => {
            if (!(await ask(t.stats.confirmReset, t.stats.delete))) return
            reset()
            resetBadges()
            setBests({})
            setDaily((old) => old && { ...old, run: 0 })
          }}
          practice={
            <>
              {notice && (
                <p className="notice" role="status">
                  {notice}
                </p>
              )}
              <Practice
                t={t}
                due={canLearn(chosen) ? dueCount(stats, chosen) : 0}
                onLearn={canLearn(chosen) ? () => learn(chosen) : undefined}
                onStudy={() => {
                  setNotice(null)
                  setStudying(true)
                }}
                onArchive={openArchive}
              />
            </>
          }
        />
      )
    }
    if (!visibleGame) {
      const today = daily?.date === dayOf(new Date()) ? daily : null
      return (
        <Home
          t={t}
          lang={lang}
          setup={chosen}
          best={bests[bestKey(chosen)]}
          notice={versus.error ? t.versus.errors[versus.error] : notice}
          version={<Version t={t} lang={lang} />}
          onSetup={(next) => {
            versus.clearError()
            setNotice(null)
            setSetup(next)
          }}
          onStart={() => {
            versus.clearError()
            setSetup(chosen)
            start(chosen)
          }}
          onProfile={() => {
            show('me')
            scrollTo(0, 0)
          }}
          onRooms={() => {
            show('rooms')
            scrollTo(0, 0)
          }}
        >
          <DailyTicket
            t={t}
            lang={lang}
            today={dayOf(new Date())}
            daily={today}
            onDaily={() => playDaily()}
            onArchive={openArchive}
          />
        </Home>
      )
    }
    if (visibleGame.phase === 'over') {
      return (
        <Results
          t={t}
          lang={lang}
          game={visibleGame}
          daily={daily}
          onAgain={() =>
            visibleGame.learning
              ? learn(tidy({ ...setup, quiz: visibleGame.setup.quiz }))
              : visibleGame.bestKey
                ? start(visibleGame.setup)
                : practise(visibleGame.deck, visibleGame.setup)
          }
          onPractise={
            canLearn(visibleGame.setup) ? (codes) => practise(codes, visibleGame.setup) : undefined
          }
          onHome={() => dispatch({ type: 'quit' })}
          onArchive={openArchive}
        />
      )
    }
    return <Play t={t} lang={lang} game={visibleGame} dispatch={dispatch} onQuit={quitGame} />
  }

  // On phones the game takes the whole space above the keyboard, see "The game on phones" in styles.css.
  const playing = visibleGame !== null && visibleGame.phase !== 'over' && versus.startsAt === null
  // A game with friends looks like the same game alone, the room around it like the rooms.
  const inGame = visibleGame && (playing || !versus.active)
  useSection(inGame ? 'play' : versus.active || form ? 'rooms' : tab, theme)
  // In time attack the page warms up as the clock runs down.
  const dusk = visibleGame?.setup.rules === 'time' ? 1 - Math.min(1, visibleGame.timeLeft / START_MS) : 0

  return (
    <CountryProvider t={t} lang={lang} stats={stats}>
      <div
        className="app"
        data-playing={playing || undefined}
        style={{ '--dusk': `${Math.round(dusk * 100)}%` } as CSSProperties}
      >
        <Header
          t={t}
          lang={lang}
          tab={form || versus.active ? null : tab}
          hideTabs={versus.active}
          appearance={appearance}
          onLang={setLang}
          onHome={goHome}
          onTab={(next) => {
            // Igraj on the results of a finished game goes back to the first page.
            if (next === 'play' && game?.phase === 'over' && !versus.active) dispatch({ type: 'quit' })
            show(next)
          }}
        />
        <main>
          {/* Never in the middle of a question. In a room the reload keeps the player's seat. */}
          {newVersion && !playing && versus.startsAt === null && (
            <p className="new-version" role="status">
              <span>{t.newVersion}</span>
              <button type="button" className="primary" onClick={() => location.reload()}>
                <RefreshCw />
                {t.refresh}
              </button>
            </p>
          )}
          {versus.active && versus.offline && versus.room && (
            <p className="offline" role="status">
              {t.versus.offline}
            </p>
          )}
          {screen()}
        </main>
        {versus.active && versus.room && <ReactionBubbles t={t} players={versus.room.players} you={versus.room.you} chat={playing} />}
        {/* After the game, so nothing covers a question. */}
        <NewBadges t={t} badges={playing ? [] : fresh} onSeen={seen} />
      </div>
    </CountryProvider>
  )
}
