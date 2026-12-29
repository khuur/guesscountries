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
