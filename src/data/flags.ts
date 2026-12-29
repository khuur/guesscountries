import nepal from '../flags/np.svg?url&no-inline'

// Only the URLs end up in the bundle. The browser downloads a flag when it is shown.
const wide = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
})
const square = import.meta.glob<string>('/node_modules/flag-icons/flags/1x1/{ch,va}.svg', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
})

/** Width by height. Switzerland and Vatican City have square flags, all others are drawn 4:3. */
export const ratioOf = (code: string): number => (code === 'np' ? 394 / 480 : code === 'ch' || code === 'va' ? 1 : 4 / 3)

/** Nepal's flag is not a rectangle, so its frame has to follow its edge. */
export const isCutOut = (code: string): boolean => code === 'np'

/** Nepal's is the one of flag-icons without the empty space next to it. */
export function flagUrl(code: string): string {
  if (code === 'np') return nepal
  const url =
    square[`/node_modules/flag-icons/flags/1x1/${code}.svg`] ??
    wide[`/node_modules/flag-icons/flags/4x3/${code}.svg`]
  if (!url) throw new Error(`No flag for country code: ${code}`)
  return url
}

/** Flags that differ only in shade or proportions, so nobody can be expected to tell them apart. */
const TWINS = [
  ['id', 'mc'],
  ['ro', 'td'],
]

export const looksLike = (a: string, b: string): boolean =>
  a !== b && TWINS.some((pair) => pair.includes(a) && pair.includes(b))

/** Flags that are easy to mix up, in groups. */
const SIMILAR = [
  ['ro', 'td', 'md', 'ad'],
  ['id', 'mc', 'pl', 'sg'],
  ['ie', 'ci', 'it', 'mx', 'hu', 'bg'],
  ['nl', 'lu', 'py', 'hr', 'fr'],
  ['si', 'sk', 'rs', 'ru', 'hr'],
  ['no', 'is', 'dk', 'fi', 'se'],
  ['au', 'nz', 'fj', 'tv'],
  ['co', 've', 'ec', 'bo'],
  ['ni', 'sv', 'hn', 'gt', 'ar'],
  ['sn', 'ml', 'gn', 'cm', 'bj', 'gh'],
  ['lv', 'at', 'pe'],
  ['qa', 'bh', 'mt'],
  ['jp', 'bd', 'pw'],
  ['jo', 'ps', 'sd', 'kw', 'ae'],
  ['iq', 'sy', 'eg', 'ye'],
  ['tr', 'tn', 'dz', 'pk'],
  ['be', 'de'],
  ['us', 'my', 'lr'],
  ['cu', 'cl', 'cz', 'ph'],
  ['th', 'cr', 'kp'],
  ['in', 'ne'],
  ['ee', 'bw'],
  ['uy', 'gr'],
  ['ve', 'am'],
  ['ga', 'sl', 'uz'],
  ['mm', 'lt', 'et'],
  ['kn', 'tz', 'cd', 'na'],
]

/** The countries whose flags are easy to mistake for this one. */
export const similarTo = (code: string): string[] => [
  ...new Set(SIMILAR.filter((group) => group.includes(code)).flat().filter((other) => other !== code)),
]
