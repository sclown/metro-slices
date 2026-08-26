/**
 * Public types for `metro-slices`.
 *
 * The package is consumed from `metro.config.js`, which Metro loads as
 * CommonJS before any transform runs — so the shipped code is CJS and these
 * types exist for editors and for consumers who write their config in TS.
 */

/** How Metro reports a successful resolution to `resolveRequest`. */
export interface SourceFileResolution {
  type: 'sourceFile';
  filePath: string;
}

/**
 * Anything `resolveRequest` may return: a source file, an asset, an empty
 * module, or `null` from a custom resolver. Only `sourceFile` is ever
 * redirected; everything else passes through untouched.
 */
export type Resolution = SourceFileResolution | { type: string; [key: string]: unknown } | null;

/**
 * One slice, or several. A slice is a plain filename infix — letters, digits
 * and dashes — naming a family of variants the way a platform does:
 * `offline` enables every `*.offline.ts` sibling in your source.
 *
 * The order is priority. With `['offline', 'promo']`, a file that has both
 * siblings resolves to the `offline` one.
 */
export type Slices = string | readonly string[];

/**
 * What `createSliceResolver` returns: a resolution in, the same one or one
 * pointed at a variant out. Apply it to the result of a resolution inside your
 * own `resolveRequest`.
 */
export type SliceResolver = (resolution: Resolution) => Resolution;
