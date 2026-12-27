import type { Country } from './countries'

export const OCEANIA: Country[] = [
  {
    code: 'au',
    continent: 'oceania',
    name: { en: 'Australia', sl: 'Avstralija' },
    capital: { en: 'Canberra', sl: 'Canberra' },
    capitalAliases: ['Kanbera'],
    neighbours: [],
    fact: {
      en: 'A large seven-pointed star under the Union Jack. Home of kangaroos and the Great Barrier Reef.',
      sl: 'Velika sedemkraka zvezda pod britansko zastavo. Dežela kengurujev in Velikega koralnega grebena.',
    },
    capitalFact: {
      en: 'Neither Sydney nor Melbourne. It was built as a compromise between the two.',
      sl: 'Ne Sydney ne Melbourne. Zgradili so ga kot kompromis med njima.',
    },
  },
  {
    code: 'fj',
    continent: 'oceania',
    name: { en: 'Fiji', sl: 'Fidži' },
    capital: { en: 'Suva', sl: 'Suva' },
    neighbours: [],
    fact: {
      en: 'Light blue with the Union Jack and a shield with bananas. It won the first Olympic gold in rugby sevens.',
      sl: 'Svetlo modra z britansko zastavo in ščitom z bananami. Osvojila je prvo olimpijsko zlato v ragbiju sedem.',
    },
    capitalFact: {
      en: 'One of the largest cities on the Pacific islands, and one of the rainiest capitals.',
      sl: 'Eno največjih mest na tihomorskih otokih in eno najbolj deževnih glavnih mest.',
    },
  },
  {
    code: 'ki',
    continent: 'oceania',
    name: { en: 'Kiribati', sl: 'Kiribati' },
    capital: { en: 'Tarawa', sl: 'Tarava' },
    capitalAliases: ['South Tarawa', 'Južna Tarava', 'Bairiki'],
    neighbours: [],
    fact: {
      en: 'A frigatebird flies over a rising sun. The only country that lies in all four hemispheres.',
      sl: 'Fregata leti nad vzhajajočim soncem. Edina država, ki leži na vseh štirih poloblah.',
    },
    capitalFact: {
      en: 'An atoll where a bloody battle was fought in 1943.',
      sl: 'Atol, kjer je bila leta 1943 krvava bitka.',
    },
  },
  {
    code: 'mh',
    continent: 'oceania',
    name: { en: 'Marshall Islands', sl: 'Marshallovi otoki' },
    capital: { en: 'Majuro', sl: 'Majuro' },
    aliases: ['Maršalovi otoki'],
    neighbours: [],
    fact: {
      en: 'An orange and a white ray rise towards a star. Bikini Atoll, which gave a swimsuit its name, is here.',
      sl: 'Oranžen in bel žarek se dvigata proti zvezdi. Tu je atol Bikini, po katerem se imenujejo kopalke.',
    },
    capitalFact: {
      en: 'A narrow atoll with one long road.',
      sl: 'Ozek atol z eno samo dolgo cesto.',
    },
  },
  {
    code: 'fm',
    continent: 'oceania',
    name: { en: 'Micronesia', sl: 'Mikronezija' },
    capital: { en: 'Palikir', sl: 'Palikir' },
    aliases: ['Federated States of Micronesia', 'Federativne države Mikronezije'],
    neighbours: [],
    fact: {
      en: 'Four white stars on light blue, for four island states. On Yap, huge stone discs were used as money.',
      sl: 'Štiri bele zvezde na svetlo modri za štiri otoške zvezne države. Na Japu so bili denar velikanski kamniti koluti.',
    },
    capitalFact: {
      en: 'A small town on the green and very rainy island of Pohnpei.',
      sl: 'Majhen kraj na zelenem in zelo deževnem otoku Pohnpei.',
    },
  },
  {
    code: 'nr',
    continent: 'oceania',
    name: { en: 'Naoero', sl: 'Nauru' },
    capital: { en: 'Yaren', sl: 'Yaren' },
    aliases: ['Nauru', 'Naoero'],
    neighbours: [],
    fact: {
      en: 'A yellow line for the equator and a star just below it. The smallest island country, renamed in 2026.',
      sl: 'Rumena črta za ekvator in zvezda tik pod njo. Najmanjša otoška država, ki je leta 2026 spremenila uradno ime.',
    },
    capitalFact: {
      en: 'Not an official capital, but the district with the parliament and the airport.',
      sl: 'Uradno ni glavno mesto, je pa okrožje s parlamentom in letališčem.',
    },
  },
  {
    code: 'nz',
    continent: 'oceania',
    name: { en: 'New Zealand', sl: 'Nova Zelandija' },
    capital: { en: 'Wellington', sl: 'Wellington' },
    neighbours: [],
    fact: {
      en: 'Four red stars of the Southern Cross. Home of the kiwi, the haka and the Lord of the Rings films.',
      sl: 'Štiri rdeče zvezde Južnega križa. Domovina kivija, hake in filmov o Gospodarju prstanov.',
    },
    capitalFact: {
      en: 'Not Auckland. One of the windiest cities in the world, named after the victor of Waterloo.',
      sl: 'Ne Auckland. Eno najbolj vetrovnih mest na svetu, imenovano po zmagovalcu pri Waterlooju.',
    },
  },
  {
    code: 'pw',
    continent: 'oceania',
    name: { en: 'Palau', sl: 'Palav' },
    capital: { en: 'Ngerulmud', sl: 'Ngerulmud' },
    capitalAliases: ['Melekeok'],
    neighbours: [],
    fact: {
      en: 'A yellow full moon on light blue. Divers love it, and there is a lake full of jellyfish.',
      sl: 'Rumena polna luna na svetlo modri. Obožujejo jo potapljači, ima pa tudi jezero, polno meduz.',
    },
    capitalFact: {
      en: 'The least populated capital in the world, just a few government buildings on a hill.',
      sl: 'Glavno mesto z najmanj prebivalci na svetu, le nekaj vladnih stavb na griču.',
    },
  },
  {
    code: 'pg',
    continent: 'oceania',
    name: { en: 'Papua New Guinea', sl: 'Papua Nova Gvineja' },
    capital: { en: 'Port Moresby', sl: 'Port Moresby' },
    aliases: ['PNG'],
    neighbours: ['id'],
    fact: {
      en: 'A bird of paradise and the Southern Cross. More than 800 languages are spoken here.',
      sl: 'Rajska ptica in Južni križ. Tu govorijo več kot 800 jezikov.',
    },
    capitalFact: {
      en: 'Named after the father of the British captain who mapped the harbour.',
      sl: 'Ime ima po očetu britanskega kapitana, ki je raziskal zaliv.',
    },
  },
  {
    code: 'ws',
    continent: 'oceania',
    name: { en: 'Samoa', sl: 'Samoa' },
    capital: { en: 'Apia', sl: 'Apia' },
    neighbours: [],
    fact: {
      en: 'The Southern Cross in a blue corner on red. In 2011 it skipped a day by moving across the date line.',
      sl: 'Južni križ v modrem kotu na rdeči. Leta 2011 je preskočila en dan in se prestavila čez datumsko mejo.',
    },
    capitalFact: {
      en: 'The writer Robert Louis Stevenson spent his last years near here.',
      sl: 'V bližini je zadnja leta preživel pisatelj Robert Louis Stevenson.',
    },
  },
  {
    code: 'sb',
    continent: 'oceania',
    name: { en: 'Solomon Islands', sl: 'Salomonovi otoki' },
    capital: { en: 'Honiara', sl: 'Honiara' },
    neighbours: [],
    fact: {
      en: 'A thin yellow diagonal between blue and green, with five stars. Named after a king from the Bible.',
      sl: 'Tanka rumena poševnica med modro in zeleno, s petimi zvezdami. Ime ima po svetopisemskem kralju.',
    },
    capitalFact: {
      en: 'On Guadalcanal, an island fought over in the Second World War.',
      sl: 'Na Guadalcanalu, otoku, za katerega so se bojevali v drugi svetovni vojni.',
    },
  },
  {
    code: 'to',
    continent: 'oceania',
    name: { en: 'Tonga', sl: 'Tonga' },
    capital: { en: "Nuku'alofa", sl: "Nuku'alofa" },
    neighbours: [],
    fact: {
      en: 'Red, with a red cross in a white corner. The only kingdom in the Pacific.',
      sl: 'Rdeča, z rdečim križem v belem kotu. Edina kraljevina v Tihem oceanu.',
    },
    capitalFact: {
      en: 'A wooden royal palace stands by the sea. Its name means abode of love.',
      sl: 'Ob morju stoji lesena kraljeva palača. Ime pomeni bivališče ljubezni.',
    },
  },
  {
    code: 'tv',
    continent: 'oceania',
    name: { en: 'Tuvalu', sl: 'Tuvalu' },
    capital: { en: 'Funafuti', sl: 'Funafuti' },
    capitalAliases: ['Vaiaku', 'Fongafale'],
    neighbours: [],
    fact: {
      en: 'Nine stars for nine islands, with the Union Jack. It earns money from its internet address, .tv.',
      sl: 'Devet zvezd za devet otokov in britanska zastava. Služi s svojo spletno končnico .tv.',
    },
    capitalFact: {
      en: 'A very low atoll. People play on the runway when no plane is due.',
      sl: 'Zelo nizek atol. Ko ni letal, se ljudje igrajo na letališki stezi.',
    },
  },
  {
    code: 'vu',
    continent: 'oceania',
    name: { en: 'Vanuatu', sl: 'Vanuatu' },
    capital: { en: 'Port Vila', sl: 'Port Vila' },
    neighbours: [],
    fact: {
      en: "A boar's tusk inside a sideways black and yellow Y. Bungee jumping comes from a ritual here.",
      sl: 'Merjaščev čekan v ležečem črno-rumenem ipsilonu. Od tukajšnjega obreda izvira skok z elastiko.',
    },
    capitalFact: {
      en: "The country's largest town, on the island of Efate. An earthquake damaged it in December 2024.",
      sl: 'Največje mesto v državi, na otoku Efate. Decembra 2024 ga je poškodoval potres.',
    },
  },
]
