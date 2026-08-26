/**
 * metro-slices — dev-only module fakes, switched on by name.
 *
 * A module `foo.ts` may ship a `foo.offline.ts` sibling. Enable the `offline`
 * slice and Metro resolves every such sibling in your source for that run;
 * where the enabled list came from is entirely yours.
 *
 *     // metro.config.js
 *     const { createSliceResolver } = require('metro-slices');
 *
 *     const resolveSlice = createSliceResolver(['offline', 'promo']);
 *
 *     config.resolver.resolveRequest = (context, moduleName, platform) =>
 *       resolveSlice(context.resolveRequest(context, moduleName, platform));
 */
export { createSliceResolver } from './resolver';
export type { Resolution, SliceResolver, SourceFileResolution, Slices } from './types';
