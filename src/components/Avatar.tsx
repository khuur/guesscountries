const COLOURS = ['#2f5f9e', '#b5520f', '#1c7a4a', '#a8324f', '#69508f', '#1b7078', '#7d5a12', '#555c56', '#8c3f7e', '#586b1a']

/** The first letter of a player's name. The seat number at the start of the id gives each player another colour. */
export function Avatar({ id, name }: { id: string; name: string }) {
  return (
    <span className="avatar" style={{ background: COLOURS[parseInt(id, 10) % COLOURS.length] }} aria-hidden="true">
      {[...name][0]?.toUpperCase()}
    </span>
  )
}
