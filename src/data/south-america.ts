import type { Country } from './countries'

export const SOUTH_AMERICA: Country[] = [
  {
    code: 'ar',
    continent: 'southAmerica',
    name: { en: 'Argentina', sl: 'Argentina' },
    capital: { en: 'Buenos Aires', sl: 'Buenos Aires' },
    neighbours: ['cl', 'bo', 'py', 'br', 'uy'],
    fact: {
      en: 'A golden sun with a face between light blue stripes. Home of tango, steaks and Lionel Messi.',
      sl: 'Zlato sonce z obrazom med svetlo modrima progama. Domovina tanga, zrezkov in Lionela Messija.',
    },
    capitalFact: {
      en: 'The birthplace of tango. Its name means good airs.',
      sl: 'Rojstni kraj tanga. Ime pomeni dober zrak.',
    },
  },
  {
    code: 'bo',
    continent: 'southAmerica',
    name: { en: 'Bolivia', sl: 'Bolivija' },
    capital: { en: 'Sucre', sl: 'Sucre' },
    capitalAliases: ['La Paz'],
    neighbours: ['pe', 'br', 'py', 'ar', 'cl'],
    fact: {
      en: 'Red, yellow and green. It has the largest salt flat in the world, and a navy without a sea.',
      sl: 'Rdeča, rumena in zelena. Ima največjo slano ravnino na svetu in mornarico brez morja.',
    },
    capitalFact: {
      en: 'The constitutional capital, a white city. The government sits in another city, high in the Andes.',
      sl: 'Glavno mesto po ustavi, znano kot belo mesto. Vlada je v drugem mestu, visoko v Andih.',
    },
  },
  {
    code: 'br',
    continent: 'southAmerica',
    name: { en: 'Brazil', sl: 'Brazilija' },
    capital: { en: 'Brasília', sl: 'Brasilia' },
    neighbours: ['co', 've', 'gy', 'sr', 'gf', 'uy', 'ar', 'py', 'bo', 'pe'],
    fact: {
      en: 'A starry night sky with the words “Order and Progress”. The largest country in South America.',
      sl: 'Zvezdnato nočno nebo z napisom »Red in napredek«. Največja država v Južni Ameriki.',
    },
    capitalFact: {
      en: 'Built from nothing in under four years. From the air it looks like an aeroplane.',
      sl: 'Zgradili so ga iz nič v manj kot štirih letih. Iz zraka je videti kot letalo.',
    },
  },
  {
    code: 'cl',
    continent: 'southAmerica',
    name: { en: 'Chile', sl: 'Čile' },
    capital: { en: 'Santiago', sl: 'Santiago' },
    capitalAliases: ['Santiago de Chile'],
    neighbours: ['pe', 'bo', 'ar'],
    fact: {
      en: 'A white star in a blue square. A long, narrow country with the Atacama Desert.',
      sl: 'Bela zvezda v modrem kvadratu. Dolga in ozka država s puščavo Atacama.',
    },
    capitalFact: {
      en: 'It lies in a valley with a view of the snowy Andes and is named after St James.',
      sl: 'Leži v dolini s pogledom na zasnežene Ande, ime pa ima po svetem Jakobu.',
    },
  },
  {
    code: 'co',
    continent: 'southAmerica',
    name: { en: 'Colombia', sl: 'Kolumbija' },
    capital: { en: 'Bogotá', sl: 'Bogota' },
    neighbours: ['pa', 've', 'br', 'pe', 'ec'],
    fact: {
      en: 'The yellow stripe is as wide as the other two together. Known for coffee, emeralds and Shakira.',
      sl: 'Rumena proga je široka kot drugi dve skupaj. Znana po kavi, smaragdih in Shakiri.',
    },
    capitalFact: {
      en: 'More than 2,600 m up in the Andes, with a famous gold museum.',
      sl: 'Več kot 2600 m visoko v Andih, s slavnim muzejem zlata.',
    },
  },
  {
    code: 'ec',
    continent: 'southAmerica',
    name: { en: 'Ecuador', sl: 'Ekvador' },
    capital: { en: 'Quito', sl: 'Quito' },
    capitalAliases: ['Kito'],
    neighbours: ['co', 'pe'],
    fact: {
      en: 'Like the Colombian flag, but with a condor on the coat of arms. The Galápagos Islands are part of it.',
      sl: 'Kot kolumbijska zastava, le s kondorjem na grbu. Sem spadajo Galapaški otoki.',
    },
    capitalFact: {
      en: 'About 2,850 m up, and only some 25 km from the equator.',
      sl: 'Približno 2850 m visoko in le kakih 25 km od ekvatorja.',
    },
  },
  {
    code: 'gy',
    continent: 'southAmerica',
    name: { en: 'Guyana', sl: 'Gvajana' },
    capital: { en: 'Georgetown', sl: 'Georgetown' },
    neighbours: ['ve', 'br', 'sr'],
    fact: {
      en: 'A golden arrowhead on green. The only country in South America where English is the official language.',
      sl: 'Zlata puščica na zeleni. Edina država v Južni Ameriki, kjer je angleščina uradni jezik.',
    },
    capitalFact: {
      en: 'It lies below sea level at high tide and has a tall wooden cathedral. Named after a British king.',
      sl: 'Ob plimi leži pod morsko gladino, ima pa visoko leseno katedralo. Imenovano po britanskem kralju.',
    },
  },
  {
    code: 'py',
    continent: 'southAmerica',
    name: { en: 'Paraguay', sl: 'Paragvaj' },
    capital: { en: 'Asunción', sl: 'Asuncion' },
    neighbours: ['bo', 'br', 'ar'],
    fact: {
      en: 'The only national flag with a different emblem on each side. Most people here speak Guaraní.',
      sl: 'Edina državna zastava z drugačnim grbom na vsaki strani. Večina tu govori gvaransko.',
    },
    capitalFact: {
      en: 'Its Spanish name refers to the Assumption of Mary. It lies on a river, across from Argentina.',
      sl: 'Špansko ime pomeni Marijino vnebovzetje. Leži ob reki, nasproti Argentine.',
    },
  },
  {
    code: 'pe',
    continent: 'southAmerica',
    name: { en: 'Peru', sl: 'Peru' },
    capital: { en: 'Lima', sl: 'Lima' },
    neighbours: ['ec', 'co', 'br', 'bo', 'cl'],
    fact: {
      en: 'Red, white and red. Home of Machu Picchu and the Nazca Lines.',
      sl: 'Rdeča, bela in rdeča. Tu so Machu Picchu in črte v Nazci.',
    },
    capitalFact: {
      en: 'A Pacific city where it almost never rains, known for ceviche.',
      sl: 'Mesto ob Tihem oceanu, kjer skoraj nikoli ne dežuje, znano po jedi ceviche.',
    },
  },
  {
    code: 'sr',
    continent: 'southAmerica',
    name: { en: 'Suriname', sl: 'Surinam' },
    capital: { en: 'Paramaribo', sl: 'Paramaribo' },
    neighbours: ['gy', 'br', 'gf'],
    fact: {
      en: 'A yellow star on a red stripe. The smallest country in South America, where Dutch is spoken.',
      sl: 'Rumena zvezda na rdeči progi. Najmanjša država v Južni Ameriki, kjer govorijo nizozemsko.',
    },
    capitalFact: {
      en: 'White wooden houses built by the Dutch. A mosque and a synagogue stand side by side.',
      sl: 'Bele lesene hiše, ki so jih zgradili Nizozemci. Mošeja in sinagoga stojita druga ob drugi.',
    },
  },
  {
    code: 'uy',
    continent: 'southAmerica',
    name: { en: 'Uruguay', sl: 'Urugvaj' },
    capital: { en: 'Montevideo', sl: 'Montevideo' },
    neighbours: ['ar', 'br'],
    fact: {
      en: 'Nine stripes and a sun with a face. It won the first football World Cup in 1930.',
      sl: 'Devet prog in sonce z obrazom. Leta 1930 je osvojila prvo svetovno prvenstvo v nogometu.',
    },
    capitalFact: {
      en: 'The first football World Cup was played here, across the wide river from Buenos Aires.',
      sl: 'Tu je bilo prvo svetovno prvenstvo v nogometu, čez široko reko pa je Buenos Aires.',
    },
  },
  {
    code: 've',
    continent: 'southAmerica',
    name: { en: 'Venezuela', sl: 'Venezuela' },
    capital: { en: 'Caracas', sl: 'Caracas' },
    capitalAliases: ['Karakas'],
    neighbours: ['co', 'br', 'gy'],
    fact: {
      en: 'Yellow, blue and red with an arc of eight stars. Angel Falls, the highest in the world, are here.',
      sl: 'Rumena, modra in rdeča z lokom osmih zvezd. Tu je Angelov slap, najvišji na svetu.',
    },
    capitalFact: {
      en: 'The birthplace of Simón Bolívar, in a valley under Mount Ávila.',
      sl: 'Rojstni kraj Simóna Bolívarja, v dolini pod goro Ávila.',
    },
  },
]
