import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createSliceResolver } from '../src/index';
import { normalizeSlices } from '../src/variants';
import { abs, basenameOf, resolverWith, setProbe, slicesFile, sourceFile } from './helpers';

describe('the enabled slices', () => {
  it('takes one or many, dedupes, and keeps the order given', () => {
    assert.deepEqual(normalizeSlices('offline'), ['offline']);
    assert.deepEqual(normalizeSlices(['offline', 'promo']), ['offline', 'promo']);
    assert.deepEqual(normalizeSlices(['promo', 'offline', 'promo']), ['promo', 'offline']);
    assert.deepEqual(normalizeSlices([' offline ']), ['offline']);
  });

  it('rejects anything that is not a plain filename infix', () => {
    for (const bad of ['off.line', 'src/offline', 'offline.ts', '../offline', 'off line']) {
      assert.throws(() => normalizeSlices([bad]), /plain filename infix/);
    }
    assert.throws(() => normalizeSlices(['']), /cannot be empty/);
    assert.throws(() => normalizeSlices(['   ']), /cannot be empty/);
    assert.throws(() => normalizeSlices([42] as never), /must be a string/);
    assert.throws(() => normalizeSlices(42 as never), /slice or an array of slices/);
  });
});

describe('resolving to a variant', () => {
  it('uses the sibling when one exists, and leaves the file alone otherwise', () => {
    const resolveSlice = resolverWith('offline', 'src/services/upload.offline.ts');
    assert.equal(
      basenameOf(resolveSlice(sourceFile('src/services/upload.ts'))),
      'upload.offline.ts',
    );
    assert.equal(basenameOf(resolveSlice(sourceFile('src/services/auth.ts'))), 'auth.ts');
  });

  it('covers every JS/TS extension', () => {
    for (const ext of ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs']) {
      const resolveSlice = resolverWith('offline', `src/services/upload.offline.${ext}`);
      assert.equal(
        basenameOf(resolveSlice(sourceFile(`src/services/upload.${ext}`))),
        `upload.offline.${ext}`,
      );
    }
  });

  it('needs no module list — every file with a sibling is swapped', () => {
    const resolveSlice = resolverWith(
      'offline',
      'src/services/upload.offline.ts',
      'src/screens/Home.offline.tsx',
      'src/lib/deep/nested/thing.offline.js',
    );
    assert.equal(slicesFile(resolveSlice, abs('src/services/upload.ts')), true);
    assert.equal(slicesFile(resolveSlice, abs('src/screens/Home.tsx')), true);
    assert.equal(slicesFile(resolveSlice, abs('src/lib/deep/nested/thing.js')), true);
  });

  it('gives a platform file its own variant, with no platform-free fallback', () => {
    const perPlatform = resolverWith('offline', 'src/services/upload.ios.offline.ts');
    assert.equal(
      basenameOf(perPlatform(sourceFile('src/services/upload.ios.ts'))),
      'upload.ios.offline.ts',
    );
    const platformFree = resolverWith('offline', 'src/services/upload.offline.ts');
    assert.equal(slicesFile(platformFree, abs('src/services/upload.ios.ts')), false);
  });
});

describe('several slices at once', () => {
  const both = ['src/services/upload.offline.ts', 'src/services/upload.promo.ts'];

  it('takes the first enabled slice that has a sibling', () => {
    const offlineFirst = resolverWith(['offline', 'promo'], ...both);
    const promoFirst = resolverWith(['promo', 'offline'], ...both);
    assert.equal(
      basenameOf(offlineFirst(sourceFile('src/services/upload.ts'))),
      'upload.offline.ts',
    );
    assert.equal(basenameOf(promoFirst(sourceFile('src/services/upload.ts'))), 'upload.promo.ts');
  });

  it('falls through when the earlier slice has no sibling', () => {
    const resolveSlice = resolverWith(['offline', 'promo'], 'src/services/upload.promo.ts');
    assert.equal(basenameOf(resolveSlice(sourceFile('src/services/upload.ts'))), 'upload.promo.ts');
  });
});

describe('what is left alone', () => {
  it('is a pass-through on an empty list — the production and opt-out path', () => {
    const resolveSlice = createSliceResolver([]);
    const resolution = sourceFile('src/services/upload.ts');
    assert.equal(resolveSlice(resolution), resolution); // same object, untouched
  });

  it('leaves a variant of an enabled slice alone — no chaining', () => {
    const resolveSlice = resolverWith('offline', 'src/services/upload.offline.offline.ts');
    const variant = sourceFile('src/services/upload.offline.ts');
    assert.equal(resolveSlice(variant), variant);
  });

  it('leaves a sibling whose slice is not enabled inert', () => {
    const resolveSlice = resolverWith('offline', 'src/services/upload.promo.ts');
    assert.equal(slicesFile(resolveSlice, abs('src/services/upload.ts')), false);
  });

  it('leaves a file inside node_modules alone', () => {
    const resolveSlice = resolverWith('offline', 'node_modules/lib/src/upload.offline.js');
    assert.equal(slicesFile(resolveSlice, abs('node_modules/lib/src/upload.js')), false);
    assert.equal(slicesFile(resolveSlice, 'C:\\app\\node_modules\\lib\\upload.ts'), false);
    // Only the whole segment counts — a directory merely starting with the name
    // is your own code.
    const own = resolverWith('offline', 'node_modulesx/src/upload.offline.ts');
    assert.equal(slicesFile(own, abs('node_modulesx/src/upload.ts')), true);
  });

  it('leaves a resolution it cannot slice untouched', () => {
    const resolveSlice = resolverWith('offline');
    // Not a source file (native module, asset, empty module…).
    const asset = { type: 'assetFiles', filePaths: ['icon.png'] };
    assert.equal(resolveSlice(asset), asset);
    assert.equal(resolveSlice(null), null);
    const empty = { type: 'empty' };
    assert.equal(resolveSlice(empty), empty);
    // A path with no extension has nowhere to put the slice.
    const noExtension = sourceFile('src/services/upload');
    assert.equal(resolveSlice(noExtension), noExtension);
  });
});

describe('the per-resolution cost', () => {
  it('probes once per enabled slice per file, however often Metro resolves it', () => {
    let calls = 0;
    setProbe(() => {
      calls += 1;
      return false;
    });
    const resolveSlice = createSliceResolver(['offline', 'promo']);
    for (let i = 0; i < 5; i += 1) resolveSlice(sourceFile('src/services/upload.ts'));
    assert.equal(calls, 2);
  });

  it('stops probing at the first hit', () => {
    let calls = 0;
    setProbe((filePath) => {
      calls += 1;
      return filePath.endsWith('.offline.ts');
    });
    const resolveSlice = createSliceResolver(['offline', 'promo']);
    resolveSlice(sourceFile('src/services/upload.ts'));
    assert.equal(calls, 1);
  });

  it('does not probe for a dependency', () => {
    let calls = 0;
    setProbe(() => {
      calls += 1;
      return true;
    });
    const resolveSlice = createSliceResolver('offline');
    resolveSlice(sourceFile('node_modules/lib/index.js'));
    assert.equal(calls, 0);
  });
});

// The list normally comes straight out of an env var, so the resolver has to
// cope with what a split leaves behind.
describe('taking the list from an env var', () => {
  const split = (value: string) => value.split(/[,\s]+/).filter(Boolean);

  it('enables exactly the slices the variable names', () => {
    assert.deepEqual(normalizeSlices(split('offline, promo')), ['offline', 'promo']);
  });

  it('is a pass-through when the variable is unset or blank', () => {
    for (const value of ['', '   ', ',', ' , ,']) {
      const resolveSlice = createSliceResolver(split(value));
      const resolution = sourceFile('src/services/upload.ts');
      assert.equal(resolveSlice(resolution), resolution);
    }
  });
});
