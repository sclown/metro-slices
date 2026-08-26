# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] — 2026-08-25

First release, extracted from a production React Native app where the
mechanism had been running as an inlined `slices.config.js`.

### Added

- `createSliceResolver(slices)` — the slices to enable in, a resolver out.
  That is the whole package and the whole signature: it knows nothing about
  modules, manifests or environments. You apply it inside your own
  `resolveRequest`, and it does not touch your Metro config.
- Variants resolve the way platforms do: with `offline` enabled, an `upload.ts`
  that has an `upload.offline.ts` sibling resolves to it. The file on disk is
  what opts the module in, so there is no module list to keep in step.
- `slices` takes one slice or an array, and the order is priority. A slice
  carrying a dot, slash or extension throws, since it would not match a
  sibling.
- Nothing under `node_modules` is sliced or probed, variants do not chain, and
  an empty list makes the resolver a pass-through.

[Unreleased]: https://github.com/sclown/metro-slices/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/sclown/metro-slices/releases/tag/v0.1.0
