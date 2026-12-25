# Release review — publication approval required

## Evidence and purpose

The source is a private copy of four deterministic logic modules in the latest verified published Road to Legend Site version (v24). The archived source ZIP was verified in the earlier recovery step. The full game and this engine are distinct; this package is not the proposed v25 game, not a new game render, and not a published repository. The project is intended as reusable code for other developers, rather than simply an executable download.

### Rights/provenance gate

- Original simulation files were recovered from the user's existing project archive; exact input hashes and extraction changes are recorded in `source-provenance.json`.
- Excluded all footballer likenesses, club kits and branding media, licensed photos, font files, crowd audio, motion-capture data, Three.js and other vendored runtime assets, binaries, deployment metadata and any local account information.
- No external runtime dependencies or network calls are needed for the four modules. Limited static inspection is not proof of original authorship, legal ownership or comprehensive security.
- The selected code comes from the recovered project. The seeded PRNG/hash implementation was reviewed against public-domain algorithm sources; see THIRD_PARTY_NOTICES.md. The owner must still disclose any known copied code or third-party rights; no comprehensive originality guarantee is made. Numerical pitch parameters and simplified rule logic are not asserted to be an official rules implementation.
- The owner approved MIT for eligible original engine code, with the GitHub handle as the copyright notice. The full game and assets are excluded. A LICENSE file and THIRD_PARTY_NOTICES.md are included. `private: true` remains enabled to prevent accidentally publishing on npm.

### Security and functionality gate

- Tests run locally on a copy; remote repo/game untouched. All shipped test functions are reproducible offline with Node's standard test runner. No account configuration is included; a limited literal-secret scan found no obvious credentials.
- Remaining gates: verify any owner-disclosed third-party rights, additional input validation for experimental helpers, review of the public API and its limitations, a browser consumer demo if desired, CI verification on supported Node versions following actual repository setup, and outside developer feedback. Pin CI actions to vetted commits before production if required by the repository policy.
- No physical Android test or full match visual QA is performed for this library. No full-game compatibility, comprehensive security or vulnerability clearance is implied.

## Local validation — 25 December 2026

- Node 24.24.0: 40/40 automated tests passed; no failures or skips.
- 507 selected function calls compared against the recovered v24 classic-script modules returned identical serialized results, including 100 seeded scenarios each for match simulation, shootouts, offside, keeper contact and skill generation plus six formations and one substitution check. This is a sample, not exhaustive equivalence.
- CLI demo executed for two different seeds.
- Original Site checkout remained clean.

## Publication sequence — no action until authorized

1. Review this release candidate and confirm there are no other known third-party rights in the selected engine code.
2. MIT license choice is approved for engine only. Obtain separate approval to create a public repository, with agreed name and exact contents. Confirm no private files or secrets will be uploaded; do not publish the source archive of the whole game as a substitute.
3. Create the repository with the approved code, README, tests and CI. Verify the actual published commit and CI status. Publish an original demonstration or integration recipe. Avoid any public claims about fund support that has not been granted.
4. Invite honest feedback through appropriate channels only with owner's approval; fix real bugs, write release notes, and track real adoption, such as independent integrations, issue reports, meaningful PRs and package dependents. Never manufacture engagement.
5. When there is evidence of active use and maintenance, review the then-current [Codex for Open Source program](https://developers.openai.com/community/codex-for-oss) and [program terms](https://learn.chatgpt.com/docs/codex-for-oss-terms). The official page currently describes six months of ChatGPT Pro for selected maintainers; approval is discretionary and no fixed account-age threshold is stated. Publishing one new repository does not establish eligibility. Submit only accurate evidence with the owner's separate approval.
