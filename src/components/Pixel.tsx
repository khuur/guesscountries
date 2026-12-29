import type { ButtonHTMLAttributes } from 'react'
import logo from '../assets/logo.svg?raw'
import map from '../assets/pixel-map.svg?raw'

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
export function TicketButton({ children, className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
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
export function Postmark({ label, date }: { label: string; date: string }) {
  return (
    <span className="postmark" aria-hidden="true">
      <b>{label}</b>
      <small>✓ {date}</small>
    </span>
  )
}
