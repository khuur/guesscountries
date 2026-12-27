const COLOURS = ['#1463bd', '#c94f00', '#0f7a47', '#bd1f55', '#6b3fb5', '#007a87', '#8a5a00', '#44546f', '#a02b93', '#4d6b00']

/** The first letter of a player's name. The seat number at the start of the id gives each player another colour. */
export function Avatar({ id, name }: { id: string; name: string }) {
  return (
    <span className="avatar" style={{ background: COLOURS[parseInt(id, 10) % COLOURS.length] }} aria-hidden="true">
      {[...name][0]?.toUpperCase()}
    </span>
  )
}
