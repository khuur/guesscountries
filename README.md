# Zastavice

Guess countries by their flags, capitals and shapes. A quiz about the flags and capital cities of 197 countries and 28 territories, in English and Slovene. Answers are typed or pinned on a map, alone or with up to nine friends. Anybody can also watch the rooms that are open.

- More games: flags that look alike, picking the right flag out of six, shapes of countries, neighbours, "Which is bigger?", a flag that shows up bit by bit, putting countries in order, a hidden country with "hot or cold", travelling by land, and a mix of them.
- Alone: a daily challenge that is the same for everybody, an archive of the last 30, learning (a country comes back after 1, 3, 7, 21 and 60 days while you know it), flash cards, challenging a friend with a link, achievements (called badges in the code), statistics and a page about each country.
- In a room: rules chosen by the host, teams, a head start for some players, reactions and a score over all games. A game is won by points, as a knockout, by being first (buzzer) or with bets, and several games can make a tournament. The question can be shown on a TV or a computer (`/?tv=code`).
- Settings: light or dark colours (as on the device by default), sounds, vibration, animations, confetti, installing the page as an app, and moving the statistics to another device with a code.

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
- Games with friends use a Netlify Function (`netlify/functions/lobby.mts`, rules in `netlify/lobby.ts`) and Netlify Blobs. The code calls a room a lobby. It has up to 10 players and stays open for any number of games. The player who came first is the host, who chooses and starts them, can remove a player and can hand the role over. Browsers ask for news every 1.5 seconds. A daily function deletes abandoned rooms.
- In buzzer games and with a big screen all players get the questions together. The server then keeps the time and decides who was first (`live` in `netlify/lobby.ts`), and browsers ask every second.
- A challenge is a link with the game, the seed of its questions and the score to beat (`src/lib/challenge.ts`). Nothing is stored on the server.
- `netlify/functions/transfer.mts` keeps statistics for one day under a code, so another device can fetch them. The daily function deletes what nobody fetched.
- A room's code is one short word from `src/lib/words.ts`. `netlify/functions/rooms.mts` lists the open rooms. The host can make a room private, so that people need the code, and can forbid watching. People who watch take no seat. Everybody but the host can say they are ready, and the host is warned when starting without them.
- The interface uses Lucide icons, Radix dialogs and menus, NumberFlow for the score and canvas-confetti.
- The look follows the design "v8 – pastel, drobni piksli" in Figma. All colours are at the top of `src/styles.css`, light and dark: a pale `--sky` at the top of every page with pixel hills in front of it, white cards with small cut corners (`.px`), `--select` (yellow) for what is chosen and `--action` (coral) only for what the player does next, as a ticket (`TicketButton` in `src/components/Pixel.tsx`). Right and wrong always come with an icon or another shape as well. Older names such as `--band` and `--accent` still point to the new colours.
- The first page has three tabs, Play, Rooms and Me. Flags and capitals have a chip each and the other games are under "More games"; games with friends start in Rooms. The flags on the map are cut into slices that follow a sine curve (`src/components/WavingFlag.tsx`). In the game flags are always flat, and flags never have round corners.
- The logo, the pixel map and the hills are in `src/assets/`, drawn from the design with classes instead of colours, so that light and dark can colour them. The icons for browsers and phones are in `public/`. The name is the same in both languages. Keys in the browser's storage still start with `guess-countries:`, so nobody loses their statistics.
- On phones the game fills the space above the keyboard: `src/lib/viewport.ts` measures it, and the last part of `src/styles.css` lays it out.
- In "Bit by bit" `src/lib/veil.ts` decides in which order the 300 squares open, the same for everybody, and `src/components/Veil.tsx` draws them on a canvas.
- `src/lib/daily.ts` picks the ten flags of the day from the date, without a server. A day played later counts for everything but the days in a row.
- `src/lib/version.ts` looks every five minutes whether a newer version is online, and the page then offers to refresh, but never during a game.
- Only two functions can have a `rateLimit`: Netlify's free plan allows no more.
- `vite.config.ts` writes the time of the build and the commit into the page. They are shown in the corner of the first page and in the settings.
- Statistics, achievements, the archive, best scores and settings stay in the player's browser.

## Changing countries

Countries are in `src/data/<continent>.ts`, territories in `src/data/territories.ts`, and people and areas in `src/data/numbers.ts`. Flags are found by the country code. A new country also needs its numeric code in `scripts/build-map.mjs`, followed by `npm run map`. Each continent has its own map, and Europe with Asia has one too. Every other combination uses the world map, which is also the only one with territories.

The tests check that neighbours match in both directions, that hints don't give away the answer, and that every country is on its maps.

## Credits

Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Maps: [Natural Earth](https://www.naturalearthdata.com) (public domain). Crimea, Northern Cyprus and Somaliland are shown as parts of Ukraine, Cyprus and Somalia. Western Sahara is shown as land outside the game. People: [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) (CC BY 4.0). Areas: [mledoze/countries](https://github.com/mledoze/countries) (ODbL).
