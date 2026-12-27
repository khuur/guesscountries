import type { Lang } from '../data/countries'

// Without accents, so the codes are easy to type on any keyboard.
const WORDS: Record<Lang, string> = {
  en: `apple bear bison bridge cactus candle cherry cloud comet coral desert dolphin dragon eagle falcon forest fox
    garden glacier harbor island jungle kite lemon lion maple meadow melon moon mountain ocean olive otter owl panda
    parrot pepper pirate planet river rocket sailor salmon shadow silver spark storm summer tiger tulip turtle valley
    violet volcano walnut whale willow window winter wizard`,
  sl: `ananas balon banana baron breza bober delfin dvorec fige galeb gora gozd grad hrast jadro jagoda jelen jezero
    kamela kaktus kapitan kit klobuk kompas kralj krokodil lev limona lipa lisica luna malina marelica medved melona
    metulj morje most oblak ocean oljka orel otok panda papiga planet polje potok puma raketa reka ribnik riba robot
    sonce sova srna tiger tulipan veter vihar volk vrabec vulkan zajec zaliv zlato zmaj zvezda`,
}

export function randomCode(lang: Lang): string {
  const words = WORDS[lang].split(/\s+/)
  const pick = () => words[Math.floor(Math.random() * words.length)]!
  const first = pick()
  let second = pick()
  while (second === first) second = pick()
  return `${first}-${second}-${10 + Math.floor(Math.random() * 90)}`
}
