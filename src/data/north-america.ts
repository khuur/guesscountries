import type { Country } from './countries'

export const NORTH_AMERICA: Country[] = [
  {
    code: 'ag',
    continent: 'northAmerica',
    name: { en: 'Antigua and Barbuda', sl: 'Antigva in Barbuda' },
    capital: { en: "Saint John's", sl: "Saint John's" },
    capitalAliases: ["St John's"],
    neighbours: [],
    fact: {
      en: 'A rising sun in a V shape. Two Caribbean islands said to have a beach for every day of the year.',
      sl: 'Vzhajajoče sonce v obliki črke V. Dva karibska otoka, ki imata menda plažo za vsak dan v letu.',
    },
    capitalFact: {
      en: 'A cruise port in the Caribbean, named after an apostle.',
      sl: 'Karibsko pristanišče za križarke z imenom po apostolu.',
    },
  },
  {
    code: 'bs',
    continent: 'northAmerica',
    name: { en: 'The Bahamas', sl: 'Bahami' },
    capital: { en: 'Nassau', sl: 'Nassau' },
    neighbours: [],
    fact: {
      en: 'Aquamarine and gold with a black triangle. About 700 islands, close to Florida.',
      sl: 'Turkizna in zlata s črnim trikotnikom. Približno 700 otokov blizu Floride.',
    },
    capitalFact: {
      en: 'Once a pirate republic, where Blackbeard was at home.',
      sl: 'Nekoč piratska republika, kjer je bil doma Črnobradec.',
    },
  },
  {
    code: 'bb',
    continent: 'northAmerica',
    name: { en: 'Barbados', sl: 'Barbados' },
    capital: { en: 'Bridgetown', sl: 'Bridgetown' },
    neighbours: [],
    fact: {
      en: 'A black trident head on yellow. Birthplace of Rihanna, and a republic since 2021.',
      sl: 'Črna konica trizoba na rumeni. Rojstni kraj Rihanne, od leta 2021 republika.',
    },
    capitalFact: {
      en: 'Its English name says that it grew up around a bridge.',
      sl: 'Angleško ime pove, da je zraslo ob mostu.',
    },
  },
  {
    code: 'bz',
    continent: 'northAmerica',
    name: { en: 'Belize', sl: 'Belize' },
    capital: { en: 'Belmopan', sl: 'Belmopan' },
    neighbours: ['mx', 'gt'],
    fact: {
      en: 'Two men under a mahogany tree. The only country in Central America where English is the official language.',
      sl: 'Dva moška pod mahagonijem. Edina država v Srednji Ameriki, kjer je angleščina uradni jezik.',
    },
    capitalFact: {
      en: 'A tiny inland capital, built after a hurricane destroyed much of the old one in 1961.',
      sl: 'Majhno glavno mesto v notranjosti, zgrajeno, ker je leta 1961 staro močno poškodoval orkan.',
    },
  },
  {
    code: 'ca',
    continent: 'northAmerica',
    name: { en: 'Canada', sl: 'Kanada' },
    capital: { en: 'Ottawa', sl: 'Ottawa' },
    neighbours: ['us'],
    fact: {
      en: 'A red maple leaf. The second-largest country in the world.',
      sl: 'Rdeč javorjev list. Druga največja država na svetu.',
    },
    capitalFact: {
      en: 'Neither Toronto nor Montreal. In winter people skate on its canal.',
      sl: 'Ne Toronto ne Montreal. Pozimi ljudje drsajo po njegovem kanalu.',
    },
  },
  {
    code: 'cr',
    continent: 'northAmerica',
    name: { en: 'Costa Rica', sl: 'Kostarika' },
    capital: { en: 'San José', sl: 'San Jose' },
    neighbours: ['ni', 'pa'],
    fact: {
      en: 'Blue, white and red stripes. It has had no army since 1948.',
      sl: 'Modre, bele in rdeča proga. Že od leta 1948 nima vojske.',
    },
    capitalFact: {
      en: 'A highland city whose Spanish name honours the husband of Mary.',
      sl: 'Mesto v višavju s španskim imenom po Marijinem možu.',
    },
  },
  {
    code: 'cu',
    continent: 'northAmerica',
    name: { en: 'Cuba', sl: 'Kuba' },
    capital: { en: 'Havana', sl: 'Havana' },
    neighbours: [],
    fact: {
      en: 'A white star in a red triangle. Known for cigars, salsa and old American cars.',
      sl: 'Bela zvezda v rdečem trikotniku. Znana po cigarah, salsi in starih ameriških avtomobilih.',
    },
    capitalFact: {
      en: 'Known for its seafront road, the Malecón, and old cars from the 1950s.',
      sl: 'Znano po obalni cesti Malecón in starih avtomobilih iz petdesetih let.',
    },
  },
  {
    code: 'dm',
    continent: 'northAmerica',
    name: { en: 'Dominica', sl: 'Dominika' },
    capital: { en: 'Roseau', sl: 'Roseau' },
    neighbours: [],
    fact: {
      en: 'A green and purple parrot in the middle. A mountainous Caribbean island with a boiling lake.',
      sl: 'Na sredini je zeleno-vijoličasta papiga. Gorat karibski otok z vrelim jezerom.',
    },
    capitalFact: {
      en: 'A small port whose French name means reed.',
      sl: 'Majhno pristanišče, katerega francosko ime pomeni trst.',
    },
  },
  {
    code: 'do',
    continent: 'northAmerica',
    name: { en: 'Dominican Republic', sl: 'Dominikanska republika' },
    capital: { en: 'Santo Domingo', sl: 'Santo Domingo' },
    aliases: ['Dominikana'],
    neighbours: ['ht'],
    fact: {
      en: 'The only national flag with a Bible on it. It shares an island with Haiti.',
      sl: 'Edina državna zastava s Svetim pismom. Otok si deli s Haitijem.',
    },
    capitalFact: {
      en: 'The oldest European city in the Americas that has been lived in ever since.',
      sl: 'Najstarejše evropsko mesto v Ameriki, ki je ves čas naseljeno.',
    },
  },
  {
    code: 'sv',
    continent: 'northAmerica',
    name: { en: 'El Salvador', sl: 'Salvador' },
    capital: { en: 'San Salvador', sl: 'San Salvador' },
    neighbours: ['gt', 'hn'],
    fact: {
      en: 'Blue, white and blue with a coat of arms. The smallest country in mainland America.',
      sl: 'Modra, bela in modra z grbom. Najmanjša država celinske Amerike.',
    },
    capitalFact: {
      en: 'It lies next to a volcano and is named after the Holy Saviour.',
      sl: 'Leži ob ognjeniku, ime pa ima po svetem odrešeniku.',
    },
  },
  {
    code: 'gd',
    continent: 'northAmerica',
    name: { en: 'Grenada', sl: 'Grenada' },
    capital: { en: "Saint George's", sl: "Saint George's" },
    capitalAliases: ["St George's"],
    neighbours: [],
    fact: {
      en: 'There is a nutmeg on the flag. It is called the Spice Island.',
      sl: 'Na zastavi je muškatni orešček. Pravijo ji otok začimb.',
    },
    capitalFact: {
      en: 'A harbour of colourful houses, named after the patron saint of England.',
      sl: 'Pristanišče s pisanimi hišami, imenovano po zavetniku Anglije.',
    },
  },
  {
    code: 'gt',
    continent: 'northAmerica',
    name: { en: 'Guatemala', sl: 'Gvatemala' },
    capital: { en: 'Guatemala City', sl: 'Gvatemala' },
    capitalAliases: ['Ciudad de Guatemala', 'Guatemala'],
    neighbours: ['mx', 'bz', 'hn', 'sv'],
    fact: {
      en: 'A quetzal, a bird with a very long tail, sits on the coat of arms. Tikal, a city of the Maya, is here.',
      sl: 'Na grbu sedi kecal, ptica z zelo dolgim repom. Tu je majevsko mesto Tikal.',
    },
    capitalFact: {
      en: 'The largest city in Central America, with several volcanoes nearby.',
      sl: 'Največje mesto v Srednji Ameriki, v bližini je več ognjenikov.',
    },
  },
  {
    code: 'ht',
    continent: 'northAmerica',
    name: { en: 'Haiti', sl: 'Haiti' },
    capital: { en: 'Port-au-Prince', sl: 'Port-au-Prince' },
    neighbours: ['do'],
    fact: {
      en: 'Blue over red. The first country founded by former slaves, in 1804.',
      sl: 'Modra nad rdečo. Prva država, ki so jo leta 1804 ustanovili nekdanji sužnji.',
    },
    capitalFact: {
      en: 'Its French name means port of the prince. A strong earthquake hit it in 2010.',
      sl: 'Francosko ime pomeni prinčevo pristanišče. Leta 2010 ga je prizadel hud potres.',
    },
  },
  {
    code: 'hn',
    continent: 'northAmerica',
    name: { en: 'Honduras', sl: 'Honduras' },
    capital: { en: 'Tegucigalpa', sl: 'Tegucigalpa' },
    neighbours: ['gt', 'sv', 'ni'],
    fact: {
      en: 'Five stars for the five countries of an old union. The Maya city of Copán is here.',
      sl: 'Pet zvezd za pet držav nekdanje zveze. Tu je majevsko mesto Copán.',
    },
    capitalFact: {
      en: 'A long name for a mountain city with one of the trickiest airport landings.',
      sl: 'Dolgo ime za gorsko mesto z enim najzahtevnejših pristankov.',
    },
  },
  {
    code: 'jm',
    continent: 'northAmerica',
    name: { en: 'Jamaica', sl: 'Jamajka' },
    capital: { en: 'Kingston', sl: 'Kingston' },
    neighbours: [],
    fact: {
      en: 'A gold diagonal cross on green and black. Home of reggae and Usain Bolt.',
      sl: 'Zlat poševen križ na zeleni in črni. Domovina reggaeja in Usaina Bolta.',
    },
    capitalFact: {
      en: 'The Bob Marley Museum is here.',
      sl: 'Tu je muzej Boba Marleyja.',
    },
  },
  {
    code: 'mx',
    continent: 'northAmerica',
    name: { en: 'Mexico', sl: 'Mehika' },
    capital: { en: 'Mexico City', sl: 'Ciudad de México' },
    capitalAliases: ['Mesto Mehika', 'Mehika', 'Mexico'],
    neighbours: ['us', 'gt', 'bz'],
    fact: {
      en: 'An eagle on a cactus eats a snake. Home of tacos and mariachi.',
      sl: 'Orel na kaktusu jé kačo. Dežela takosov in mariačijev.',
    },
    capitalFact: {
      en: 'Built on the ruins of the Aztec city of Tenochtitlan, in a former lake.',
      sl: 'Zgrajeno na ruševinah azteškega Tenochtitlana, na območju nekdanjega jezera.',
    },
  },
  {
    code: 'ni',
    continent: 'northAmerica',
    name: { en: 'Nicaragua', sl: 'Nikaragva' },
    capital: { en: 'Managua', sl: 'Managua' },
    capitalAliases: ['Managva'],
    neighbours: ['hn', 'cr'],
    fact: {
      en: 'Blue, white and blue with a small rainbow in a triangle. The largest country in Central America.',
      sl: 'Modra, bela in modra z majhno mavrico v trikotniku. Največja država v Srednji Ameriki.',
    },
    capitalFact: {
      en: 'It lies on a lake. An earthquake destroyed its centre in 1972 and it was never fully rebuilt.',
      sl: 'Leži ob jezeru. Središče je leta 1972 uničil potres in ga nikoli niso povsem obnovili.',
    },
  },
  {
    code: 'pa',
    continent: 'northAmerica',
    name: { en: 'Panama', sl: 'Panama' },
    capital: { en: 'Panama City', sl: 'Panama' },
    capitalAliases: ['Ciudad de Panamá'],
    neighbours: ['cr', 'co'],
    fact: {
      en: 'Four quarters with a blue star and a red star. Its canal links two oceans.',
      sl: 'Štiri polja z modro in rdečo zvezdo. Njen prekop povezuje dva oceana.',
    },
    capitalFact: {
      en: 'A city of skyscrapers at the Pacific end of a famous canal.',
      sl: 'Mesto nebotičnikov ob tihomorskem koncu slavnega prekopa.',
    },
  },
  {
    code: 'kn',
    continent: 'northAmerica',
    name: { en: 'Saint Kitts and Nevis', sl: 'Sveti Krištof in Nevis' },
    capital: { en: 'Basseterre', sl: 'Basseterre' },
    aliases: ['St Kitts and Nevis', 'Saint Kitts in Nevis', 'Sveti Kits in Nevis'],
    neighbours: [],
    fact: {
      en: 'Two white stars on a black diagonal stripe. The smallest country in the Americas.',
      sl: 'Dve beli zvezdi na črni poševni progi. Najmanjša država v obeh Amerikah.',
    },
    capitalFact: {
      en: 'Its French name means low land.',
      sl: 'Francosko ime pomeni nizka zemlja.',
    },
  },
  {
    code: 'lc',
    continent: 'northAmerica',
    name: { en: 'Saint Lucia', sl: 'Sveta Lucija' },
    capital: { en: 'Castries', sl: 'Castries' },
    aliases: ['St Lucia', 'Santa Lucia'],
    neighbours: [],
    fact: {
      en: 'The triangles stand for the Pitons, two steep volcanic peaks by the sea.',
      sl: 'Trikotnika predstavljata Pitona, strma vulkanska vrhova ob morju.',
    },
    capitalFact: {
      en: 'Named after a French naval minister. The Nobel laureate Derek Walcott was born here.',
      sl: 'Ime ima po francoskem ministru za mornarico. Tu se je rodil nobelovec Derek Walcott.',
    },
  },
  {
    code: 'vc',
    continent: 'northAmerica',
    name: { en: 'Saint Vincent and the Grenadines', sl: 'Sveti Vincencij in Grenadine' },
    capital: { en: 'Kingstown', sl: 'Kingstown' },
    aliases: ['St Vincent and the Grenadines', 'Saint Vincent', 'St Vincent', 'Sveti Vincencij', 'Sveti Vincent in Grenadine'],
    neighbours: [],
    fact: {
      en: 'Three green diamonds form a V. Parts of Pirates of the Caribbean were filmed here.',
      sl: 'Trije zeleni rombi tvorijo črko V. Tu so snemali dele Piratov s Karibov.',
    },
    capitalFact: {
      en: "It has one of the oldest botanical gardens in the Americas. Its name differs from Jamaica's capital by one letter.",
      sl: 'Ima enega najstarejših botaničnih vrtov v Ameriki. Ime se od glavnega mesta Jamajke loči za eno črko.',
    },
  },
  {
    code: 'tt',
    continent: 'northAmerica',
    name: { en: 'Trinidad and Tobago', sl: 'Trinidad in Tobago' },
    capital: { en: 'Port of Spain', sl: 'Port of Spain' },
    aliases: ['Trinidad'],
    neighbours: [],
    fact: {
      en: 'A black diagonal stripe with white edges on red. The steel drum was invented here.',
      sl: 'Črna poševna proga z belima robovoma na rdeči. Tu so izumili jekleni boben.',
    },
    capitalFact: {
      en: "A Caribbean port with a big carnival and another country's name in its own.",
      sl: 'Karibsko pristanišče z velikim karnevalom in imenom, v katerem je druga država.',
    },
  },
  {
    code: 'us',
    continent: 'northAmerica',
    name: { en: 'United States', sl: 'Združene države Amerike' },
    capital: { en: 'Washington, D.C.', sl: 'Washington, D.C.' },
    capitalAliases: ['Washington'],
    aliases: ['United States of America', 'USA', 'US', 'America', 'Amerika', 'ZDA', 'Združene države'],
    neighbours: ['ca', 'mx'],
    fact: {
      en: 'Fifty stars for the states and thirteen stripes for the first colonies.',
      sl: 'Petdeset zvezd za zvezne države in trinajst prog za prve kolonije.',
    },
    capitalFact: {
      en: 'Not New York. The White House and the Capitol are here.',
      sl: 'Ne New York. Tu sta Bela hiša in Kapitol.',
    },
  },
]
