# Guess the country / Ugani državo

A flag quiz in English and Slovene, built with React, TypeScript and Vite. Netlify deploys the `main` branch.

```sh
npm install
npm run dev     # local development
npm test        # answer matching, scoring and country data
npm run build   # type check and production build in dist/
npm run map     # redraw src/data/maps/europe.json, only needed after changing the script
```

## Adding countries

1. Add the countries to `src/data/countries.ts`. Flags are found by the country code.
2. For a new continent, extend `Continent` there and add a choice of continent in `src/App.tsx`.
3. For "Pin on the map", add the continent to `scripts/build-map.mjs` and load its map in `src/components/PinMap.tsx`.

The tests check that neighbours match in both directions and that facts don't give away the answer.

## Credits

Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Map: [Natural Earth](https://www.naturalearthdata.com) (public domain).
