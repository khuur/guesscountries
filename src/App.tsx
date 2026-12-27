import { useEffect, useReducer, useState, type CSSProperties } from 'react'
import { AskProvider, useAsk } from './components/Dialogs'
import { Header, type Tab } from './components/Header'
import { Home } from './components/Home'
import { LobbyForm } from './components/LobbyForm'
import { Play } from './components/Play'
import { Results } from './components/Results'
import { Rooms, Watch } from './components/Rooms'
import { Statistics } from './components/Statistics'
import { Countdown, VersusResults, WaitingRoom } from './components/VersusScreens'
import { countryByCode, type Lang } from './data/countries'
import { STRINGS } from './i18n'
import { newDeck, shuffle } from './lib/deck'
import { hasClock, reducer, START_MS } from './lib/game'
import { bestKey, inOrder, type Setup } from './lib/setup'
import { loadBests, loadLang, loadName, loadSetup, saveBests, saveLang, saveSetup } from './lib/storage'
import { useStats } from './lib/useStats'
import { restoreVersus, useVersus } from './lib/useVersus'

const savedVersus = restoreVersus()

// An invitation link looks like /?join=fox.
const invitation = new URLSearchParams(location.search).get('join')
if (invitation !== null) history.replaceState(null, '', location.pathname)

type LobbyFormState = { mode: 'host' | 'join'; code: string } | null

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang)
  return (
    <AskProvider t={STRINGS[lang]}>
      <Game lang={lang} setLang={setLang} />
    </AskProvider>
  )
}

function Game({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  const ask = useAsk()
  const [tab, setTab] = useState<Tab>('flags')
  const [setup, setSetup] = useState(loadSetup)
  const [bests, setBests] = useState(loadBests)
  const [game, dispatch] = useReducer(reducer, savedVersus?.game ?? null)
  const [form, setForm] = useState<LobbyFormState>(
    invitation && !savedVersus ? { mode: 'join', code: invitation } : null,
  )
  /** The code of the room being watched. */
  const [watching, setWatching] = useState<string | null>(null)
  const versus = useVersus(savedVersus, game, dispatch)
  const { stats, addOutcome, reset } = useStats(game)
  const t = STRINGS[lang]

  const quiz = tab === 'stats' || tab === 'rooms' ? setup.quiz : tab
  const visibleGame = versus.active || (!form && game?.setup.quiz === tab) ? game : null

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.title
    saveLang(lang)
  }, [lang, t])
  useEffect(() => saveSetup(setup), [setup])
  useEffect(() => saveBests(bests), [bests])

  // Each screen starts at the top, wherever the button that opened it was.
  const screenId = [
    versus.active ? `versus ${versus.room?.round}` : form ? `form ${form.mode}` : `${tab} ${watching}`,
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

  function start(chosen: Setup) {
    const key = bestKey(chosen)
    dispatch({
      type: 'start',
      id: String(Date.now()),
      setup: chosen,
      deck: newDeck(chosen),
      bestKey: key,
      bestBefore: bests[key] ?? 0,
    })
  }

  function practise(codes: string[], chosen: Setup) {
    dispatch({
      type: 'start',
      id: String(Date.now()),
      // The map shows only the continents that are needed.
      setup: { ...chosen, rules: 'classic', regions: inOrder(codes.map((code) => countryByCode(code).continent)) },
      deck: shuffle(codes),
      bestKey: null,
      bestBefore: 0,
    })
    setForm(null)
    setTab(chosen.quiz)
  }

  /** Returns false when the player decides to stay in the lobby. */
  async function leaveVersus(): Promise<boolean> {
    if (versus.active) {
      const others = (versus.room?.players.length ?? 0) > 1
      if (others && !(await ask(t.versus.confirmLeave, t.versus.leave))) return false
      versus.leave()
    }
    return true
  }

  async function goHome() {
    if (!(await leaveVersus())) return
    dispatch({ type: 'quit' })
    setForm(null)
    setWatching(null)
    setTab('flags')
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
    return <Play t={t} lang={lang} game={game} dispatch={dispatch} onQuit={leaveVersus} standings={versus.standings} />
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
          setup={{ ...setup, rules: 'versus' }}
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
          error={versus.error}
          busy={versus.busy}
          onOpen={() => openForm('host')}
          onCode={() => openForm('join')}
          onJoin={(code) => void joinRoom(code)}
          onWatch={watch}
        />
      )
    }
    if (tab === 'stats') {
      return (
        <Statistics
          t={t}
          lang={lang}
          stats={stats}
          bests={bests}
          setup={setup}
          onPractise={(codes, chosenQuiz) => practise(codes, { ...setup, quiz: chosenQuiz })}
          onReset={async () => {
            if (!(await ask(t.stats.confirmReset, t.stats.delete))) return
            reset()
            setBests({})
          }}
        />
      )
    }
    if (!visibleGame) {
      const chosen: Setup = { ...setup, quiz }
      return (
        <Home
          t={t}
          lang={lang}
          setup={chosen}
          best={bests[bestKey(chosen)]}
          notice={versus.error && t.versus.errors[versus.error]}
          onSetup={(next) => {
            versus.clearError()
            setSetup(next)
          }}
          onStart={() => {
            versus.clearError()
            setSetup(chosen)
            if (setup.rules === 'versus') setForm({ mode: 'host', code: '' })
            else start(chosen)
          }}
          onRooms={() => {
            versus.clearError()
            setTab('rooms')
          }}
        />
      )
    }
    if (visibleGame.phase === 'over') {
      return (
        <Results
          t={t}
          lang={lang}
          game={visibleGame}
          onAgain={() =>
            visibleGame.bestKey ? start(visibleGame.setup) : practise(visibleGame.deck, visibleGame.setup)
          }
          onPractise={(codes) => practise(codes, visibleGame.setup)}
          onHome={() => dispatch({ type: 'quit' })}
        />
      )
    }
    return <Play t={t} lang={lang} game={visibleGame} dispatch={dispatch} onQuit={() => dispatch({ type: 'quit' })} />
  }

  // On phones the game takes the whole space above the keyboard, see "The game on phones" in styles.css.
  const playing = visibleGame !== null && visibleGame.phase !== 'over' && versus.startsAt === null
  const rules = versus.active || form || tab === 'rooms' ? 'versus' : visibleGame ? visibleGame.setup.rules : tab !== 'stats' && setup.rules
  // In time attack the sky turns to sunset as the clock runs down.
  const dusk = visibleGame?.setup.rules === 'time' ? 1 - Math.min(1, visibleGame.timeLeft / START_MS) : 0

  return (
    <div
      className="app"
      data-rules={rules || undefined}
      data-playing={playing || undefined}
      style={{ '--dusk': `${Math.round(dusk * 100)}%` } as CSSProperties}
    >
      <Header
        t={t}
        lang={lang}
        tab={form || versus.active ? null : tab}
        hideTabs={versus.active}
        onLang={setLang}
        onHome={goHome}
        onTab={(next) => {
          versus.clearError()
          setForm(null)
          setWatching(null)
          setTab(next)
        }}
      />
      <main>
        {versus.active && versus.offline && versus.room && (
          <p className="offline" role="status">
            {t.versus.offline}
          </p>
        )}
        {screen()}
      </main>
    </div>
  )
}
