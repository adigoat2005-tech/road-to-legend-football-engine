# Contributor guide (draft)

The engine-only MIT license is approved. This package is still a private release candidate; repository publication requires separate owner authorization.

After an approved public release, contributors should open an issue explaining the real problem or improvement. Include a minimal reproduction, expected behavior, and environment. For a pull request, make one focused change, add a relevant regression test, run `npm test` and keep changes to the four core modules separate from rendering or media. Explain any changes to the public API. Avoid third-party asset imports, personal information, secrets or unverifiable code provenance. Do not submit automated or trivial changes just to increase contribution counts.

Good initial issue candidates (not claimed defects until reproduced):

- Add a documented, validated ball integration boundary and tests for unusual time steps.
- Verify first/second-half offside and restart symmetry for additional edge cases.
- Document the experimental positioning and passing inputs and add consumer examples.
- Provide a small, original browser-based demo that uses the library without a renderer dependency.
- Add versioned TypeScript declarations and a stable API compatibility policy.

Owners review actual contributions on merit. Report security concerns privately to the maintainer after the owner establishes a contact process; do not post exploit details publicly.
