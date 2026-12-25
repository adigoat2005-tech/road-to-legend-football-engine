# Contributing

Road to Legend Football Engine is an early public, MIT-licensed, dependency-free JavaScript library. Contributions to the engine and browser demo are welcome. The full game and its assets are not part of this project.

## Start here

- Try the [five-minute testing guide](TESTING.md) using the [Engine Lab](https://adigoat2005-tech.github.io/road-to-legend-football-engine/).
- Search the [open issues](https://github.com/adigoat2005-tech/road-to-legend-football-engine/issues) before reporting a problem.
- For bugs, include exact inputs, the seed if relevant, expected behavior, actual behavior, runtime/browser and version.
- For larger changes, open an issue describing the intended improvement before investing time in a patch.

## Make a change

1. Fork the repository, clone your fork and create a focused branch.
2. Run `npm test` and `npm run demo -- fixture-001` before editing. Run `npm ci` and `npm run check:types` for TypeScript declarations.
3. Implement one improvement and add a relevant regression test. If changing the browser demo, test its affected controls and describe your browser/device.
4. Run the tests again and open a pull request. Link a related issue when there is one. Explain API or behavior changes and known limitations.

## Useful first contributions

These are scoped opportunities, not claimed failures unless reproduced:

- **Mobile compatibility**: test the Engine Lab on a real Android or iOS browser. Document a specific observed result and screen size; if something breaks, propose a minimal fix.
- **Keyboard accessibility**: verify focus order, visible focus, and tab navigation. Provide the exact keystrokes and expected/actual results.
- **Boundary coverage**: add mirrored and near-line rules cases not already covered by `test/engine.test.js`, with clear expectations.
- **Developer ergonomics**: extend the existing TypeScript consumer examples for experimental helpers and verify type contracts.

Keep the four engine modules separate from rendering and external assets. Include only code and media you can license under applicable terms. No secrets, personal information, protected game assets, or copied code without attribution. Do not submit trivial, automated or artificially split changes to inflate contribution counts.

Review is based on actual technical value, correctness and reproducibility. Please avoid public disclosure of vulnerability details; contact a maintainer through an appropriate private channel if one is available.
