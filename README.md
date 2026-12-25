# Road to Legend — Football Engine

**Release candidate · v0.1.0 · MIT (engine code only)**

A compact football simulation library extracted from the actual Road to Legend v24 codebase. It separates match mechanics from the game's rendering, branding, career interface and asset packs. Use it to prototype a sports simulation or validate a game's match logic without a graphics engine.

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

## Development

Run `npm test` after changes. The included GitHub Actions workflow can run checks on Node 20, 22 and 24 after authorized publication. Only the local Node version has been tested so far. See [CONTRIBUTING](CONTRIBUTING.md) for a short development guide. `docs/source-provenance.json` records the exact recovered source hashes and changes.

## License and scope

The eligible original engine code and accompanying documentation are licensed under [MIT](LICENSE); public-domain algorithm sources are acknowledged in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The full Road to Legend game, its original assets and unrelated creative works are not part of this license or release. The engine has been prepared as a private release candidate; no public repository or npm package has been published. `private: true` remains enabled to prevent accidental npm publishing. This draft is not a claim of acceptance into any funding or subscription program.
