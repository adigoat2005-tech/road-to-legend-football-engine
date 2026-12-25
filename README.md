# Road to Legend — Football Engine

**Public v0.2.0 · MIT (engine code only)**

A compact football simulation library extracted from the actual Road to Legend v24 codebase. It separates match mechanics from the game's rendering, branding, career interface and asset packs. Use it to prototype a sports simulation or validate a game's match logic without a graphics engine.

## Interactive browser demo

Open the [Engine Lab](https://adigoat2005-tech.github.io/road-to-legend-football-engine/) to explore seeded matches, six tactical shapes, shootouts, and game-rule decisions in your browser. This demo runs the same four engine modules directly, with no server or external assets.

To run the demo locally, serve this repository from a static HTTP server (for example, `python -m http.server 8000`), then visit `http://localhost:8000/`.

## Quick start

Requirements: Node.js 20 or newer. The core has no npm runtime dependencies and runs offline.

```sh
npm test
npm run demo -- fixture-001
```

To use it from an ES module:

```js
import { MatchRules, FootballRules, TacticalAI, GoalkeeperPhysics } from './src/index.js';

const match = MatchRules.simulateRemainder({
  currentMinute: 45, targetMinute: 90, score: [1, 0],
  homeRating: 77, awayRating: 75,
  userOnHomeTeam: true, userPosition: 'ST', seed: 'fixture-001'
});
console.log(match.score, match.events);
console.log(TacticalAI.getFormation('high-press'));
console.log(FootballRules.classifyOutOfPlay({x: 0, z: 35, lastTouchTeam: 0}));
```

The same seed and inputs produce the same events. Ratings and probabilities are game heuristics, not real-world predictions.

## TypeScript support

Version 0.2 adds bundled declaration types for all four engine module objects, along with a strict TypeScript consumer example. No runtime dependency was introduced.

For development, install the pinned, dev-only compiler and run:

```sh
npm ci
npm run check:types
```

See [examples/typed-consumer.mts](examples/typed-consumer.mts). When you use this package from a local checkout, TypeScript resolves the declarations automatically. The library is available from source only, not the npm registry.

## What is inside

| Module | Responsibilities |
| --- | --- |
| FootballRules | Pitch geometry, ball crossing, post and bar impacts, offside phases, restart decisions, handball, fouls, cards, substitutions |
| MatchRules | Match and period clocks, goal attribution, remaining-time simulation, seeded penalty shootouts, free-ball movement |
| TacticalAI | Six tactical profiles, abstract formation slots, player skill profiles, positioning, pass and action heuristics |
| GoalkeeperPhysics | Contact classification, abstract dive poses, deflection vectors |

The public API exports these four module objects. No game authentication, external data, remote APIs, real club rosters, player photos, audio, graphics, Android or Windows binaries are included. The original game remains unchanged.

## Coordinate and input contract

Pitch positions use metres: X runs along the pitch, Z across, Y upwards. The 105 × 68 m pitch has origin at midfield. Team `0` is home, team `1` is away. Home attacks positive X in the first half, reverses in the second. For `getFormation`, X and Z are normalized tactic positions, not metre coordinates. Time and ratings should be finite; use ratings 1–100 unless a method documents a narrower range. Ball objects have `pos` and `vel` vectors with x, y and z numbers; `advanceLooseBall` and `rebound` mutate an existing ball. Use small non-negative finite time steps. Do not pass unvalidated untrusted objects to low-level helpers.

See [API notes](docs/API.md) for example calls, return values and limits. See [release review](docs/RELEASE_REVIEW.md) for the evidence and remaining checks.

## Test or contribute

New to the engine? Use the [five-minute testing guide](TESTING.md). Real bug reports, device compatibility feedback and focused improvements are welcome. Read the [contributor guide](CONTRIBUTING.md) before opening a pull request.

## Development

Run `npm test` after changes. The GitHub Actions workflow runs 58 regression tests, the CLI demo and strict type checks against Node 20, 22 and 24. Check the [current workflow status](https://github.com/adigoat2005-tech/road-to-legend-football-engine/actions). See [CONTRIBUTING](CONTRIBUTING.md) for a short development guide. `docs/source-provenance.json` records the exact recovered source hashes and changes.

## License and scope

The eligible original engine code and accompanying documentation are licensed under [MIT](LICENSE); public-domain algorithm sources are acknowledged in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The full Road to Legend game, its original assets and unrelated creative works are not part of this license or release. The engine source is public on GitHub; no npm package has been published. `private: true` remains enabled to prevent accidental npm publishing.
