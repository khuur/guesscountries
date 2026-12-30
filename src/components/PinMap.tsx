import { select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomTransform } from 'd3-zoom'
import { memo, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { COUNTRIES, countryByCode, nameOf, type Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { regionKey, type Region } from '../lib/setup'


export interface Pin {
  code: string
  x: number
  y: number
}

interface Props {
  t: Strings
  lang: Lang
  regions: Region[]
  pin: Pin | null
  /** Left out when the map only shows where a country is. */
  onPin?: (pin: Pin) => void
  /** Countries already tried for this flag. */
  wrong: string[]
  /** The right country, once it is revealed. */
  answer: string | null
  missed: boolean
}

interface Shape {
  code: string
  d: string
  center: number[]
  size: number
  /** The country it is a part of when the territories are not in the game. */
  of?: string
}

interface MapData {
  width: number
  height: number
  maxZoom: number
  /** Countries smaller than this many map units get a circle, or they would be impossible to hit. */
  tiny: number
  /** Countries outside the game, as one shape. */
  land: string
  countries: Shape[]
}

const LOADERS = {
  europe: () => import('../data/maps/europe.json'),
  asia: () => import('../data/maps/asia.json'),
  africa: () => import('../data/maps/africa.json'),
  northAmerica: () => import('../data/maps/northAmerica.json'),
  southAmerica: () => import('../data/maps/southAmerica.json'),
  oceania: () => import('../data/maps/oceania.json'),
  'europe+asia': () => import('../data/maps/eurasia.json'),
}
const loadWorld = () => import('../data/maps/world.json')


/** One continent has its own map. Other combinations use the world map. */
const loaded = new Map<string, Promise<{ default: MapData }>>()
function loadMap(regions: Region[]): Promise<{ default: MapData }> {
  const load = LOADERS[regionKey(regions) as keyof typeof LOADERS] ?? loadWorld
  const key = load === loadWorld ? 'world' : regionKey(regions)
  if (!loaded.has(key)) loaded.set(key, load())
  return loaded.get(key)!
}

/** Atlas colours: a number for each country, never the same as a neighbour's. */
const tints = new Map<string, number>()
for (const { code, neighbours } of [...COUNTRIES].sort((a, b) => b.neighbours.length - a.neighbours.length)) {
  const taken = neighbours.map((neighbour) => tints.get(neighbour))
  // Starting at a different colour each time uses all five about equally.
  const start = tints.size % 5
  const tint = [0, 1, 2, 3, 4].map((i) => (start + i) % 5).find((i) => !taken.includes(i))
  tints.set(code, tint ?? start)
}

/** The view that shows all the given countries, with a small margin. */
function fitView(shapes: Shape[], { width, height, maxZoom }: MapData): ZoomTransform {
  const edges = (axis: 0 | 1) => [
    Math.min(...shapes.map(({ center, size }) => center[axis]! - size / 2)),
    Math.max(...shapes.map(({ center, size }) => center[axis]! + size / 2)),
  ]
  const [left, right] = edges(0) as [number, number]
  const [top, bottom] = edges(1) as [number, number]
  const k = Math.min(maxZoom / 3, 0.94 * Math.min(width / (right - left), height / (bottom - top)))
  if (k <= 1.05) return zoomIdentity
  const shift = (size: number, middle: number) => Math.min(0, Math.max(size - size * k, size / 2 - k * middle))
  return zoomIdentity.translate(shift(width, (left + right) / 2), shift(height, (top + bottom) / 2)).scale(k)
}

type Select = (code: string, event: MouseEvent | null) => void

interface CountryProps {
  code: string
  d: string
  name: string
  state: string
  onSelect: Select
}

/** Drawn again only when its own state changes, so moving the map stays smooth on phones. */
const CountryShape = memo(function CountryShape({ code, d, name, state, onSelect }: CountryProps) {
  return (
    <path
      className={`country tint-${tints.get(code)} ${state}`}
      d={d}
      role="button"
      tabIndex={0}
      aria-label={name}
      aria-pressed={state === 'picked'}
      onClick={(event) => onSelect(code, event)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onSelect(code, null)
      }}
    />
  )
})

export default function PinMap({ t, lang, regions, pin, onPin, wrong, answer, missed }: Props) {
  const data = use(loadMap(regions)).default
  const { width, height, land, maxZoom, tiny } = data
  const svg = useRef<SVGSVGElement>(null)
  const [pixels, setPixels] = useState(0.6)

  const key = regionKey(regions)
  const { shapes, others, home } = useMemo(() => {
    const inGame = ({ code }: Shape) => regions.includes(countryByCode(code).continent)
    const rest = data.countries.filter((shape) => !inGame(shape))
    const chosen = data.countries.filter(inGame).map((shape) => {
      const parts = rest.filter(({ of }) => of === shape.code).map(({ d }) => d)
      return parts.length ? { ...shape, d: shape.d + parts.join('') } : shape
    })
    return {
      shapes: chosen,
      others: rest.map(({ d }) => d).join(''),
      home: rest.length ? fitView(chosen, data) : zoomIdentity,
    }
    // The key says the same as the list, which can be a new array each time.
  }, [data, key])

  const [view, setView] = useState<ZoomTransform>(home)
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

  useLayoutEffect(() => {
    const element = svg.current!
    select(element).call(behaviour).on('dblclick.zoom', null)
    behaviour.transform(select(element), home)
    const observer = new ResizeObserver(() => {
      const box = element.getBoundingClientRect()
      // With no height for a moment every circle would become endless.
      if (box.width && box.height) setPixels(Math.min(box.width / width, box.height / height))
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      select(element).on('.zoom', null)
    }
  }, [behaviour, width, height, home])

  // Shows where a missed country is, then goes back to the whole map for the next flag.
  const target = answer && missed ? answer : null
  useEffect(() => {
    if (!target) return
    const element = select(svg.current!)
    const { center, size } = shapes.find((c) => c.code === target)!
    const k = Math.min(maxZoom * 0.6, Math.max(home.k, (0.3 * width) / Math.max(size, tiny * 1.5)))
    behaviour.scaleTo(element, k)
    behaviour.translateTo(element, center[0]!, center[1]!)
    return () => behaviour.transform(element, home)
  }, [target, behaviour, shapes, home, width, maxZoom, tiny])

  const tinyShapes = useMemo(() => {
    const list = shapes.filter(({ size }) => size < tiny)
    return list.map((shape) => {
      const away = list
        .filter((other) => other !== shape)
        .map(({ center }) => Math.hypot(center[0]! - shape.center[0]!, center[1]! - shape.center[1]!))
      return { ...shape, nearest: Math.min(Infinity, ...away) }
    })
  }, [shapes, tiny])
  // Circles get smaller where they would cover each other, for example in the Caribbean.
  const dots = tinyShapes
    .filter(({ size }) => size / px < 24)
    .map((shape) => ({ ...shape, r: Math.max(2 * px, Math.min(5 * px, shape.nearest * 0.42)) }))

  function pointOf(at: { clientX: number; clientY: number }): [number, number] {
    const point = new DOMPoint(at.clientX, at.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    return view.invert([point.x, point.y])
  }

  function place(code: string, [x, y]: [number, number]) {
    if (answer || wrong.includes(code)) return
    onPin?.({ code, x, y })
  }

  // Phone browsers move a tap to something clickable nearby, here often the next island. This is where the finger was.
  const touched = useRef<{ clientX: number; clientY: number } | null>(null)

  /** The areas around the circles can overlap, so the nearest circle counts, not the topmost. */
  function placeOnDot(event: MouseEvent) {
    const [x, y] = pointOf(touched.current ?? event)
    const far = ({ center }: Shape) => Math.hypot(center[0]! - x, center[1]! - y)
    const nearest = dots.reduce((a, b) => (far(b) < far(a) ? b : a))
    place(nearest.code, [nearest.center[0]!, nearest.center[1]!])
  }

  // The shapes keep one function for good. It always runs the newest version of this one.
  const newest = useRef<Select>(() => {})
  newest.current = (code: string, event: MouseEvent | null) => {
    const { center } = shapes.find((c) => c.code === code)!
    place(code, event ? pointOf(event) : [center[0]!, center[1]!])
  }
  const [onSelect] = useState(
    (): Select => (code, event) => newest.current(code, event),
  )

  function stateOf(code: string): string {
    if (code === answer) return 'right'
    if (wrong.includes(code)) return 'wrong'
    return code === pin?.code ? 'picked' : ''
  }

  const zoomBy = (factor: number) => behaviour.scaleBy(select(svg.current!), factor)

  return (
    <div className="map">
      <svg
        ref={svg}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={t.mapLabel}
        onPointerDownCapture={({ clientX, clientY }) => (touched.current = { clientX, clientY })}
      >
        <g transform={view.toString()}>
          <path className="land" d={land} />
          {others && <path className="land" d={others} />}
          {shapes.map(({ code, d }) => (
            <CountryShape
              key={code}
              code={code}
              d={d}
              name={nameOf(code, lang)}
              state={stateOf(code)}
              onSelect={onSelect}
            />
          ))}
          {dots.map(({ code, center, r }) => (
            <g key={code} className={`dot ${stateOf(code)}`} onClick={placeOnDot}>
              <circle className="reach" cx={center[0]} cy={center[1]} r={2.2 * r} />
              <circle cx={center[0]} cy={center[1]} r={r} />
            </g>
          ))}
          {/* Not only in colour: a tick on the right country, a cross on the wrong ones. */}
          {shapes.filter(({ code }) => code === answer || wrong.includes(code)).map(({ code, center }) => (
            <g key={code} className={`verdict ${stateOf(code)}`} transform={`translate(${center[0]} ${center[1]}) scale(${px})`}>
              <circle r="8" />
              <path d={code === answer ? 'M-3.6 .2l2.6 2.6 4.6-5.2' : 'M-3 -3l6 6M3 -3l-6 6'} />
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
