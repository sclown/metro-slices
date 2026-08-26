/** Shared fixtures: a fake disk, and resolvers that touch no real one. */
import { createSliceResolver } from '../src/index';
import { utilities } from '../src/resolver';
import type { Resolution, SliceResolver, Slices } from '../src/types';

export const ROOT = '/Users/dev/app/';

/** An absolute path the way Metro hands one to the resolver. */
export function abs(projectRelative: string): string {
  return ROOT + projectRelative;
}

/**
 * The tests run on a fake disk installed once here. `utilities.exists`
 * delegates to `present`, so the setters below are the only thing that changes.
 */
let present: (filePath: string) => boolean = () => false;
utilities.exists = (filePath) => present(filePath);

/** Replace the probe — for the tests that count disk hits. */
export function setProbe(probe: (filePath: string) => boolean): void {
  present = probe;
}

/** Let exactly these project-relative files exist, and nothing else. */
export function setDisk(...projectRelative: string[]): void {
  const paths = new Set(projectRelative.map(abs));
  setProbe((filePath) => paths.has(filePath));
}

/** A resolver over `slices`, with exactly `existing` on the fake disk. */
export function resolverWith(slices: Slices, ...existing: string[]): SliceResolver {
  setDisk(...existing);
  return createSliceResolver(slices);
}

/** A resolution as Metro hands it to the slice resolver. */
export function sourceFile(projectRelative: string): Resolution {
  return { type: 'sourceFile', filePath: abs(projectRelative) };
}

export function basenameOf(resolution: unknown): string {
  const filePath = (resolution as { filePath: string }).filePath;
  return filePath.slice(filePath.lastIndexOf('/') + 1);
}

/**
 * Did the resolver redirect this file to a variant? A pass-through hands back
 * the very same object, so identity is the whole test.
 */
export function slicesFile(resolveSlice: SliceResolver, filePath: string): boolean {
  const resolution: Resolution = { type: 'sourceFile', filePath };
  return resolveSlice(resolution) !== resolution;
}
