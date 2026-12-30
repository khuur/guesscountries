import type { ComponentProps } from 'react'
import logo from '../assets/logo.svg?raw'
import map from '../assets/pixel-map.svg?raw'
import globe from '../assets/trip-globe.svg?raw'

/**
 * Drawings from the design, put into the page as they are, so that styles.css can colour them for light and dark.
 * Their parts have classes instead of colours.
 */
function Art({ svg, className }: { svg: string; className: string }) {
  return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
}

export const Logo = () => <Art svg={logo} className="logo" />

/** The world in big pixels, with a flight from Europe to Japan. */
export const PixelMap = () => <Art svg={map} className="pixel-map" />

/** Three bands of hills, each one a step lower. The last one has the colour of the page below. */
export function Hills({ className = '' }: { className?: string }) {
  return (
    <div className={`hills ${className}`} aria-hidden="true">
      <i className="hill-back" />
      <i className="hill-front" />
      <i className="hill-ground" />
    </div>
  )
}

/** An arrow made of squares, as on the tickets. */
export function PixelArrow() {
  return (
    <svg className="pixel-arrow" viewBox="0 0 22 20" aria-hidden="true">
      <path d="M0 8h18v4H0zM10 0h4v4h-4zM14 4h4v4h-4zM18 8h4v4h-4zM14 12h4v4h-4zM10 16h4v4h-4z" />
    </svg>
  )
}

/** The button for what the player does next: a ticket with a torn-off end and an arrow on it. */
export function TicketButton({ children, className = '', type = 'button', ...rest }: ComponentProps<'button'>) {
  return (
    <button type={type} className={`ticket-button ${className}`} {...rest}>
      <span>{children}</span>
      <i className="perforation" />
      <PixelArrow />
    </button>
  )
}

/** The small arrow down of a list that opens. */
export function PixelChevron() {
  return (
    <svg className="pixel-chevron" viewBox="0 0 21 12" aria-hidden="true">
      <path d="M0 0h3v3H0zM3 3h3v3H3zM6 6h3v3H6zM9 9h3v3H9zM12 6h3v3h-3zM15 3h3v3h-3zM18 0h3v3h-3z" />
    </svg>
  )
}

/** An open passport with a photo on the left page and a few stamps on the right, for games with friends. */
export function Passport() {
  return (
    <svg className="passport" viewBox="0 0 240 120" aria-hidden="true">
      <rect className="cover" x="0" y="4" width="240" height="116" rx="5" />
      <rect className="page" x="5" y="0" width="114" height="113" rx="2" />
      <rect className="page" x="121" y="0" width="114" height="113" rx="2" />
      <rect className="fold" x="118" y="0" width="4" height="113" />
      <rect className="photo" x="16" y="14" width="36" height="44" />
      <circle className="face" cx="34" cy="31" r="8" />
      <path className="face" d="M20 58c2-10 8-14 14-14s12 4 14 14z" />
      <rect className="line" x="60" y="18" width="48" height="4" />
      <rect className="line" x="60" y="30" width="38" height="4" />
      <rect className="line" x="60" y="42" width="44" height="4" />
      <rect className="line" x="16" y="72" width="92" height="4" />
      <rect className="line" x="16" y="84" width="76" height="4" />
      <path className="code" d="M16 98h92" />
      <g className="seal good" transform="rotate(-14 158 38)">
        <circle cx="158" cy="38" r="21" />
        <circle className="dashed" cx="158" cy="38" r="15" />
        <path d="M150 38l6 6 10-12" />
      </g>
      <g className="seal coral" transform="rotate(8 200 72)">
        <rect x="178" y="58" width="44" height="28" rx="3" />
        <path d="M186 68h28M186 76h18" />
      </g>
      <g className="seal violet" transform="rotate(-6 150 92)">
        <circle cx="150" cy="92" r="13" />
        <path d="M143 92h14M150 85v14" />
      </g>
    </svg>
  )
}

/** A round green postmark that lands on what is done, with the day under the word. */
/** The lines of a globe, faint in the sky of the game. */
export function Globe() {
  // The layer ends where the sky ends, so the globe never reaches the ground.
  return (
    <div className="globe-layer" aria-hidden="true">
      <div className="globe" dangerouslySetInnerHTML={{ __html: globe }} />
    </div>
  )
}

const PLANE =
  'M107 23H109L114 15H119.5C120.33 15 121 14.33 121 13.5C121 12.67 120.33 12 119.5 12H114L109 4H107L109.5 12L104 12L102.5 10H101L102 13.5L101 17H102.5L104 15L109.5 15L107 23Z'

/** How far the round has come: a plane on a dotted line, with the end of the trip at the right. */
export function FlightPath({ part, label }: { part: number; label: string }) {
  // The plane flies in front of the line it has made, and stops before the end.
  const end = 2 + 304 * Math.min(1, Math.max(0, part))
  return (
    <svg className="flight-path" viewBox="0 0 342 28" role="img" aria-label={label}>
      <path className="flight-way" d="M2 14H336" />
      <path className="flight-done" d="M2 14H336" pathLength={334} style={{ strokeDasharray: `${end - 2} 400` }} />
      <path className="flight-plane" d={PLANE} style={{ transform: `translateX(${end - 99}px)` }} />
      <circle className="flight-end" cx="336" cy="14" r="5" />
    </svg>
  )
}

/** A winding road with a dashed middle line, far away in the sky. */
export function Road() {
  const way = 'M-40 250C120 170 260 290 420 220S700 90 880 150 1180 230 1480 120'
  return (
    <svg className="road" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="road-edge" d={way} />
      <path className="road-top" d={way} />
      <path className="road-line" d={way} />
    </svg>
  )
}

/** One little flag for each try, the used ones without colour. */
export function TryFlags({ left, all }: { left: number; all: number }) {
  return (
    <span className="try-flags" aria-hidden="true">
      {Array.from({ length: all }, (_, i) => (
        <svg key={i} viewBox="0 0 22 24" className={i < left ? undefined : 'used'}>
          <path className="pole" d="M0 0h4v24H0z" />
          <path className="cloth" d="M4 1h18v14H4z" />
        </svg>
      ))}
    </span>
  )
}

export function Postmark({ label, date }: { label: string; date: string }) {
  return (
    <span className="postmark" aria-hidden="true">
      <b>{label}</b>
      <small>✓ {date}</small>
    </span>
  )
}
