import { Eye, EyeOff, Globe, Lock } from 'lucide-react'
import type { Strings } from '../i18n'
import type { RoomOptions } from '../lib/lobby'
import { Choice } from './Choice'

interface Props {
  t: Strings
  options: RoomOptions
  /** Left out for those who may only look. */
  onOptions?: (options: RoomOptions) => void
}

/** Who may come into a room, and whether others may watch. */
export function RoomFields({ t, options, onOptions }: Props) {
  const { listed, spectators } = options
  return (
    <>
      <Choice
        label={t.roomOptions.access}
        value={listed ? 'open' : 'private'}
        options={[
          { value: 'open', label: t.roomOptions.open, icon: <Globe /> },
          { value: 'private', label: t.roomOptions.private, icon: <Lock /> },
        ]}
        onChange={onOptions && ((access) => onOptions({ ...options, listed: access === 'open' }))}
      />
      <Choice
        label={t.roomOptions.spectators}
        value={spectators ? 'on' : 'off'}
        options={[
          { value: 'on', label: t.roomOptions.on, icon: <Eye /> },
          { value: 'off', label: t.roomOptions.off, icon: <EyeOff /> },
        ]}
        onChange={onOptions && ((watching) => onOptions({ ...options, spectators: watching === 'on' }))}
      />
    </>
  )
}
