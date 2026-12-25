# Third-party algorithm notices

The MIT license covers the eligible original project code and documentation, not a claim of ownership over pre-existing algorithms or separately licensed work.

## FNV-1a-style seed hash

`src/match-rules.js` uses an FNV-1a-style 32-bit accumulation for JavaScript string code units. The Fowler–Noll–Vo hash design is credited to Glenn Fowler, Landon Curt Noll and Kiem-Phong Vo. See [RFC 9923](https://datatracker.ietf.org/doc/rfc9923/) for the algorithm and its non-cryptographic purpose. This is a description of algorithm similarity; the source ZIP did not establish a particular copied reference implementation. The implementation is a string-to-seed helper, not a full interoperable byte-array FNV implementation.

## Mulberry32 PRNG

The deterministic mixer in `src/match-rules.js` matches the Mulberry32 design by Tommy Ettinger and the JavaScript adaptation documented by bryc. The [original C implementation](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c) states a public-domain dedication under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). [bryc's JavaScript PRNG collection](https://github.com/bryc/code/blob/master/jshash/PRNGs.md#mulberry32) also identifies its license as public domain. The recovered game code has a similar mixture of multiplication and bitwise operations; these references are acknowledged without representing that the specific code was downloaded from either page. No warranty is provided by the upstream authors. The PRNG is for reproducible simulation only, not security or scientific inference.

No third-party media, real club assets, fonts, motion capture, vendor runtime, photographs or music from the original Road to Legend game are included. If other upstream code or attribution is identified, retain its applicable notices and review it before adding it to a future release.
