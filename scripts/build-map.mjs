// Draws the maps for "Pin on the map" from Natural Earth data (public domain).
// Run `npm run map` after changing this file. The results are committed, so the build doesn't need it.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { geoArea, geoAzimuthalEqualArea, geoConicConformal, geoContains, geoPath } from 'd3-geo'
import { feature, merge } from 'topojson-client'
import { presimplify, simplify } from 'topojson-simplify'

const world = createRequire(import.meta.url)('world-atlas/countries-50m.json')
const WIDTH = 1000

// ISO 3166-1 numeric code (used by the data) to the code used in the game.
const EUROPE = {
  '008': 'al', '020': 'ad', '040': 'at', '112': 'by', '056': 'be', '070': 'ba', '100': 'bg', 191: 'hr',
  196: 'cy', 203: 'cz', 208: 'dk', 233: 'ee', 246: 'fi', 250: 'fr', 276: 'de', 300: 'gr', 348: 'hu',
  352: 'is', 372: 'ie', 380: 'it', 428: 'lv', 438: 'li', 440: 'lt', 442: 'lu', 470: 'mt', 498: 'md',
  492: 'mc', 499: 'me', 528: 'nl', 807: 'mk', 578: 'no', 616: 'pl', 620: 'pt', 642: 'ro', 643: 'ru',
  674: 'sm', 688: 'rs', 703: 'sk', 705: 'si', 724: 'es', 752: 'se', 756: 'ch', 792: 'tr', 804: 'ua',
  826: 'gb', 336: 'va', kosovo: 'xk',
}
const ASIA = {
  '004': 'af', '051': 'am', '031': 'az', '048': 'bh', '050': 'bd', '064': 'bt', '096': 'bn', 116: 'kh',
  156: 'cn', 268: 'ge', 356: 'in', 360: 'id', 364: 'ir', 368: 'iq', 376: 'il', 392: 'jp', 400: 'jo',
  398: 'kz', 414: 'kw', 417: 'kg', 418: 'la', 422: 'lb', 458: 'my', 462: 'mv', 496: 'mn', 104: 'mm',
  524: 'np', 408: 'kp', 512: 'om', 586: 'pk', 275: 'ps', 608: 'ph', 634: 'qa', 682: 'sa', 702: 'sg',
  410: 'kr', 144: 'lk', 760: 'sy', 158: 'tw', 762: 'tj', 764: 'th', 626: 'tl', 795: 'tm', 784: 'ae',
  860: 'uz', 704: 'vn', 887: 'ye',
}

// `fit` lists places at the edges of the map. `detail` is the smallest bump that is kept.
const MAPS = {
  europe: {
    codes: EUROPE,
    projection: geoConicConformal().parallels([40, 62]).rotate([-14, 0]),
    fit: [[-24, 65], [-10, 37], [33, 34.7], [46, 40], [48, 60], [27, 71.2], [14, 35.4]],
    detail: 0.0003,
  },
  asia: {
    codes: ASIA,
    projection: geoAzimuthalEqualArea().rotate([-88, -26]),
    fit: [[34, 33], [40, 43], [42, 12], [73, -2], [97, -6], [115, -10], [139, -9], [146, 44], [88, 51]],
    detail: 0.0015,
  },
  all: {
    codes: { ...EUROPE, ...ASIA },
    projection: geoAzimuthalEqualArea().rotate([-62, -36]),
    fit: [[-24, 65], [-10, 36], [42, 11], [97, -6], [115, -10], [139, -9], [146, 44], [27, 71]],
    detail: 0.002,
  },
}

// The data shows who controls an area. The game follows internationally recognised borders,
// so Crimea is moved from Russia to Ukraine, and Northern Cyprus belongs to Cyprus.
const inWorld = (name) => {
  const found = world.objects.countries.geometries.find((g) => g.properties.name === name)
  if (!found) throw new Error(`Not in the map data: ${name}`)
  return found
}
const russia = inWorld('Russia')
const crimea = russia.arcs.filter((arcs) =>
  geoContains(feature(world, { type: 'Polygon', arcs }), [34.2, 45.2]),
)
if (crimea.length !== 1) throw new Error('Crimea is no longer a separate polygon, check the map data')
russia.arcs = russia.arcs.filter((arcs) => !crimea.includes(arcs))
inWorld('Kosovo').id = 'kosovo'

const PARTS = { 'N. Cyprus': 'cy', 'Åland': 'fi', 'Hong Kong': 'cn', 'Macao': 'cn' }
for (const name of Object.keys(PARTS)) inWorld(name)

const weighted = presimplify(world)
const round = (n) => Math.round(n * 10) / 10

for (const [name, { codes, projection, fit, detail }] of Object.entries(MAPS)) {
  const topology = simplify(weighted, detail)
  const points = { type: 'MultiPoint', coordinates: fit }
  projection.fitWidth(WIDTH - 24, points)
  const [[left, top], [, bottom]] = geoPath(projection).bounds(points)
  const [x, y] = projection.translate()
  projection.translate([x - left + 12, y - top + 12])
  const height = Math.round(bottom - top + 24)
  // The margin fills the space around the map when its box is wider or taller than the map.
  projection.clipExtent([[-450, -200], [WIDTH + 450, height + 200]])
  const path = geoPath(projection).digits(1)

  const countries = []
  const land = []
  for (const geometry of topology.objects.countries.geometries) {
    const code = codes[geometry.id]
    // Drawn together with the country it belongs to.
    if (Object.values(codes).includes(PARTS[geometry.properties.name])) continue
    if (!code) {
      const d = path(feature(topology, geometry))
      if (d) land.push(d)
      continue
    }
    const parts = topology.objects.countries.geometries.filter((g) => PARTS[g.properties.name] === code)
    if (code === 'ua') parts.push({ type: 'MultiPolygon', arcs: crimea })
    const d = path(parts.length ? merge(topology, [geometry, ...parts]) : feature(topology, geometry)) ?? ''

    // Centre and size of the largest piece in full detail, so islands far away don't shift them.
    const full = feature(world, inWorld(geometry.properties.name)).geometry
    const polygons = full.type === 'Polygon' ? [full.coordinates] : full.coordinates
    const main = polygons
      .map((coordinates) => ({ type: 'Polygon', coordinates }))
      .reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
    const [[x0, y0], [x1, y1]] = path.bounds(main)
    countries.push({ code, d, center: path.centroid(main).map(round), size: round(Math.max(x1 - x0, y1 - y0)) })
  }

  const missing = Object.values(codes).filter((code) => !countries.some((c) => c.code === code))
  if (missing.length) throw new Error(`Missing on the ${name} map: ${missing}`)

  countries.sort((a, b) => a.code.localeCompare(b.code))
  const json = JSON.stringify({ width: WIDTH, height, land: land.join(''), countries })
  writeFileSync(new URL(`../src/data/maps/${name}.json`, import.meta.url), json)
  const dots = countries.filter((c) => c.size < 9).map((c) => c.code)
  console.log(`${name}: ${countries.length} countries, height ${height}, ${Math.round(json.length / 1024)} kB, dots: ${dots}`)
}
