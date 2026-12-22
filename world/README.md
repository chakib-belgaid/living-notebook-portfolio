# A sketched world

A prototype for the next chakibbelgaid.com. It is not part of the production build.

- `npm run world` serves it. `npm run world:build` writes `dist/world-preview`.
- The world starts in pencil. Paint soaks in where the visitor goes, and painted things move.
- Scrolling paddles the red sheet, folded as a canoe. "Fly freely" refolds it into wings.
- Each village holds related projects. Text only opens from a living thing, or from Places.
- The sky follows the visitor's time and, through Open-Meteo, the weather in their time zone's city.
- The cloud shows the visit's estimated carbon, from `src/transfer.ts` and `src/compute.ts`.

| File | What it holds |
| --- | --- |
| `ground.ts` | River, hills, village positions, the paint mask, scroll to place |
| `ink.ts` | The shader that turns pencil into watercolor |
| `build.ts` | Village models, baked into a few draws each |
| `world.ts` | Camera, red sheet, weather, frame loop |
| `main.ts` | Scrolling, pages, flight controls, live weather, carbon |

It reuses the paper kit, models and fennec from `../book`.
Not done yet: French, sound, case-study pages, share cards, tests.
