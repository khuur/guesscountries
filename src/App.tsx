import { useEffect, useReducer, useState, type CSSProperties } from 'react'
import { Capitals } from './components/Capitals'
import { Header, type Tab } from './components/Header'
import { Home, type RoundLength } from './components/Home'
import { Play } from './components/Play'
import { Results } from './components/Results'
import { COUNTRIES, type Continent, type Lang } from './data/countries'
import { STRINGS } from './i18n'
import { hasRounds, reducer, shuffle, START_MS, type Mode } from './lib/game'
import { loadBests, loadLang, saveBests, saveLang } from './lib/storage'

// The only continent for now. Once there are more, this becomes a choice on the home screen.
const CONTINENT: Continent = 'europe'
const CODES = COUNTRIES.filter((c) => c.continent === CONTINENT).map((c) => c.code)

function bestKey(mode: Mode, length: RoundLength): string {
  const key = `flags-${CONTINENT}-${mode}`
  return hasRounds(mode) ? `${key}-${length}` : key
}

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang)
  const [tab, setTab] = useState<Tab>('flags')
  const [bests, setBests] = useState(loadBests)
  const [game, dispatch] = useReducer(reducer, null)
  const t = STRINGS[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.title
    saveLang(lang)
  }, [lang, t])

  // Each screen starts at the top, wherever the button that opened it was.
  const screenId = tab === 'capitals' ? 'capitals' : !game ? 'home' : game.phase === 'over' ? 'over' : 'play'
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screenId])

  // The clock runs only while a flag is waiting for an answer.
  const ticking = tab === 'flags' && game?.mode === 'time' && game.phase === 'asking'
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
  useEffect(() => saveBests(bests), [bests])

  function start(mode: Mode, length: RoundLength) {
    const key = bestKey(mode, length)
    const deck = shuffle(CODES)
    dispatch({
      type: 'start',
      mode,
      deck: hasRounds(mode) && length !== 'all' ? deck.slice(0, length) : deck,
      bestKey: key,
      bestBefore: bests[key] ?? 0,
    })
  }

  function practise(codes: string[]) {
    const mode = game?.mode === 'map' ? 'map' : 'classic'
    dispatch({ type: 'start', mode, deck: shuffle(codes), bestKey: null, bestBefore: 0 })
  }

  function screen() {
    if (tab === 'capitals') return <Capitals t={t} onFlags={() => setTab('flags')} />
    if (!game) {
      return (
        <Home t={t} lang={lang} codes={CODES} best={(mode, length) => bests[bestKey(mode, length)]} onStart={start} />
      )
    }
    if (game.phase === 'over') {
      return (
        <Results
          t={t}
          lang={lang}
          game={game}
          onAgain={() => {
            if (!game.bestKey) return practise(game.deck)
            const length = game.bestKey.split('-').at(-1)
            start(game.mode, length === '10' ? 10 : length === '20' ? 20 : 'all')
          }}
          onPractise={practise}
          onHome={() => dispatch({ type: 'quit' })}
        />
      )
    }
    return <Play t={t} lang={lang} game={game} dispatch={dispatch} />
  }

  // In time attack the sky turns to sunset as the clock runs down.
  const dusk = game?.mode === 'time' && tab === 'flags' ? 1 - Math.min(1, game.timeLeft / START_MS) : 0

  return (
    <div className="app" data-mode={tab === 'flags' ? game?.mode : undefined} style={{ '--dusk': `${Math.round(dusk * 100)}%` } as CSSProperties}>
      <Header t={t} lang={lang} tab={tab} onLang={setLang} onTab={setTab} />
      <main>{screen()}</main>
    </div>
  )
}
