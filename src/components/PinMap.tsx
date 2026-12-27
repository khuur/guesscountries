import { select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomTransform } from 'd3-zoom'
import { use, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { COUNTRIES, nameOf, type Lang } from '../data/countries'
import type { Strings } from '../i18n'
import type { Region } from '../lib/setup'

export interface Pin {
  code: string
  x: number
  y: number
}

interface Props {
  t: Strings
  lang: Lang
  region: Region
  pin: Pin | null
  onPin: (pin: Pin) => void
  /** Countries already tried for this flag. */
  wrong: string[]
  /** The right country, once it is revealed. */
  answer: string | null
  missed: boolean
}

interface MapData {
  width: number
  height: number
  /** Countries outside the game, as one shape. */
  land: string
  countries: { code: string; d: string; center: number[]; size: number }[]
}

const LOADERS: Record<Region, () => Promise<{ default: MapData }>> = {
  europe: () => import('../data/maps/europe.json'),
  asia: () => import('../data/maps/asia.json'),
  all: () => import('../data/maps/all.json'),
}
const loaded: Partial<Record<Region, Promise<{ default: MapData }>>> = {}
const loadMap = (region: Region) => (loaded[region] ??= LOADERS[region]())

const MAX_ZOOM: Record<Region, number> = { europe: 14, asia: 24, all: 30 }
/** Countries smaller than this many map units get a circle, or they would be impossible to hit. */
const TINY = 9

/** Atlas colours: a number for each country, never the same as a neighbour's. */
const tints = new Map<string, number>()
for (const { code, neighbours } of [...COUNTRIES].sort((a, b) => b.neighbours.length - a.neighbours.length)) {
  const taken = neighbours.map((neighbour) => tints.get(neighbour))
  // Starting at a different colour each time uses all five about equally.
  const start = tints.size % 5
  const tint = [0, 1, 2, 3, 4].map((i) => (start + i) % 5).find((i) => !taken.includes(i))
  tints.set(code, tint ?? start)
}

export default function PinMap({ t, lang, region, pin, onPin, wrong, answer, missed }: Props) {
  const { width, height, land, countries } = use(loadMap(region)).default
  const maxZoom = MAX_ZOOM[region]
  const svg = useRef<SVGSVGElement>(null)
  const [view, setView] = useState<ZoomTransform>(zoomIdentity)
  const [pixels, setPixels] = useState(0.6)
  /** Turns screen pixels into map units, so pins and circles keep their size on every zoom level. */
  const px = 1 / (pixels * view.k)

  const behaviour = useMemo(
    () =>
      zoom<SVGSVGElement, unknown>()
        .scaleExtent([1, maxZoom])
        .extent([[0, 0], [width, height]])
        .translateExtent([[0, 0], [width, height]])
        .clickDistance(6)
        .on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => setView(event.transform)),
    [width, height, maxZoom],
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
  }, [behaviour, width, height])

  // Shows where a missed country is, then goes back to the whole map for the next flag.
  const target = answer && missed ? answer : null
  useEffect(() => {
    if (!target) return
    const element = select(svg.current!)
    const { center, size } = countries.find((c) => c.code === target)!
    const k = Math.min(maxZoom * 0.6, Math.max(1, (0.3 * width) / Math.max(size, 12)))
    behaviour.scaleTo(element, k)
    behaviour.translateTo(element, center[0]!, center[1]!)
    return () => behaviour.transform(element, zoomIdentity)
  }, [target, behaviour, countries, width])

  const dots = countries.filter(({ size }) => size < TINY && size / px < 24)

  function pointOf(event: MouseEvent): [number, number] {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    return view.invert([point.x, point.y])
  }

  function place(code: string, [x, y]: [number, number]) {
    if (answer || wrong.includes(code)) return
    onPin({ code, x, y })
  }

  /** The areas around the circles can overlap, so the nearest circle counts, not the topmost. */
  function placeOnDot(event: MouseEvent) {
    const [x, y] = pointOf(event)
    const far = ({ center }: (typeof dots)[number]) => Math.hypot(center[0]! - x, center[1]! - y)
    const nearest = dots.reduce((a, b) => (far(b) < far(a) ? b : a))
    place(nearest.code, [nearest.center[0]!, nearest.center[1]!])
  }

  function placeAtCentre(code: string) {
    const { center } = countries.find((c) => c.code === code)!
    place(code, [center[0]!, center[1]!])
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
              onClick={(event) => place(code, pointOf(event))}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                placeAtCentre(code)
              }}
            />
          ))}
          {dots.map(({ code, center }) => (
            <g key={code} className={`dot ${stateOf(code)}`} onClick={placeOnDot}>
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
        <button type="button" aria-label={t.zoomIn} disabled={view.k >= maxZoom} onClick={() => zoomBy(1.8)}>
          +
        </button>
        <button type="button" aria-label={t.zoomOut} disabled={view.k <= 1} onClick={() => zoomBy(1 / 1.8)}>
          −
        </button>
      </div>
    </div>
  )
}
