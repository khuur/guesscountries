import { Lightbulb, LightbulbOff, Smartphone, Tv, UserRound, Users } from 'lucide-react'
import { describeRegions, type Strings } from '../i18n'
import {
  ANSWERS,
  canPin,
  CUPS,
  hasRounds,
  isKnockout,
  isTapping,
  isWorld,
  LENGTHS,
  limitsOf,
  QUIZZES,
  regionsFor,
  SECONDS,
  STYLES,
  tidy,
  toggleRegion,
  TRY_COUNTS,
  wholeWorld,
  withQuiz,
  type Answer,
  type Cup,
  type Length,
  type Quiz,
  type Seconds,
  type Setup,
  type Style,
  type Tries,
} from '../lib/setup'
import { Choice } from './Choice'
import { Fold } from './Fold'
import { Tick } from './Tick'

interface Props {
  t: Strings
  setup: Setup
  /** In a room there are no tabs to choose what to guess, and the leader also decides about the rules. */
  inRoom?: boolean
  /** Left out for those who may only look. */
  onSetup?: (setup: Setup) => void
}

export function SetupFields({ t, setup, inRoom, onSetup }: Props) {
  const { quiz, regions } = setup
  const { seconds, hints, tries, teams, style, cup, screen } = limitsOf(setup)
  const world = isWorld(regions)
  const change = onSetup && ((part: Partial<Setup>) => onSetup(tidy({ ...setup, ...part })))
  return (
    <>
      {inRoom && (
        <Choice<Quiz>
          folded
          label={t.game}
          wrap
          value={quiz}
          options={QUIZZES.map((value) => ({ value, label: t.quiz[value].name }))}
          onChange={onSetup && ((next) => onSetup(withQuiz(setup, next)))}
        />
      )}
      <Fold phoneOnly label={t.where} value={describeRegions(t, regions)}>
        <div className="field">
          <h2>
            {t.where} {onSetup && <small>{t.whereHelp}</small>}
          </h2>
          <div className="chips" role="group" aria-label={t.where}>
            <button
              type="button"
              aria-pressed={world}
              disabled={!change}
              onClick={() => change?.({ regions: wholeWorld(regions) })}
            >
              <Tick on={world} />
              {t.world}
            </button>
            {regionsFor(quiz).map((region) => {
              const chosen = (!world || region === 'territories') && regions.includes(region)
              return (
                <button
                  key={region}
                  type="button"
                  aria-pressed={chosen}
                  disabled={!change}
                  onClick={() => change?.({ regions: toggleRegion(regions, region) })}
                >
                  <Tick on={chosen} />
                  {t.region[region]}
                </button>
              )
            })}
          </div>
        </div>
      </Fold>
      {canPin(quiz) && (
        <Choice<Answer>
          folded
          label={t.how}
          value={setup.answer}
          options={ANSWERS.map((value) => ({ value, label: t.answer[value] }))}
          onChange={change && ((answer) => change({ answer }))}
        />
      )}
      {hasRounds(setup.rules) && !isKnockout(setup) && (
        <Choice<Length>
          folded
          label={t.length}
          value={setup.length}
          options={LENGTHS.map((value) => ({ value, label: value === 'all' ? t.all : String(value) }))}
          onChange={change && ((length) => change({ length }))}
        />
      )}
      {inRoom && (
        <>
          <div>
            <Choice<Style>
              folded
              label={t.limits.style}
              wrap
              value={style}
              options={STYLES.map((value) => ({ value, label: t.limits.styles[value] }))}
              onChange={change && ((value) => change({ style: value }))}
            />
            <p className="help">{t.limits.styleHelp[style]}</p>
          </div>
          <Choice<Seconds>
            folded
            label={t.limits.seconds}
            value={seconds}
            options={SECONDS.map((value) => ({ value, label: String(value) }))}
            onChange={change && ((value) => change({ seconds: value }))}
          />
          {!isTapping(quiz) && quiz !== 'distance' && (
            <Choice<Tries>
              folded
              label={t.limits.tries}
              value={tries}
              options={TRY_COUNTS.map((value) => ({ value, label: value === 1 ? t.limits.oneTry : t.limits.threeTries }))}
              onChange={change && ((value) => change({ tries: value }))}
            />
          )}
          {!['bigger', 'order'].includes(quiz) && (
            <Choice
              folded
              label={t.limits.hints}
              value={hints ? 'on' : 'off'}
              options={[
                { value: 'on', label: t.limits.on, icon: <Lightbulb /> },
                { value: 'off', label: t.limits.off, icon: <LightbulbOff /> },
              ]}
              onChange={change && ((value) => change({ hints: value === 'on' }))}
            />
          )}
          {style !== 'knockout' && (
            <Choice
              folded
              label={t.limits.teams}
              value={teams ? 'two' : 'solo'}
              options={[
                { value: 'solo', label: t.limits.solo, icon: <UserRound /> },
                { value: 'two', label: t.limits.two, icon: <Users /> },
              ]}
              onChange={change && ((value) => change({ teams: value === 'two' }))}
            />
          )}
          <Choice<Cup>
            folded
            label={t.limits.cup}
            wrap
            value={cup}
            options={CUPS.map((value) => ({ value, label: value ? t.limits.cupWins(value) : t.limits.noCup }))}
            onChange={change && ((value) => change({ cup: value }))}
          />
          <Choice
            folded
            label={t.limits.screen}
            value={screen ? 'on' : 'off'}
            options={[
              { value: 'off', label: t.limits.screenOff, icon: <Smartphone /> },
              { value: 'on', label: t.limits.screenOn, icon: <Tv /> },
            ]}
            onChange={change && ((value) => change({ screen: value === 'on' }))}
          />
        </>
      )}
    </>
  )
}
