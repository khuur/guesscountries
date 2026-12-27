import { select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomTransform } from 'd3-zoom'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { countryByCode, nameOf, type Lang } from '../data/countries'
import europe from '../data/maps/europe.json'
import type { Strings } from '../i18n'

export interface Pin {
  code: string
  x: number
  y: number
}

interface Props {
  t: Strings
  lang: Lang
  pin: Pin | null
  onPin: (pin: Pin) => void
  /** Countries already tried for this flag. */
  wrong: string[]
  /** The right country, once it is revealed. */
  answer: string | null
  missed: boolean
}

const { width, height, land, countries } = europe
const MAX_ZOOM = 14
/** Countries smaller than this many map units get a circle, or they would be impossible to hit. */
const TINY = 9

/** Atlas colours: a number for each country, never the same as a neighbour's. */
const tints = new Map<string, number>()
for (const { code } of [...countries].sort(
  (a, b) => countryByCode(b.code).neighbours.length - countryByCode(a.code).neighbours.length,
)) {
  const taken = countryByCode(code).neighbours.map((neighbour) => tints.get(neighbour))
  // Starting at a different colour each time uses all five about equally.
  const start = tints.size % 5
  const tint = [0, 1, 2, 3, 4].map((i) => (start + i) % 5).find((i) => !taken.includes(i))
  tints.set(code, tint ?? start)
}

const tiny = countries.filter((c) => c.size < TINY)

export default function PinMap({ t, lang, pin, onPin, wrong, answer, missed }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const [view, setView] = useState<ZoomTransform>(zoomIdentity)
  const [pixels, setPixels] = useState(0.6)
  /** Turns screen pixels into map units, so pins and circles keep their size on every zoom level. */
  const px = 1 / (pixels * view.k)

  const behaviour = useMemo(
    () =>
      zoom<SVGSVGElement, unknown>()
        .scaleExtent([1, MAX_ZOOM])
        .extent([[0, 0], [width, height]])
        .translateExtent([[0, 0], [width, height]])
        .clickDistance(6)
        .on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => setView(event.transform)),
    [],
  )

  useEffect(() => {
    const element = svg.current!
    select(element).call(behaviour).on('dblclick.zoom', null)
    const observer = new ResizeObserver(() => {
      const box = element.getBoundingClientRect()
      if (box.width) setPixels(Math.min(box.width / width, box.height / height))
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      select(element).on('.zoom', null)
    }
  }, [behaviour])

  // Shows where a missed country is, then goes back to the whole map for the next flag.
  const target = answer && missed ? answer : null
  useEffect(() => {
    if (!target) return
    const element = select(svg.current!)
    const { center, size } = countries.find((c) => c.code === target)!
    const k = Math.min(8, Math.max(1, (0.3 * width) / Math.max(size, 30)))
    behaviour.scaleTo(element, k)
    behaviour.translateTo(element, center[0]!, center[1]!)
    return () => behaviour.transform(element, zoomIdentity)
  }, [target, behaviour])

  function place(code: string, event: MouseEvent) {
    if (answer || wrong.includes(code)) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    const [x, y] = view.invert([point.x, point.y])
    onPin({ code, x, y })
  }

  function placeAtCentre(code: string) {
    if (answer || wrong.includes(code)) return
    const { center } = countries.find((c) => c.code === code)!
    onPin({ code, x: center[0]!, y: center[1]! })
  }

  function stateOf(code: string): string {
    if (code === answer) return 'right'
    if (wrong.includes(code)) return 'wrong'
    return code === pin?.code ? 'picked' : ''
  }

  const zoomBy = (factor: number) => behaviour.scaleBy(select(svg.current!), factor)

  return (
    <div className="map">
      <svg ref={svg} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={t.mapLabel}>
        <g transform={view.toString()}>
          <path className="land" d={land} />
          {countries.map(({ code, d }) => (
            <path
              key={code}
              className={`country tint-${tints.get(code)} ${stateOf(code)}`}
              d={d}
              role="button"
              tabIndex={0}
              aria-label={nameOf(code, lang)}
              aria-pressed={pin?.code === code}
              onClick={(event) => place(code, event)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                placeAtCentre(code)
              }}
            />
          ))}
          {tiny
            .filter(({ size }) => size / px < 24)
            .map(({ code, center }) => (
              <g key={code} className={`dot ${stateOf(code)}`} onClick={(event) => place(code, event)}>
                <circle className="reach" cx={center[0]} cy={center[1]} r={11 * px} />
                <circle cx={center[0]} cy={center[1]} r={5 * px} />
              </g>
            ))}
          {pin && (
            <g className="pin" transform={`translate(${pin.x} ${pin.y}) scale(${px})`}>
              <path d="M0 0C-3-9-11-14-11-23a11 11 0 0 1 22 0C11-14 3-9 0 0Z" />
              <circle cy="-23" r="4" />
            </g>
          )}
        </g>
      </svg>
      <div className="zoom">
        <button type="button" aria-label={t.zoomIn} disabled={view.k >= MAX_ZOOM} onClick={() => zoomBy(1.8)}>
          +
        </button>
        <button type="button" aria-label={t.zoomOut} disabled={view.k <= 1} onClick={() => zoomBy(1 / 1.8)}>
          −
        </button>
      </div>
    </div>
  )
}
