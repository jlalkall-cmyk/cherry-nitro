# Cherry Nitro

A cute night-street racer for the phone. Drive deliveries, dodge Officer Waffles, build parts in the garage, and win your rivals' cars.

- `npm install`, then `npm run build` makes the whole game as one file: `docs/index.html`.
- `npm start` serves it at http://127.0.0.1:8090.
- `npm test` plays every level with a robot driver and solves the garage puzzles.
- `node test/play.mjs chromium` (or `webkit`, Safari's engine) plays the built game and saves pictures to `shots/`. It needs Playwright: install it, or set PLAYWRIGHT_FROM to a project that has it.
- `npm run assets` repacks the models after changing anything in `assets/`.

Every number, name and level is in `src/data.js`, including `dedication`, a line shown on the title screen.
Rules (`race.js`, `track.js`, `puzzle.js`) are kept apart from drawing (`world.js`, `car.js`, `lens.js`).

## Where things live now

- `data.js` levels, areas, cars, gadgets, prices. `cups.js` the invitation cups. `talk.js` what rivals say.
- `progress.js` records, stickers, rivals, ranks. `save.js` keeps progress and brings older saves up to date; it must never drop anything.
- `puzzle.js` and `workbench.js` the match-three part building. `partart.js` the part pictures.
