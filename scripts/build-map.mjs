// Draws the map for "Pin on the map" from Natural Earth data (public domain).
// Run `npm run map` after changing this file. The result is committed, so the build doesn't need it.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { geoArea, geoConicConformal, geoContains, geoPath } from 'd3-geo'
import { feature, merge } from 'topojson-client'

const world = createRequire(import.meta.url)('world-atlas/countries-50m.json')

const WIDTH = 1000
const HEIGHT = 940

// ISO 3166-1 numeric code (used by the data) to the code used in the game.
const EUROPE = {
  '008': 'al', '020': 'ad', '040': 'at', '112': 'by', '056': 'be', '070': 'ba', '100': 'bg', 191: 'hr',
  196: 'cy', 203: 'cz', 208: 'dk', 233: 'ee', 246: 'fi', 250: 'fr', 276: 'de', 300: 'gr', 348: 'hu',
  352: 'is', 372: 'ie', 380: 'it', 428: 'lv', 438: 'li', 440: 'lt', 442: 'lu', 470: 'mt', 498: 'md',
  492: 'mc', 499: 'me', 528: 'nl', 807: 'mk', 578: 'no', 616: 'pl', 620: 'pt', 642: 'ro', 643: 'ru',
  674: 'sm', 688: 'rs', 703: 'sk', 705: 'si', 724: 'es', 752: 'se', 756: 'ch', 792: 'tr', 804: 'ua',
  826: 'gb', 336: 'va',
}

const geometries = world.objects.countries.geometries
const byName = (name) => {
  const found = geometries.find((g) => g.properties.name === name)
  if (!found) throw new Error(`Not in the map data: ${name}`)
  return found
}

// The data shows who controls an area. The game follows internationally recognised borders,
// so Crimea is moved from Russia to Ukraine, and Northern Cyprus belongs to Cyprus.
const russia = byName('Russia')
const crimea = russia.arcs.filter((arcs) =>
  geoContains(feature(world, { type: 'Polygon', arcs }), [34.2, 45.2]),
)
if (crimea.length !== 1) throw new Error('Crimea is no longer a separate polygon, check the map data')
russia.arcs = russia.arcs.filter((arcs) => !crimea.includes(arcs))

const extra = {
  ua: [{ type: 'MultiPolygon', arcs: crimea }],
  cy: [byName('N. Cyprus')],
  fi: [byName('Åland')],
}
const absorbed = new Set([byName('N. Cyprus'), byName('Åland')])

const projection = geoConicConformal()
  .parallels([40, 62])
  .rotate([-14, 0])
  .fitExtent(
    [[12, 12], [WIDTH - 12, HEIGHT - 12]],
    { type: 'MultiPoint', coordinates: [[-24, 65], [-10, 37], [33, 34.7], [46, 40], [48, 60], [27, 71.2], [14, 35.4]] },
  )
  .clipExtent([[-450, -150], [WIDTH + 450, HEIGHT + 150]])
// The margin fills the space around the map when its box is wider or taller than the map.
const path = geoPath(projection).digits(1)

const countries = []
const land = []
for (const geometry of geometries) {
  if (absorbed.has(geometry)) continue
  const code = geometry.properties.name === 'Kosovo' ? 'xk' : EUROPE[geometry.id]
  const shape = code && extra[code] ? merge(world, [geometry, ...extra[code]]) : feature(world, geometry)
  const d = path(shape)
  if (!d) continue
  if (!code) {
    land.push(d)
    continue
  }
  // Centre and size of the largest piece, so islands far away don't shift them.
  const g = shape.geometry ?? shape
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  const main = polygons
    .map((coordinates) => ({ type: 'Polygon', coordinates }))
    .reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
  const [[x0, y0], [x1, y1]] = path.bounds(main)
  const round = (n) => Math.round(n * 10) / 10
  countries.push({ code, d, center: path.centroid(main).map(round), size: round(Math.max(x1 - x0, y1 - y0)) })
}

const missing = [...Object.values(EUROPE), 'xk'].filter((code) => !countries.some((c) => c.code === code))
if (missing.length) throw new Error(`Missing on the map: ${missing}`)

countries.sort((a, b) => a.code.localeCompare(b.code))
const json = JSON.stringify({ width: WIDTH, height: HEIGHT, land: land.join(''), countries })
writeFileSync(new URL('../src/data/maps/europe.json', import.meta.url), json)
console.log(`${countries.length} countries, ${Math.round(json.length / 1024)} kB`)
console.log(countries.filter((c) => c.size < 14).map((c) => `${c.code} ${c.size}`).join(', '))
