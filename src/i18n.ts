import type { Lang } from './data/countries'
import type { HintKind, Mode } from './lib/game'

const en = {
  title: 'Guess the country',
  tabs: { flags: 'Flags', capitals: 'Capital cities' },
  language: 'Language',

  homeTitle: 'Whose flag is this?',
  homeIntro: 'Type the country’s name in English or Slovene. Small typos and missing accents are fine.',
  region: (count: number) => `Europe, ${count} flags`,
  modes: {
    classic: { name: 'Points', text: 'No clock. Three tries for each flag.' },
    map: { name: 'Pin on the map', text: 'See the flag, then find the country on the map.' },
    time: { name: 'Time attack', text: 'You have 60 seconds. Each correct answer adds 4 more.' },
    survival: { name: 'Three lives', text: 'Each mistake costs a life. How far can you get?' },
  } satisfies Record<Mode, { name: string; text: string }>,
  length: 'Number of flags',
  all: 'All',
  start: 'Start',
  best: 'Best',

  score: 'Score',
  streak: 'Streak',
  time: 'Time',
  lives: 'Lives',
  tries: 'Tries left',
  flag: 'Flag',
  quit: 'End game',
  flagAlt: 'The flag you have to guess',

  answerLabel: 'Which country is this?',
  placeholder: 'Country name',
  check: 'Check',
  go: 'Go',
  mapLabel: 'Map of Europe',
  mapLoading: 'Loading the map…',
  pinEmpty: 'Tap a country to place your pin',
  pinPlaced: 'Pin placed. Move it, or press Go.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  next: 'Next flag',
  finish: 'See the result',
  worth: (points: number, multiplier: string) =>
    `Worth ${points} points${multiplier === '1' ? '' : `, × ${multiplier} for your streak`}`,

  hints: 'Hints',
  hint: { fact: 'Fun fact', neighbours: 'Neighbours', capital: 'Capital', letters: 'Letters', name: 'Name' } satisfies Record<
    HintKind,
    string
  >,
  noNeighbours: 'None. It is an island country.',
  capitalBlocked: 'The capital would give away the answer',
  skip: { classic: 'Skip', map: 'Skip', time: 'Skip (−5 s)', survival: 'Skip (−1 life)' } satisfies Record<Mode, string>,

  wrong: (name: string) => `Not this one. ${name} has this flag:`,
  repeat: (name: string) => `You already tried ${name}.`,
  unknown: 'No country found. Check the spelling, this try doesn’t count.',
  correct: 'Correct!',
  correctTypo: 'Correct, but watch the spelling.',
  missed: 'The answer is',
  capitalIs: 'Capital',
  points: (points: number) => `+${points}`,

  over: { good: 'Great round!', ok: 'Good going!', low: 'Now you know a few more.' },
  newBest: 'New best score!',
  correctCount: 'Correct',
  longestStreak: 'Longest streak',
  timeBonus: 'Time bonus',
  missedTitle: 'Flags to remember',
  again: 'Play again',
  practise: 'Practise these flags',
  home: 'Choose another game',

  capitalsTitle: 'Capital cities are coming next',
  capitalsText: 'You will get a country and type its capital. Until then, warm up with the flags.',
  toFlags: 'Go to flags',
}

export type Strings = typeof en

const sl: Strings = {
  title: 'Ugani državo',
  tabs: { flags: 'Zastave', capitals: 'Glavna mesta' },
  language: 'Jezik',

  homeTitle: 'Čigava je ta zastava?',
  homeIntro: 'Vpiši ime države v slovenščini ali angleščini. Manjše tipkarske napake in manjkajoče strešice ne motijo.',
  region: (count) => `Evropa, število zastav: ${count}`,
  modes: {
    classic: { name: 'Na točke', text: 'Brez ure. Za vsako zastavo imaš tri poskuse.' },
    map: { name: 'Zemljevid', text: 'Poglej zastavo in poišči državo na zemljevidu.' },
    time: { name: 'Na čas', text: 'Imaš 60 sekund. Vsak pravilen odgovor doda še 4.' },
    survival: { name: 'Tri življenja', text: 'Vsaka napaka stane eno življenje. Kako daleč prideš?' },
  },
  length: 'Število zastav',
  all: 'Vse',
  start: 'Začni',
  best: 'Rekord',

  score: 'Točke',
  streak: 'Niz',
  time: 'Čas',
  lives: 'Življenja',
  tries: 'Poskusi',
  flag: 'Zastava',
  quit: 'Končaj igro',
  flagAlt: 'Zastava, ki jo moraš uganiti',

  answerLabel: 'Katera država je to?',
  placeholder: 'Ime države',
  check: 'Preveri',
  go: 'Potrdi',
  mapLabel: 'Zemljevid Evrope',
  mapLoading: 'Nalagam zemljevid …',
  pinEmpty: 'Tapni državo, da postaviš žebljiček',
  pinPlaced: 'Žebljiček stoji. Premakni ga ali potrdi.',
  zoomIn: 'Približaj',
  zoomOut: 'Oddalji',
  next: 'Naslednja zastava',
  finish: 'Poglej rezultat',
  worth: (points, multiplier) =>
    `Možne točke: ${points}${multiplier === '1' ? '' : `, × ${multiplier} za niz`}`,

  hints: 'Namigi',
  hint: { fact: 'Zanimivost', neighbours: 'Sosede', capital: 'Glavno mesto', letters: 'Črke', name: 'Ime' },
  noNeighbours: 'Nima jih. To je otoška država.',
  capitalBlocked: 'Glavno mesto bi izdalo odgovor',
  skip: { classic: 'Preskoči', map: 'Preskoči', time: 'Preskoči (−5 s)', survival: 'Preskoči (−1 življenje)' },

  wrong: (name) => `Ni prava. ${name} ima tole zastavo:`,
  repeat: (name) => `${name} je že med tvojimi poskusi.`,
  unknown: 'Te države ne najdem. Preveri črkovanje, ta poskus ne šteje.',
  correct: 'Pravilno!',
  correctTypo: 'Pravilno, le na črkovanje pazi.',
  missed: 'Pravilen odgovor je',
  capitalIs: 'Glavno mesto',
  points: (points) => `+${points}`,

  over: { good: 'Odlična igra!', ok: 'Dobro ti gre!', low: 'Zdaj jih poznaš nekaj več.' },
  newBest: 'Nov rekord!',
  correctCount: 'Pravilno',
  longestStreak: 'Najdaljši niz',
  timeBonus: 'Časovni bonus',
  missedTitle: 'Zastave, ki si jih zapomni',
  again: 'Igraj znova',
  practise: 'Vadi te zastave',
  home: 'Izberi drugo igro',

  capitalsTitle: 'Glavna mesta pridejo kmalu',
  capitalsText: 'Dobiš državo in vpišeš njeno glavno mesto. Do takrat se ogrej z zastavami.',
  toFlags: 'Na zastave',
}

export const STRINGS: Record<Lang, Strings> = { en, sl }

/** "1.3" in English, "1,3" in Slovene. */
export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(value)
}
