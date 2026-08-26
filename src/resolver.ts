/**
 * `createSliceResolver` — the slices to enable in, a resolver out.
 *
 * This is the whole mechanism, and it works the way platform resolution does:
 * for every file Metro resolves out of your own source, if a sibling with an
 * enabled slice sits next to it, that sibling is used instead. A fake either
 * exists on disk or it does not, so there is no module list to keep in step.
 *
 * Metro calls the returned resolver for every resolution in the graph, so the
 * per-file work is one `node_modules` test, one pattern test, and a cached
 * existence probe per enabled slice.
 */
import fs from 'fs';

import type { Resolution, SliceResolver, SourceFileResolution, Slices } from './types';
import { isInNodeModules, normalizeSlices, variantMatcher, variantPathOf } from './variants';

/** Everything the resolver reaches outside itself. */
export interface SliceUtilities {
  /** Is there a file at this path? */
  exists(filePath: string): boolean;
}

/**
 * The bindings every resolver runs on. Internal: the package exports
 * `createSliceResolver` alone.
 */
export const utilities: SliceUtilities = { exists: fs.existsSync };

function isSourceFile(resolution: Resolution): resolution is SourceFileResolution {
  return (
    resolution != null &&
    resolution.type === 'sourceFile' &&
    typeof (resolution as { filePath?: unknown }).filePath === 'string'
  );
}

const passThrough: SliceResolver = (resolution) => resolution;

export function createSliceResolver(slices: Slices): SliceResolver {
  const enabled = normalizeSlices(slices);
  if (enabled.length === 0) return passThrough;

  const { exists } = utilities;
  const isVariant = variantMatcher(enabled);

  const siblingCache = new Map<string, string | null>();

  function variantOf(filePath: string): string | null {
    const cached = siblingCache.get(filePath);
    if (cached !== undefined) return cached;
    let sibling: string | null = null;
    for (const slice of enabled) {
      const candidate = variantPathOf(filePath, slice);
      if (candidate !== null && exists(candidate)) {
        sibling = candidate;
        break;
      }
    }
    siblingCache.set(filePath, sibling);
    return sibling;
  }

  return (resolution: Resolution): Resolution => {
    if (!isSourceFile(resolution)) return resolution;
    const { filePath } = resolution;
    if (isInNodeModules(filePath)) return resolution; // a dependency, not yours
    if (isVariant(filePath)) return resolution; // already a variant
    const sibling = variantOf(filePath);
    return sibling === null ? resolution : { ...resolution, filePath: sibling };
  };
}
