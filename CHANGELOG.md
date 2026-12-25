# Changelog

## 0.2.0

- Added TypeScript declarations for all four module objects, including documented and experimental helpers.
- Added a strict consumer example and compile-time negative checks for invalid scores, teams, directions and mutation of frozen values.
- Added 18 boundary and behavior regression tests (58 total).
- Pinned TypeScript as a development-only dependency and included type checks in CI.
- The four JavaScript engine modules and their runtime behavior are unchanged. No npm package has been published.

## 0.1.0

- Extracted four core logic modules from Road to Legend v24 into dependency-free ES modules.
- Added deterministic CLI example, documentation, contributor guidance and 40 automated tests.
- Removed one identical duplicate function declaration; corrected a contradictory code comment; retained verified baseline behavior.
- Included engine-only MIT license and third-party algorithm notices.
- Published the engine-only source on GitHub under MIT; npm publishing remains disabled.
- Added Engine Lab, an interactive browser demo of match simulation, tactics, shootouts and rules.
