/**
 * Variant filenames: which slices are enabled, whether a file is already a
 * variant, and where its variant sibling would live.
 *
 * A slice is a plain filename infix, the way a platform is: `upload.ts` has a
 * variant at `upload.offline.ts`. Metro hands the resolver absolute paths, so
 * everything here works on the tail of a filename, not on module paths.
 */
import type { Slices } from './types';

const SLICE = /^[a-z0-9][a-z0-9-]*$/i;
const NODE_MODULES = /(?:^|[\\/])node_modules[\\/]/;

/**
 * The enabled slices — one or many — checked and deduped, in the order given.
 * That order is priority: the first slice with a sibling on disk wins.
 */
export function normalizeSlices(slices: Slices): string[] {
  const list: unknown[] = typeof slices === 'string' ? [slices] : (slices as unknown[]);
  if (!Array.isArray(list)) {
    throw new Error(
      'metro-slices: the slices to enable must be a slice or an array of slices, ' +
        'e.g. "offline".',
    );
  }
  return [
    ...new Set(
      list.map((slice) => {
        if (typeof slice !== 'string') {
          throw new Error('metro-slices: a slice must be a string.');
        }
        const trimmed = slice.trim();
        if (trimmed === '') {
          throw new Error('metro-slices: a slice cannot be empty.');
        }
        if (!SLICE.test(trimmed)) {
          throw new Error(
            `metro-slices: slice "${trimmed}" must be a plain filename infix — letters, ` +
              'digits and dashes, with no dots, slashes or extension.',
          );
        }
        return trimmed;
      }),
    ),
  ];
}

/**
 * Is `filePath` inside a `node_modules` directory? You cannot add a fake inside
 * `node_modules`, and probing there would cost a stat for every dependency in
 * the graph.
 */
export function isInNodeModules(filePath: string): boolean {
  return NODE_MODULES.test(filePath);
}

/**
 * A test for files that are themselves variants of an enabled slice —
 * `upload.offline.ts` while `offline` is on. The pattern is built once, for a
 * resolver that then applies it per resolution.
 */
export function variantMatcher(slices: readonly string[]): (filePath: string) => boolean {
  if (slices.length === 0) return () => false;
  const pattern = new RegExp(`\\.(?:${slices.join('|')})\\.[cm]?[jt]sx?$`);
  return (filePath) => pattern.test(filePath);
}

/** The variant path for `filePath`, or null when the name has no extension. */
export function variantPathOf(filePath: string, slice: string): string | null {
  const candidate = filePath.replace(/\.([cm]?[jt]sx?)$/, `.${slice}.$1`);
  return candidate === filePath ? null : candidate;
}
