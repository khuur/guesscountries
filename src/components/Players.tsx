import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeftRight, Check, Crown, Ellipsis, Lightbulb, Timer, Trophy, UserMinus, X } from 'lucide-react'
import { useState } from 'react'
import type { Strings } from '../i18n'
import type { Boost } from '../lib/game'
import { TEAMS, type Player, type Room, type Team } from '../lib/lobby'
import { limitsOf } from '../lib/setup'
import type { Versus } from '../lib/useVersus'
import { Avatar } from './Avatar'
import { Choice } from './Choice'
import { useAsk } from './Dialogs'

interface Props {
  t: Strings
  versus: Versus
  room: Room
}

export const otherTeam = (team: Team): Team => (team === 0 ? 1 : 0)

/** Everybody in the room, in their teams when the next game has them. */
export function Players({ t, versus, room }: Props) {
  const [chosen, setChosen] = useState<string | null>(null)
  const teams = limitsOf(room.next).teams
  const me = room.players.find(({ id }) => id === room.you)
  const row = (player: Player) => (
    <PlayerRow key={player.id} t={t} room={room} player={player} onOptions={versus.leading ? setChosen : undefined} />
  )
  return (
    <>
      {teams ? (
        <div className="teams">
          {TEAMS.map((team) => {
            const members = room.players.filter((player) => player.team === team)
            return (
              <div key={team} className={`team team-${team}`}>
                <h3>{t.teams.names[team]}</h3>
                {members.length ? <ul className="players">{members.map(row)}</ul> : <p>{t.teams.empty}</p>}
                {me && me.team !== team && (
                  <button type="button" className="secondary" onClick={() => versus.setTeam(me.id, team)}>
                    <ArrowLeftRight />
                    {t.teams.join}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <ul className="players">{room.players.map(row)}</ul>
      )}
      <PlayerDialog
        t={t}
        versus={versus}
        room={room}
        // Gone from the room, or no longer up to this player to decide.
        player={(versus.leading && room.players.find(({ id }) => id === chosen)) || null}
        onClose={() => setChosen(null)}
      />
    </>
  )
}

interface RowProps {
  t: Strings
  room: Room
  player: Player
  onOptions?: (id: string) => void
}

function PlayerRow({ t, room, player: { id, name, away, ready, boost }, onOptions }: RowProps) {
  return (
    <li className={away ? 'away' : undefined}>
      <Avatar id={id} name={name} />
      <b>{name}</b>
      {id === room.you && <span> {t.versus.you}</span>}
      {id === room.leader && <span> {t.versus.chooses}</span>}
      {id !== room.leader && ready && (
        <span className="ready">
          <Check /> {t.versus.readyMark}
        </span>
      )}
      {boost && (
        <span className="boost">
          {boost === 'hint' ? <Lightbulb /> : <Timer />} {t.player[boost]}
        </span>
      )}
      {away && <span> {t.versus.awayMark}</span>}
      {onOptions && (
        <button type="button" className="icon-button" aria-label={t.player.options(name)} onClick={() => onOptions(id)}>
          <Ellipsis />
        </button>
      )}
    </li>
  )
}

/** What the leader can do for, or with, one player. */
function PlayerDialog({ t, versus, room, player, onClose }: Props & { player: Player | null; onClose: () => void }) {
  const ask = useAsk()
  const other = player && player.id !== room.you
  return (
    <Dialog.Root open={player !== null} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog" data-rules="versus" aria-describedby={undefined}>
          {player && (
            <>
              <Dialog.Title>{player.name}</Dialog.Title>
              <div className="fields">
                <div>
                  <Choice<Boost | 'none'>
                    label={t.player.boost}
                    value={player.boost ?? 'none'}
                    options={[
                      { value: 'none', label: t.player.none },
                      { value: 'hint', label: t.player.hint, icon: <Lightbulb /> },
                      { value: 'time', label: t.player.time, icon: <Timer /> },
                    ]}
                    onChange={(boost) => versus.setBoost(player.id, boost === 'none' ? null : boost)}
                  />
                  <p className="help">{t.player.boostHelp}</p>
                </div>
                {limitsOf(room.next).teams && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      versus.setTeam(player.id, otherTeam(player.team))
                      onClose()
                    }}
                  >
                    <ArrowLeftRight />
                    {t.teams.move(t.teams.names[otherTeam(player.team)]!)}
                  </button>
                )}
                {other && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={async () => {
                      onClose()
                      if (await ask(t.player.confirmLead(player.name), t.player.lead)) versus.handOver(player.id)
                    }}
                  >
                    <Crown />
                    {t.player.lead}
                  </button>
                )}
                {other && (
                  <button
                    type="button"
                    className="secondary danger"
                    onClick={async () => {
                      onClose()
                      if (await ask(t.player.confirmRemove(player.name), t.player.remove)) versus.remove(player.id)
                    }}
                  >
                    <UserMinus />
                    {t.player.remove}
                  </button>
                )}
              </div>
            </>
          )}
          <Dialog.Close className="icon-button close" aria-label={t.close}>
            <X />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** For example "Ana 3 : 2 Bor". Nothing before the first win. */
export function Series({ t, room }: { t: Strings; room: Room }) {
  // In a tournament only the games since it began count.
  const { cup } = room
  const [blue, orange] = cup?.teamWins ?? room.teamWins
  const all = room.players.map((player) => ({ ...player, wins: cup ? (cup.wins[player.id] ?? 0) : player.wins }))
  const players = all.some(({ wins }) => wins) ? all.sort((a, b) => b.wins - a.wins) : []
  if (!players.length && !blue && !orange) return null
  return (
    <div className="series">
      <h2>{cup ? t.cup.title(cup.target) : t.series}</h2>
      {players.length === 2 ? (
        <p className="versus-score">
          <span>{players[0]!.name}</span>
          <b>
            {players[0]!.wins} : {players[1]!.wins}
          </b>
          <span>{players[1]!.name}</span>
        </p>
      ) : (
        players.length > 0 && (
          <ul>
            {players.map(({ id, name, wins }) => (
              <li key={id}>
                <Avatar id={id} name={name} />
                <span>{name}</span>
                <b>
                  <Trophy aria-hidden="true" />
                  {wins}
                </b>
              </li>
            ))}
          </ul>
        )
      )}
      {blue + orange > 0 && (
        <p className="versus-score">
          <span>{t.teams.names[0]}</span>
          <b>
            {blue} : {orange}
          </b>
          <span>{t.teams.names[1]}</span>
        </p>
      )}
    </div>
  )
}
