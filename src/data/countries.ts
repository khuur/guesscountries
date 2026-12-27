export type Lang = 'en' | 'sl'
export type Localized = Record<Lang, string>
export type Continent = 'europe'

export interface Country {
  /** ISO 3166-1 alpha-2 code in lower case. Also the flag's file name in flag-icons. */
  code: string
  continent: Continent
  name: Localized
  capital: Localized
  /** Other spellings to accept as an answer. Case, accents and spaces are ignored already. */
  aliases?: string[]
  /** Codes of the countries it shares a land border with. */
  neighbours: string[]
  /** Shown as a hint, so it must not contain the country's name. */
  fact: Localized
}

/**
 * To add a country, add an entry here. The flag is found by its code.
 * To add a continent, extend `Continent` as well.
 */
export const COUNTRIES: Country[] = [
  {
    code: 'al',
    continent: 'europe',
    name: { en: 'Albania', sl: 'Albanija' },
    capital: { en: 'Tirana', sl: 'Tirana' },
    neighbours: ['me', 'xk', 'mk', 'gr'],
    fact: {
      en: 'The black two-headed eagle comes from the seal of Skanderbeg, the national hero.',
      sl: 'Črni dvoglavi orel izvira iz pečata narodnega junaka Skenderbega.',
    },
  },
  {
    code: 'ad',
    continent: 'europe',
    name: { en: 'Andorra', sl: 'Andora' },
    capital: { en: 'Andorra la Vella', sl: 'Andorra la Vella' },
    neighbours: ['fr', 'es'],
    fact: {
      en: 'A tiny state in the Pyrenees with two princes: a bishop from Spain and the French president.',
      sl: 'Državica v Pirenejih z dvema princema: to sta škof iz Španije in francoski predsednik.',
    },
  },
  {
    code: 'at',
    continent: 'europe',
    name: { en: 'Austria', sl: 'Avstrija' },
    capital: { en: 'Vienna', sl: 'Dunaj' },
    neighbours: ['de', 'cz', 'sk', 'hu', 'si', 'it', 'ch', 'li'],
    fact: {
      en: "Legend says a duke's white tunic was soaked in blood, except under his belt. Think Alps, Mozart and the waltz.",
      sl: 'Po legendi je bila vojvodova bela tunika vsa krvava, le pod pasom je ostala bela. Pomisli na Alpe, Mozarta in valček.',
    },
  },
  {
    code: 'by',
    continent: 'europe',
    name: { en: 'Belarus', sl: 'Belorusija' },
    capital: { en: 'Minsk', sl: 'Minsk' },
    aliases: ['Byelorussia'],
    neighbours: ['lv', 'lt', 'pl', 'ua', 'ru'],
    fact: {
      en: 'The red pattern by the pole is a traditional woven ornament. The country lies between Poland and Russia.',
      sl: 'Rdeči vzorec ob drogu je tradicionalen tkan ornament. Država leži med Poljsko in Rusijo.',
    },
  },
  {
    code: 'be',
    continent: 'europe',
    name: { en: 'Belgium', sl: 'Belgija' },
    capital: { en: 'Brussels', sl: 'Bruselj' },
    neighbours: ['fr', 'lu', 'de', 'nl'],
    fact: {
      en: 'Famous for waffles, pralines and comics, and home to the main EU institutions.',
      sl: 'Znana po vafljih, pralinejih in stripih, tu pa so tudi glavne ustanove EU.',
    },
  },
  {
    code: 'ba',
    continent: 'europe',
    name: { en: 'Bosnia and Herzegovina', sl: 'Bosna in Hercegovina' },
    capital: { en: 'Sarajevo', sl: 'Sarajevo' },
    aliases: ['Bosnia', 'Bosna', 'Bosna i Hercegovina', 'Bosnia-Herzegovina', 'Bosnia & Herzegovina', 'BiH'],
    neighbours: ['hr', 'rs', 'me'],
    fact: {
      en: "The triangle echoes the country's shape on the map, and the stars stand for Europe.",
      sl: 'Trikotnik ponazarja obliko države na zemljevidu, zvezde pa Evropo.',
    },
  },
  {
    code: 'bg',
    continent: 'europe',
    name: { en: 'Bulgaria', sl: 'Bolgarija' },
    capital: { en: 'Sofia', sl: 'Sofija' },
    neighbours: ['ro', 'rs', 'mk', 'gr', 'tr'],
    fact: {
      en: 'Like the Russian flag, but with green instead of blue. Known for rose oil and Black Sea beaches.',
      sl: 'Kot ruska zastava, le z zeleno namesto modre. Znana po rožnem olju in plažah ob Črnem morju.',
    },
  },
  {
    code: 'hr',
    continent: 'europe',
    name: { en: 'Croatia', sl: 'Hrvaška' },
    capital: { en: 'Zagreb', sl: 'Zagreb' },
    aliases: ['Hrvatska'],
    neighbours: ['si', 'hu', 'rs', 'ba', 'me'],
    fact: {
      en: 'The red-and-white checkerboard is also on its football shirts. It has over a thousand islands.',
      sl: 'Rdeče-bela šahovnica je tudi na nogometnih dresih. Država ima več kot tisoč otokov.',
    },
  },
  {
    code: 'cy',
    continent: 'europe',
    name: { en: 'Cyprus', sl: 'Ciper' },
    capital: { en: 'Nicosia', sl: 'Nikozija' },
    neighbours: [],
    fact: {
      en: 'The copper-orange shape is the island itself, and the olive branches stand for peace.',
      sl: 'Bakreno oranžna oblika je kar otok sam, oljčni vejici pa pomenita mir.',
    },
  },
  {
    code: 'cz',
    continent: 'europe',
    name: { en: 'Czechia', sl: 'Češka' },
    capital: { en: 'Prague', sl: 'Praga' },
    aliases: ['Czech Republic', 'Češka republika'],
    neighbours: ['de', 'pl', 'sk', 'at'],
    fact: {
      en: 'The blue wedge sets it apart from the Polish flag. Known for beer and ice hockey.',
      sl: 'Modri klin jo loči od poljske zastave. Znana po pivu in hokeju.',
    },
  },
  {
    code: 'dk',
    continent: 'europe',
    name: { en: 'Denmark', sl: 'Danska' },
    capital: { en: 'Copenhagen', sl: 'København' },
    neighbours: ['de'],
    fact: {
      en: 'Often called the oldest national flag still in use. Home of LEGO.',
      sl: 'Pogosto velja za najstarejšo državno zastavo, ki je še v rabi. Domovina kock LEGO.',
    },
  },
  {
    code: 'ee',
    continent: 'europe',
    name: { en: 'Estonia', sl: 'Estonija' },
    capital: { en: 'Tallinn', sl: 'Talin' },
    neighbours: ['lv', 'ru'],
    fact: {
      en: 'The northernmost of the three Baltic states, known for its digital government.',
      sl: 'Najsevernejša od treh baltskih držav, znana po digitalni državni upravi.',
    },
  },
  {
    code: 'fi',
    continent: 'europe',
    name: { en: 'Finland', sl: 'Finska' },
    capital: { en: 'Helsinki', sl: 'Helsinki' },
    neighbours: ['no', 'se', 'ru'],
    fact: {
      en: 'Blue for the lakes, white for the snow. Home of the sauna and the Moomins.',
      sl: 'Modra za jezera, bela za sneg. Domovina savne in Muminov.',
    },
  },
  {
    code: 'fr',
    continent: 'europe',
    name: { en: 'France', sl: 'Francija' },
    capital: { en: 'Paris', sl: 'Pariz' },
    neighbours: ['be', 'lu', 'de', 'ch', 'it', 'mc', 'es', 'ad'],
    fact: {
      en: 'The tricolour was born in the revolution that began in 1789. Think baguettes and a famous iron tower.',
      sl: 'Trobojnica je nastala v revoluciji, ki se je začela leta 1789. Pomisli na bagete in slavni železni stolp.',
    },
  },
  {
    code: 'de',
    continent: 'europe',
    name: { en: 'Germany', sl: 'Nemčija' },
    capital: { en: 'Berlin', sl: 'Berlin' },
    neighbours: ['dk', 'pl', 'cz', 'at', 'ch', 'fr', 'lu', 'be', 'nl'],
    fact: {
      en: 'Black, red and gold were the colours of the 1848 democratic movement. It has the most people of any EU country.',
      sl: 'Črna, rdeča in zlata so bile barve demokratičnega gibanja leta 1848. Država z največ prebivalci v EU.',
    },
  },
  {
    code: 'gr',
    continent: 'europe',
    name: { en: 'Greece', sl: 'Grčija' },
    capital: { en: 'Athens', sl: 'Atene' },
    neighbours: ['al', 'mk', 'bg', 'tr'],
    fact: {
      en: 'The nine stripes are said to match the syllables of its motto, “Freedom or Death”. Birthplace of the Olympic Games.',
      sl: 'Devet prog naj bi ustrezalo zlogom gesla »Svoboda ali smrt«. Zibelka olimpijskih iger.',
    },
  },
  {
    code: 'hu',
    continent: 'europe',
    name: { en: 'Hungary', sl: 'Madžarska' },
    capital: { en: 'Budapest', sl: 'Budimpešta' },
    neighbours: ['at', 'sk', 'ua', 'ro', 'rs', 'hr', 'si'],
    fact: {
      en: 'Same colours as the Italian flag, but the stripes lie flat. Known for goulash, paprika and thermal baths.',
      sl: 'Enake barve kot italijanska, le da so proge vodoravne. Znana po golažu, papriki in termah.',
    },
  },
  {
    code: 'is',
    continent: 'europe',
    name: { en: 'Iceland', sl: 'Islandija' },
    capital: { en: 'Reykjavik', sl: 'Reykjavik' },
    neighbours: [],
    fact: {
      en: 'Red for volcanic fire, white for snow and glaciers. A North Atlantic island full of geysers.',
      sl: 'Rdeča za ognjenike, bela za sneg in ledenike. Otok v severnem Atlantiku, poln gejzirjev.',
    },
  },
  {
    code: 'ie',
    continent: 'europe',
    name: { en: 'Ireland', sl: 'Irska' },
    capital: { en: 'Dublin', sl: 'Dublin' },
    aliases: ['Republic of Ireland', 'Republika Irska', 'Eire'],
    neighbours: ['gb'],
    fact: {
      en: 'Green and orange stand for Catholics and Protestants, with white for peace between them. Home of St Patrick’s Day.',
      sl: 'Zelena in oranžna predstavljata katoličane in protestante, bela pa mir med njimi. Domovina praznika svetega Patrika.',
    },
  },
  {
    code: 'it',
    continent: 'europe',
    name: { en: 'Italy', sl: 'Italija' },
    capital: { en: 'Rome', sl: 'Rim' },
    neighbours: ['fr', 'ch', 'at', 'si', 'sm', 'va'],
    fact: {
      en: 'Green, white and red: remember basil, mozzarella and tomato.',
      sl: 'Zelena, bela in rdeča: zapomni si baziliko, mocarelo in paradižnik.',
    },
  },
  {
    code: 'xk',
    continent: 'europe',
    name: { en: 'Kosovo', sl: 'Kosovo' },
    capital: { en: 'Pristina', sl: 'Priština' },
    neighbours: ['rs', 'me', 'al', 'mk'],
    fact: {
      en: 'A gold map of the country under six stars. It declared independence in 2008.',
      sl: 'Zlat zemljevid države pod šestimi zvezdami. Neodvisnost je razglasila leta 2008.',
    },
  },
  {
    code: 'lv',
    continent: 'europe',
    name: { en: 'Latvia', sl: 'Latvija' },
    capital: { en: 'Riga', sl: 'Riga' },
    neighbours: ['ee', 'lt', 'by', 'ru'],
    fact: {
      en: 'A narrow white stripe splits the dark red field. The middle one of the three Baltic states.',
      sl: 'Ozka bela proga deli temno rdeče polje. Srednja od treh baltskih držav.',
    },
  },
  {
    code: 'li',
    continent: 'europe',
    name: { en: 'Liechtenstein', sl: 'Lihtenštajn' },
    capital: { en: 'Vaduz', sl: 'Vaduz' },
    aliases: ['Lichtenstein'],
    neighbours: ['at', 'ch'],
    fact: {
      en: 'The crown was added after the 1936 Olympics, where Haiti turned up with the same flag. A tiny Alpine principality.',
      sl: 'Krono so dodali po olimpijskih igrah leta 1936, kjer je imel Haiti enako zastavo. Majhna alpska kneževina.',
    },
  },
  {
    code: 'lt',
    continent: 'europe',
    name: { en: 'Lithuania', sl: 'Litva' },
    capital: { en: 'Vilnius', sl: 'Vilna' },
    neighbours: ['lv', 'by', 'pl', 'ru'],
    fact: {
      en: 'The southernmost of the three Baltic states, and crazy about basketball.',
      sl: 'Najjužnejša od treh baltskih držav, nora na košarko.',
    },
  },
  {
    code: 'lu',
    continent: 'europe',
    name: { en: 'Luxembourg', sl: 'Luksemburg' },
    capital: { en: 'Luxembourg', sl: 'Luxembourg' },
    aliases: ['Luxemburg'],
    neighbours: ['be', 'de', 'fr'],
    fact: {
      en: "Almost the same as the Dutch flag, but with a lighter blue. The world's only grand duchy.",
      sl: 'Skoraj enaka nizozemski, le s svetlejšo modro. Edino veliko vojvodstvo na svetu.',
    },
  },
  {
    code: 'mt',
    continent: 'europe',
    name: { en: 'Malta', sl: 'Malta' },
    capital: { en: 'Valletta', sl: 'Valletta' },
    neighbours: [],
    fact: {
      en: 'The cross in the corner is a medal this Mediterranean island received for bravery in the Second World War.',
      sl: 'Križec v kotu je odlikovanje, ki ga je ta sredozemski otok dobil za pogum v drugi svetovni vojni.',
    },
  },
  {
    code: 'md',
    continent: 'europe',
    name: { en: 'Moldova', sl: 'Moldavija' },
    capital: { en: 'Chisinau', sl: 'Kišinjev' },
    neighbours: ['ro', 'ua'],
    fact: {
      en: 'Same colours as the Romanian flag, with an eagle and an aurochs head in the middle. Famous for its wine cellars.',
      sl: 'Enake barve kot romunska, na sredini pa sta orel in glava tura. Znana po vinskih kleteh.',
    },
  },
  {
    code: 'mc',
    continent: 'europe',
    name: { en: 'Monaco', sl: 'Monako' },
    capital: { en: 'Monaco', sl: 'Monako' },
    neighbours: ['fr'],
    fact: {
      en: 'Same colours as the Indonesian flag. A tiny principality with a casino and a Formula 1 street race.',
      sl: 'Enaki barvi kot indonezijska zastava. Drobna kneževina z igralnico in dirko formule 1 po mestnih ulicah.',
    },
  },
  {
    code: 'me',
    continent: 'europe',
    name: { en: 'Montenegro', sl: 'Črna gora' },
    capital: { en: 'Podgorica', sl: 'Podgorica' },
    neighbours: ['hr', 'ba', 'rs', 'xk', 'al'],
    fact: {
      en: 'Red with a gold border and a gold two-headed eagle. Known for the Bay of Kotor on the Adriatic.',
      sl: 'Rdeča z zlato obrobo in zlatim dvoglavim orlom. Ob Jadranu slovi po Boki Kotorski.',
    },
  },
  {
    code: 'nl',
    continent: 'europe',
    name: { en: 'Netherlands', sl: 'Nizozemska' },
    capital: { en: 'Amsterdam', sl: 'Amsterdam' },
    aliases: ['Holland', 'Holandija'],
    neighbours: ['be', 'de'],
    fact: {
      en: 'The red stripe was once orange, still the colour of its football team. Tulips, windmills and bicycles.',
      sl: 'Rdeča proga je bila nekoč oranžna, kar je še vedno barva nogometne reprezentance. Tulipani, mlini na veter in kolesa.',
    },
  },
  {
    code: 'mk',
    continent: 'europe',
    name: { en: 'North Macedonia', sl: 'Severna Makedonija' },
    capital: { en: 'Skopje', sl: 'Skopje' },
    aliases: ['Macedonia', 'Makedonija'],
    neighbours: ['xk', 'rs', 'bg', 'gr', 'al'],
    fact: {
      en: 'A sun with eight rays. The country changed its name in 2019.',
      sl: 'Sonce z osmimi žarki. Država je leta 2019 spremenila ime.',
    },
  },
  {
    code: 'no',
    continent: 'europe',
    name: { en: 'Norway', sl: 'Norveška' },
    capital: { en: 'Oslo', sl: 'Oslo' },
    neighbours: ['se', 'fi', 'ru'],
    fact: {
      en: 'The Danish flag with a blue cross added. Land of fjords.',
      sl: 'Danska zastava z dodanim modrim križem. Dežela fjordov.',
    },
  },
  {
    code: 'pl',
    continent: 'europe',
    name: { en: 'Poland', sl: 'Poljska' },
    capital: { en: 'Warsaw', sl: 'Varšava' },
    neighbours: ['de', 'cz', 'sk', 'ua', 'by', 'lt', 'ru'],
    fact: {
      en: "White on top and red below, the reverse of Monaco's. Birthplace of Chopin and Marie Curie.",
      sl: 'Zgoraj bela, spodaj rdeča, ravno obratno kot pri Monaku. Domovina Chopina in Marie Curie.',
    },
  },
  {
    code: 'pt',
    continent: 'europe',
    name: { en: 'Portugal', sl: 'Portugalska' },
    capital: { en: 'Lisbon', sl: 'Lizbona' },
    neighbours: ['es'],
    fact: {
      en: "The golden globe is a navigator's instrument from the Age of Discovery. The westernmost country of mainland Europe.",
      sl: 'Zlata krogla je navigacijska priprava iz časa velikih odkritij. Najzahodnejša država celinske Evrope.',
    },
  },
  {
    code: 'ro',
    continent: 'europe',
    name: { en: 'Romania', sl: 'Romunija' },
    capital: { en: 'Bucharest', sl: 'Bukarešta' },
    neighbours: ['ua', 'md', 'bg', 'rs', 'hu'],
    fact: {
      en: 'Nearly identical to the flag of Chad. Home of the Carpathians and the Dracula legend.',
      sl: 'Skoraj enaka zastavi Čada. Dežela Karpatov in legende o Drakuli.',
    },
  },
  {
    code: 'ru',
    continent: 'europe',
    name: { en: 'Russia', sl: 'Rusija' },
    capital: { en: 'Moscow', sl: 'Moskva' },
    aliases: ['Russian Federation', 'Ruska federacija'],
    neighbours: ['no', 'fi', 'ee', 'lv', 'lt', 'pl', 'by', 'ua', 'ge', 'az', 'kz', 'cn', 'mn', 'kp'],
    fact: {
      en: 'The largest country in the world, spread over eleven time zones.',
      sl: 'Največja država na svetu, razpotegnjena čez enajst časovnih pasov.',
    },
  },
  {
    code: 'sm',
    continent: 'europe',
    name: { en: 'San Marino', sl: 'San Marino' },
    capital: { en: 'San Marino', sl: 'San Marino' },
    neighbours: ['it'],
    fact: {
      en: "Three towers on Mount Titano. It calls itself the world's oldest republic.",
      sl: 'Trije stolpi na gori Titano. Sama sebe ima za najstarejšo republiko na svetu.',
    },
  },
  {
    code: 'rs',
    continent: 'europe',
    name: { en: 'Serbia', sl: 'Srbija' },
    capital: { en: 'Belgrade', sl: 'Beograd' },
    neighbours: ['hu', 'ro', 'bg', 'mk', 'xk', 'me', 'ba', 'hr'],
    fact: {
      en: 'Around the cross on the shield are four shapes that look like the letter C. Home of Novak Djokovic.',
      sl: 'Križ na ščitu obdajajo štiri ocila, podobna črki C. Domovina Novaka Đokovića.',
    },
  },
  {
    code: 'sk',
    continent: 'europe',
    name: { en: 'Slovakia', sl: 'Slovaška' },
    capital: { en: 'Bratislava', sl: 'Bratislava' },
    aliases: ['Slovak Republic', 'Slovaška republika'],
    neighbours: ['cz', 'pl', 'ua', 'hu', 'at'],
    fact: {
      en: 'The white double cross stands on three blue hills: Tatra, Matra and Fatra.',
      sl: 'Beli dvojni križ stoji na treh modrih gričih, ki predstavljajo Tatre, Matro in Fatro.',
    },
  },
  {
    code: 'si',
    continent: 'europe',
    name: { en: 'Slovenia', sl: 'Slovenija' },
    capital: { en: 'Ljubljana', sl: 'Ljubljana' },
    neighbours: ['it', 'at', 'hu', 'hr'],
    fact: {
      en: 'The mountain on the shield is Triglav, with three golden stars above it.',
      sl: 'Gora na grbu je Triglav, nad njim pa so tri zlate zvezde.',
    },
  },
  {
    code: 'es',
    continent: 'europe',
    name: { en: 'Spain', sl: 'Španija' },
    capital: { en: 'Madrid', sl: 'Madrid' },
    neighbours: ['pt', 'fr', 'ad', 'ma'],
    fact: {
      en: 'The columns beside the shield are the Pillars of Hercules at Gibraltar. Think flamenco and paella.',
      sl: 'Stebra ob grbu sta Herkulova stebra pri Gibraltarju. Pomisli na flamenko in paeljo.',
    },
  },
  {
    code: 'se',
    continent: 'europe',
    name: { en: 'Sweden', sl: 'Švedska' },
    capital: { en: 'Stockholm', sl: 'Stockholm' },
    neighbours: ['no', 'fi'],
    fact: {
      en: 'A golden cross on blue. Home of IKEA and ABBA.',
      sl: 'Zlat križ na modri podlagi. Domovina Ikee in skupine ABBA.',
    },
  },
  {
    code: 'ch',
    continent: 'europe',
    name: { en: 'Switzerland', sl: 'Švica' },
    capital: { en: 'Bern', sl: 'Bern' },
    neighbours: ['de', 'fr', 'it', 'at', 'li'],
    fact: {
      en: 'One of only two square national flags. Swap its colours and you get the Red Cross emblem.',
      sl: 'Ena od samo dveh kvadratnih državnih zastav. Če zamenjaš barvi, dobiš znak Rdečega križa.',
    },
  },
  {
    code: 'tr',
    continent: 'europe',
    name: { en: 'Turkey', sl: 'Turčija' },
    capital: { en: 'Ankara', sl: 'Ankara' },
    aliases: ['Türkiye'],
    neighbours: ['gr', 'bg', 'ge', 'am', 'az', 'ir', 'iq', 'sy'],
    fact: {
      en: 'The crescent and star already flew over the Ottoman Empire. The country lies on two continents.',
      sl: 'Polmesec in zvezda sta krasila že zastavo Osmanskega cesarstva. Država leži na dveh celinah.',
    },
  },
  {
    code: 'ua',
    continent: 'europe',
    name: { en: 'Ukraine', sl: 'Ukrajina' },
    capital: { en: 'Kyiv', sl: 'Kijev' },
    neighbours: ['pl', 'sk', 'hu', 'ro', 'md', 'by', 'ru'],
    fact: {
      en: 'Blue sky over golden wheat fields. The largest country that lies entirely in Europe.',
      sl: 'Modro nebo nad zlatimi žitnimi polji. Največja država, ki v celoti leži v Evropi.',
    },
  },
  {
    code: 'gb',
    continent: 'europe',
    name: { en: 'United Kingdom', sl: 'Združeno kraljestvo' },
    capital: { en: 'London', sl: 'London' },
    aliases: ['UK', 'Great Britain', 'Britain', 'GB', 'Velika Britanija', 'Britanija', 'VB', 'ZK'],
    neighbours: ['ie'],
    fact: {
      en: 'It combines the crosses of St George, St Andrew and St Patrick.',
      sl: 'Združuje križe svetega Jurija, svetega Andreja in svetega Patrika.',
    },
  },
  {
    code: 'va',
    continent: 'europe',
    name: { en: 'Vatican City', sl: 'Vatikan' },
    capital: { en: 'Vatican City', sl: 'Vatikan' },
    aliases: ['Vatican', 'Holy See', 'Sveti sedež', 'Vatikanska mestna država', 'Vatican City State'],
    neighbours: ['it'],
    fact: {
      en: 'The crossed keys belong to St Peter. The smallest country in the world.',
      sl: 'Prekrižana ključa pripadata svetemu Petru. Najmanjša država na svetu.',
    },
  },
]

/** Neighbours that are not in the game yet. Remove an entry once its country is added above. */
export const EXTRA_NAMES: Record<string, Localized> = {
  am: { en: 'Armenia', sl: 'Armenija' },
  az: { en: 'Azerbaijan', sl: 'Azerbajdžan' },
  cn: { en: 'China', sl: 'Kitajska' },
  ge: { en: 'Georgia', sl: 'Gruzija' },
  iq: { en: 'Iraq', sl: 'Irak' },
  ir: { en: 'Iran', sl: 'Iran' },
  kp: { en: 'North Korea', sl: 'Severna Koreja' },
  kz: { en: 'Kazakhstan', sl: 'Kazahstan' },
  ma: { en: 'Morocco', sl: 'Maroko' },
  mn: { en: 'Mongolia', sl: 'Mongolija' },
  sy: { en: 'Syria', sl: 'Sirija' },
}

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export function countryByCode(code: string): Country {
  const country = BY_CODE.get(code)
  if (!country) throw new Error(`Unknown country code: ${code}`)
  return country
}

export function nameOf(code: string, lang: Lang): string {
  const name = BY_CODE.get(code)?.name ?? EXTRA_NAMES[code]
  if (!name) throw new Error(`No name for country code: ${code}`)
  return name[lang]
}
