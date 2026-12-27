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

/** Switzerland and Vatican City have square flags, all others are drawn 4:3. */
export function flagUrl(code: string): string {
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
