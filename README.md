# Guess the country / Ugani državo

A quiz about flags and capital cities of Europe and Asia, in English and Slovene. Answers are typed or pinned on a map, alone or 1 v 1 against a friend.

React, TypeScript and Vite. Netlify deploys the `main` branch.

```sh
npm install
npm run dev     # local development, including the 1 v 1 server
npm test        # answers, scoring, statistics, lobbies and country data
npm run build   # type check and production build in dist/
npm run map     # redraw src/data/maps/, only needed after changing the script
```

## How it fits together

- `src/lib/setup.ts` describes a game: quiz, region, way of answering, rules and length. `src/lib/game.ts` holds the rules and scoring.
- 1 v 1 uses a Netlify Function (`netlify/functions/lobby.mts`, rules in `netlify/lobby.ts`) and Netlify Blobs. Browsers ask for news every 1.5 seconds. A daily function deletes abandoned lobbies.
- Statistics, best scores and settings stay in the player's browser.

## Adding a continent

1. Create `src/data/<continent>.ts` and add it to `COUNTRIES` and `Continent` in `src/data/countries.ts`. Flags are found by the country code.
2. Add the region to `src/lib/setup.ts`, its name to `src/i18n.ts`, and its loader and zoom to `src/components/PinMap.tsx`.
3. Add its map to `scripts/build-map.mjs` and run `npm run map`.

The tests check that neighbours match in both directions, that hints don't give away the answer, and that every country is on its map.

## Credits

Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Maps: [Natural Earth](https://www.naturalearthdata.com) (public domain). Crimea and Northern Cyprus are shown as parts of Ukraine and Cyprus.
