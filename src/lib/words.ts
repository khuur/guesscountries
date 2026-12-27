import type { Lang } from '../data/countries'

// Short and without accents, so a code is easy to say, remember and type on any keyboard.
const WORDS: Record<Lang, string> = {
  en: `apple bear bison cactus candle cherry cloud comet coral desert dragon eagle falcon forest fox garden island
    jungle kite lemon lion maple melon moon ocean olive otter owl panda parrot pepper pirate planet river rocket
    sailor salmon silver storm summer tiger tulip turtle violet walnut whale willow winter wizard`,
  sl: `ananas balon banana baron breza bober delfin fige galeb gora gozd grad hrast jadro jagoda jelen jezero
    kamela kaktus kit klobuk kompas kralj lev limona lipa lisica luna malina medved melona metulj morje most oblak
    oljka orel otok panda papiga planet polje potok puma raketa reka riba robot sonce sova srna tiger veter vihar
    volk vrabec vulkan zajec zaliv zlato zmaj zvezda`,
}

/** One word is enough: only a few rooms are open at a time, and a word in use is refused. */
export function randomCode(lang: Lang, except = ''): string {
  const words = WORDS[lang].split(/\s+/).filter((word) => word !== except)
  return words[Math.floor(Math.random() * words.length)]!
}
