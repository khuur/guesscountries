# Guess the country / Ugani državo

A quiz about the flags and capital cities of 197 countries and 28 territories, in English and Slovene. Answers are typed or pinned on a map, alone or with up to seven friends. Anybody can also watch the rooms that are open.

- More games: flags that look alike, picking the right flag out of six, shapes of countries, neighbours, "Which is bigger?" and a mix of them.
- Alone: a daily challenge that is the same for everybody, learning the weak countries, flash cards, badges, statistics and a page about each country.
- In a room: rules chosen by the host, teams, a head start for some players, reactions and a score over all games.

React, TypeScript and Vite. Netlify deploys the `main` branch.

```sh
npm install
npm run dev     # local development, including the server for rooms
npm test        # answers, scoring, statistics, rooms and country data
npm run build   # type check and production build in dist/
npm run map     # redraw src/data/maps/ and outlines.json, only needed after changing the script
```

## How it fits together

- `src/lib/setup.ts` describes a game: quiz, continents, way of answering, rules, length and limits. `src/lib/question.ts` turns it and a list of countries into questions, the same on every device. `src/lib/game.ts` holds the rules and scoring. A hint costs points, and also the bonus for speed or the extra seconds.
- Games with friends use a Netlify Function (`netlify/functions/lobby.mts`, rules in `netlify/lobby.ts`) and Netlify Blobs. The code calls a room a lobby. It has up to 8 players and stays open for any number of games. The player who came first is the host, who chooses and starts them, can remove a player and can hand the role over. Browsers ask for news every 1.5 seconds. A daily function deletes abandoned rooms.
- A room's code is one short word from `src/lib/words.ts`. `netlify/functions/rooms.mts` lists the open rooms. The host can make a room private, so that people need the code, and can forbid watching. People who watch take no seat. Everybody but the host can say they are ready, and the host is warned when starting without them.
- The interface uses Lucide icons, Radix dialogs, NumberFlow for the score and canvas-confetti.
- On phones the game fills the space above the keyboard: `src/lib/viewport.ts` measures it, and the last part of `src/styles.css` lays it out.
- `src/lib/daily.ts` picks the ten flags of the day from the date, without a server.
- `src/lib/version.ts` looks every five minutes whether a newer version is online, and the page then offers to refresh, but never during a game.
- Statistics, badges, best scores and settings stay in the player's browser.

## Changing countries

Countries are in `src/data/<continent>.ts`, territories in `src/data/territories.ts`, and people and areas in `src/data/numbers.ts`. Flags are found by the country code. A new country also needs its numeric code in `scripts/build-map.mjs`, followed by `npm run map`. Each continent has its own map, and Europe with Asia has one too. Every other combination uses the world map, which is also the only one with territories.

The tests check that neighbours match in both directions, that hints don't give away the answer, and that every country is on its maps.

## Credits

Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Maps: [Natural Earth](https://www.naturalearthdata.com) (public domain). Crimea, Northern Cyprus and Somaliland are shown as parts of Ukraine, Cyprus and Somalia. Western Sahara is shown as land outside the game. People: [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) (CC BY 4.0). Areas: [mledoze/countries](https://github.com/mledoze/countries) (ODbL).
