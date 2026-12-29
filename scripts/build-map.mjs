// Draws the maps for "Pin on the map" and the outlines for "Country shapes" from Natural Earth data (public domain),
// and measures where each country is for "Hot or cold".
// Run `npm run map` after changing this file. The results are committed, so the build doesn't need it.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoConicConformal, geoContains, geoDistance, geoNaturalEarth1, geoPath } from 'd3-geo'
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

const AFRICA = {
  '012': 'dz', '024': 'ao', 204: 'bj', '072': 'bw', 854: 'bf', 108: 'bi', 132: 'cv', 120: 'cm', 140: 'cf',
  148: 'td', 174: 'km', 178: 'cg', 180: 'cd', 384: 'ci', 262: 'dj', 818: 'eg', 226: 'gq', 232: 'er',
  748: 'sz', 231: 'et', 266: 'ga', 270: 'gm', 288: 'gh', 324: 'gn', 624: 'gw', 404: 'ke', 426: 'ls',
  430: 'lr', 434: 'ly', 450: 'mg', 454: 'mw', 466: 'ml', 478: 'mr', 480: 'mu', 504: 'ma', 508: 'mz',
  516: 'na', 562: 'ne', 566: 'ng', 646: 'rw', 678: 'st', 686: 'sn', 690: 'sc', 694: 'sl', 706: 'so',
  710: 'za', 728: 'ss', 729: 'sd', 834: 'tz', 768: 'tg', 788: 'tn', 800: 'ug', 894: 'zm', 716: 'zw',
}
const NORTH_AMERICA = {
  '028': 'ag', '044': 'bs', '052': 'bb', '084': 'bz', 124: 'ca', 188: 'cr', 192: 'cu', 212: 'dm', 214: 'do',
  222: 'sv', 308: 'gd', 320: 'gt', 332: 'ht', 340: 'hn', 388: 'jm', 484: 'mx', 558: 'ni', 591: 'pa',
  659: 'kn', 662: 'lc', 670: 'vc', 780: 'tt', 840: 'us',
}
const SOUTH_AMERICA = {
  '032': 'ar', '068': 'bo', '076': 'br', 152: 'cl', 170: 'co', 218: 'ec', 328: 'gy', 600: 'py', 604: 'pe',
  740: 'sr', 858: 'uy', 862: 've',
}
const OCEANIA = {
  '036': 'au', 242: 'fj', 296: 'ki', 584: 'mh', 583: 'fm', 520: 'nr', 554: 'nz', 585: 'pw', 598: 'pg',
  882: 'ws', '090': 'sb', 776: 'to', 798: 'tv', 548: 'vu',
}
/** Only on the map of the world. The other maps show them as land outside the game. */
const TERRITORIES = {
  304: 'gl', 234: 'fo', 248: 'ax', 292: 'gi', 832: 'je', 831: 'gg', 833: 'im', '060': 'bm', 630: 'pr', 850: 'vi',
  '092': 'vg', 136: 'ky', 796: 'tc', 660: 'ai', 500: 'ms', 533: 'aw', 531: 'cw', 534: 'sx', 258: 'pf', 184: 'ck',
  570: 'nu', 316: 'gu', '016': 'as', 580: 'mp', 238: 'fk', 344: 'hk', 446: 'mo', 574: 'nf',
}

// `fit` lists places at the edges of the map. `detail` is the smallest bump that is kept.
// Countries smaller than `tiny` map units get a circle, or they would be impossible to hit.
const MAPS = {
  europe: {
    codes: EUROPE,
    projection: geoConicConformal().parallels([40, 62]).rotate([-14, 0]),
    fit: [[-24, 65], [-10, 37], [33, 34.7], [46, 40], [48, 60], [27, 71.2], [14, 35.4]],
    detail: 0.0003,
    maxZoom: 14,
    tiny: 9,
  },
  asia: {
    codes: ASIA,
    projection: geoAzimuthalEqualArea().rotate([-88, -26]),
    fit: [[34, 33], [40, 43], [42, 12], [73, -2], [97, -6], [115, -10], [139, -9], [146, 44], [88, 51]],
    detail: 0.0015,
    maxZoom: 24,
    tiny: 9,
  },
  eurasia: {
    codes: { ...EUROPE, ...ASIA },
    projection: geoAzimuthalEqualArea().rotate([-62, -36]),
    fit: [[-24, 65], [-10, 36], [42, 11], [97, -6], [115, -10], [139, -9], [146, 44], [27, 71]],
    detail: 0.002,
    maxZoom: 30,
    tiny: 9,
  },
  africa: {
    codes: AFRICA,
    projection: geoAzimuthalEqualArea().rotate([-17, -2]),
    fit: [[-25.5, 16], [-17, 21], [-9, 36], [10, 38], [33, 32], [52, 12], [58.5, -20], [20, -35.5]],
    detail: 0.0015,
    maxZoom: 20,
    tiny: 9,
  },
  northAmerica: {
    codes: NORTH_AMERICA,
    projection: geoAzimuthalEqualArea().rotate([92, -40]),
    fit: [[-166, 60], [-141, 70], [-95, 73], [-53, 50], [-58.5, 13], [-80, 6.5], [-61, 9.5]],
    detail: 0.0025,
    maxZoom: 36,
    tiny: 9,
  },
  southAmerica: {
    codes: SOUTH_AMERICA,
    projection: geoAzimuthalEqualArea().rotate([60, 20]),
    fit: [[-82, -5], [-34, -7], [-70, -56], [-72, 13], [-60, 11]],
    detail: 0.002,
    maxZoom: 10,
    tiny: 9,
  },
  oceania: {
    codes: OCEANIA,
    projection: geoAzimuthalEqualArea().rotate([-162, 15]),
    fit: [[112, -24], [132, 8], [170, 16], [-170, -14], [-172, -22], [168, -48], [145, -44]],
    detail: 0.0015,
    maxZoom: 30,
    tiny: 9,
  },
  // Cut in the Bering Strait, so Russia stays in one piece.
  world: {
    codes: { ...EUROPE, ...ASIA, ...AFRICA, ...NORTH_AMERICA, ...SOUTH_AMERICA, ...OCEANIA, ...TERRITORIES },
    projection: geoNaturalEarth1().rotate([-11, 0]),
    fit: [[-168, 0], [-169.5, 0], [190, 0], [0, 80], [-70, -56]],
    detail: 0.008,
    maxZoom: 70,
    tiny: 3.5,
  },
}

// The data shows who controls an area. The game follows internationally recognised borders,
// so Crimea is moved from Russia to Ukraine, Northern Cyprus belongs to Cyprus and Somaliland
// to Somalia. Western Sahara is drawn as land outside the game.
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

const PARTS = {
  'N. Cyprus': 'cy', 'Åland': 'fi', 'Hong Kong': 'cn', 'Macao': 'cn', 'Somaliland': 'so',
  'Ashmore and Cartier Is.': 'au',
}
for (const name of Object.keys(PARTS)) inWorld(name)
/** True for a part that is drawn with its country, because it isn't in the game under its own code. */
const isPartOf = ({ id, properties }, code, codes) => PARTS[properties.name] === code && !(codes[id] && TERRITORIES[id])

// Where most people live, for countries whose largest island is somewhere else or not in the data.
const CENTRES = { ki: [173, 1.4], tv: [179.2, -8.5], gi: [-5.35, 36.14] }

const weighted = presimplify(world)
const round = (n) => Math.round(n * 10) / 10

for (const [name, { codes, projection, fit, detail, maxZoom, tiny }] of Object.entries(MAPS)) {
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
    if (Object.values(codes).some((owner) => isPartOf(geometry, owner, codes))) continue
    if (!code) {
      const d = path(feature(topology, geometry))
      if (d) land.push(d)
      continue
    }
    const parts = topology.objects.countries.geometries.filter((g) => isPartOf(g, code, codes))
    if (code === 'ua') parts.push({ type: 'MultiPolygon', arcs: crimea })
    const d = path(parts.length ? merge(topology, [geometry, ...parts]) : feature(topology, geometry)) ?? ''

    // Centre and size of the largest piece in full detail, so islands far away don't shift them.
    const full = feature(world, inWorld(geometry.properties.name)).geometry
    const polygons = full.type === 'Polygon' ? [full.coordinates] : full.coordinates
    const main = polygons
      .map((coordinates) => ({ type: 'Polygon', coordinates }))
      .reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
    const [[x0, y0], [x1, y1]] = path.bounds(main)
    const center = CENTRES[code] ? projection(CENTRES[code]) : path.centroid(main)
    countries.push({
      code,
      d,
      center: center.map(round),
      size: round(Math.max(x1 - x0, y1 - y0)),
      // Without the territories in the game it is drawn as a part of this country.
      ...(PARTS[geometry.properties.name] && { of: PARTS[geometry.properties.name] }),
    })
  }
  // The data leaves out Tuvalu and Gibraltar.
  for (const code of ['tv', 'gi']) {
    if (!Object.values(codes).includes(code)) continue
    countries.push({ code, d: '', center: projection(CENTRES[code]).map(round), size: 0 })
  }

  const missing = Object.values(codes).filter((code) => !countries.some((c) => c.code === code))
  if (missing.length) throw new Error(`Missing on the ${name} map: ${missing}`)

  countries.sort((a, b) => a.code.localeCompare(b.code))
  const json = JSON.stringify({ width: WIDTH, height, maxZoom, tiny, land: land.join(''), countries })
  writeFileSync(new URL(`../src/data/maps/${name}.json`, import.meta.url), json)
  const dots = countries.filter((c) => c.size < tiny).map((c) => c.code)
  console.log(`${name}: ${countries.length} countries, height ${height}, ${Math.round(json.length / 1024)} kB, dots: ${dots}`)
}

// The outline of each country on its own, as [width, height, path], in a box of this size.
const BOX = 500
/** Enough to look right in half a screen. */
const MAX_POINTS = 170
/** Below this the data shows hardly more than a blob. */
const MIN_POINTS = 24
const MAX_PIECES = 30

/** Below this share of the box it is only a few dots in the sea. */
const MIN_AREA = 0.07
const ALL = { ...MAPS.world.codes }
const levels = [0, 0.00003, 0.0001, 0.0002, 0.0004, 0.0008, 0.0015, 0.003, 0.006, 0.012, 0.025, 0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3].map((detail) =>
  detail ? simplify(weighted, detail) : world,
)
const polygonsOf = ({ geometry }) =>
  (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map((coordinates) => ({
    type: 'Polygon',
    coordinates,
  }))
const pointsOf = (polygons) => polygons.reduce((sum, { coordinates }) => sum + coordinates.flat().length, 0)

/** The biggest piece and what lies near it. France without Guiana, the United States without Alaska. */
function mainland(polygons, code) {
  const main = polygons.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
  const middle = geoCentroid(main)
  const reach = Math.max(...main.coordinates[0].map((point) => geoDistance(point, middle)))
  return polygons
    .filter((polygon) => {
      if (polygon === main) return true
      const far = geoDistance(geoCentroid(polygon), middle)
      if (['fr', 'no', 'us'].includes(code)) return far < reach
      return far < 1.2 * reach + 0.05 || geoArea(polygon) > 0.1 * geoArea(main)
    })
    .sort((a, b) => geoArea(b) - geoArea(a))
    .slice(0, MAX_PIECES)
}

const outlines = {}
const without = []
for (const [id, code] of Object.entries(ALL)) {
  if (TERRITORIES[id]) continue
  const find = (topology) =>
    topology.objects.countries.geometries.find((g) => g.id === id && (TERRITORIES[id] || !PARTS[g.properties.name]))
  if (!find(world)) {
    without.push(code)
    continue
  }
  const shapeAt = (topology) => {
    const parts = topology.objects.countries.geometries.filter((g) => isPartOf(g, code, ALL))
    if (code === 'ua') parts.push({ type: 'MultiPolygon', arcs: crimea })
    const whole = parts.length
      ? { type: 'Feature', geometry: merge(topology, [find(topology), ...parts]) }
      : feature(topology, find(topology))
    return mainland(polygonsOf(whole).filter(({ coordinates }) => coordinates[0].length > 3), code)
  }
  const full = shapeAt(world)
  if (pointsOf(full) < MIN_POINTS) {
    without.push(code)
    continue
  }
  const polygons = levels.map(shapeAt).find((shape) => pointsOf(shape) <= MAX_POINTS + 3 * shape.length)
  if (!polygons) throw new Error(`Too detailed: ${code}`)
  const geometry = { type: 'MultiPolygon', coordinates: polygons.map(({ coordinates }) => coordinates) }
  const [x, y] = geoCentroid(geometry)
  const projection = geoAzimuthalEqualArea().rotate([-x, -y]).fitExtent([[0, 0], [BOX, BOX]], geometry)
  const [[left, top], [right, bottom]] = geoPath(projection).bounds(geometry)
  const [tx, ty] = projection.translate()
  projection.translate([tx - left, ty - top])
  if (geoPath(projection).area(geometry) < MIN_AREA * (right - left) * (bottom - top)) {
    without.push(code)
    continue
  }
  outlines[code] = [Math.round(right - left), Math.round(bottom - top), geoPath(projection).digits(0)(geometry)]
}
const json = JSON.stringify(outlines)
writeFileSync(new URL('../src/data/outlines.json', import.meta.url), json)
console.log(`outlines: ${Object.keys(outlines).length}, ${Math.round(json.length / 1024)} kB, without: '${without.sort().join(' ')}'`)

// The middle of the biggest piece of every country, as [longitude, latitude].
const centres = {}
for (const [id, code] of Object.entries(ALL)) {
  const found = world.objects.countries.geometries.find((g) => g.id === id && !(PARTS[g.properties.name] && !TERRITORIES[id]))
  const point = CENTRES[code] ?? geoCentroid(polygonsOf(feature(world, found)).reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a)))
  centres[code] = point.map(round)
}
writeFileSync(new URL('../src/data/centres.json', import.meta.url), JSON.stringify(centres))
console.log(`centres: ${Object.keys(centres).length}`)
