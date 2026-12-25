# Test Road to Legend Football Engine

The current release is [v0.2.0](https://github.com/adigoat2005-tech/road-to-legend-football-engine/releases/tag/v0.2.0). Try the [Engine Lab](https://adigoat2005-tech.github.io/road-to-legend-football-engine/) free in a browser. You don't need to install anything or sign in. Testing takes about five minutes.

## Quick test

Check the following on your own device. Expected outputs were verified on the original demo; v0.2.0 leaves the runtime logic unchanged, using the default input values.

| Mode | Try | Expected |
| --- | --- | --- |
| Match simulator | Home 78, away 75, starting 45', score 1–0, seed `fixture-001`. Run twice. | 1–1, Away goal at 87'. Both runs agree. |
| Match simulator | Set starting minute to 90, score 0–2, simulate. | 0–2 and no further goals. |
| Tactics board | Select High press, then Defensive block. | 4-2-3-1 and 4-5-1, each with 11 positions. |
| Shootout | Home 80, away 75, seed `cup-final`; run twice. | Home wins 4–1; seven kicks recorded. |
| Rules lab | Ball crosses touchline, last touch team 0. | Away throw-in. |
| Rules lab | Ball crosses goal line at 1 metre height. | Crossing result: goal. |
| Rules lab | Attacker X = 31, then 10. | Offside position; then onside position. |
| Rules lab | Foul X = -43, then 0. | Penalty; then direct free kick. |
| Rules lab | Keeper incoming speed 8 m/s. | Smother. |

On a phone, switch between all four modes and check that controls are easy to tap and the pitch stays readable without horizontal scrolling. On a keyboard, use Tab to move between controls and left/right arrow keys to switch tabs. Mobile device and assistive-technology results are especially useful; they have not yet been independently verified.

## What to report

If you observe a mismatch, a usability problem, or a meaningful improvement, [open a GitHub issue](https://github.com/adigoat2005-tech/road-to-legend-football-engine/issues/new/choose).

Include your browser and OS, release version, exact inputs or seed, what happened and what you expected. A screenshot is optional; redact account details and other private content. If all checks pass, a single concise evidence-based compatibility report is welcome, but there's no obligation to file an issue, star, or fork.

## Developer tests

Requires Node.js 20 or later:

```sh
git clone https://github.com/adigoat2005-tech/road-to-legend-football-engine.git
cd road-to-legend-football-engine
npm test
npm run demo -- fixture-001
npm ci
npm run check:types
```

There are 58 regression tests in v0.2.0. If you find a reproducible bug or a missing boundary case, add a focused regression test. See [CONTRIBUTING.md](CONTRIBUTING.md). GitHub checks Node 20, 22, and 24 on commits and pull requests.

This project implements simplified game mechanics, not real-world betting, predictions, or certified officiating.
