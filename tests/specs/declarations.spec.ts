import { copyFile, mkdir, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { compile, ROOT } from '../utils/tsc';

/**
 * The module specifiers the declarations emitted for the program in
 * `fixture` name, compiled as an app that installs this package with pnpm
 * does: from a directory of its own, whose `node_modules` holds this package
 * alone, linked, so the core and the parser are reachable only inside it.
 */
const emit = async (fixture: string) => {
  const app = await mkdtemp(join(tmpdir(), 'declarations-'));

  try {
    await mkdir(join(app, 'node_modules'));
    // A junction needs no privilege on Windows, and the type is ignored elsewhere.
    await symlink(ROOT, join(app, 'node_modules/sveltekit-i18n'), 'junction');
    await copyFile(join(ROOT, fixture, 'index.ts'), join(app, 'index.ts'));
    await copyFile(join(ROOT, fixture, 'tsconfig.json'), join(app, 'tsconfig.json'));

    // `preserveSymlinks` keeps the path through the link, as pnpm's layout
    // does: the package's dependencies then lie inside its own directory.
    expect(await compile(join(app, 'tsconfig.json'), '--preserveSymlinks', '--outDir', join(app, 'out'))).toBe('');

    const emitted = await readFile(join(app, 'out/index.d.ts'), 'utf8');

    return new Set([...emitted.matchAll(/(?:from |import\()["']([^"']+)["']/g)].map(([, specifier]) => specifier));
  } finally {
    await rm(app, { recursive: true, force: true });
  }
};

describe('the declarations an app emits', () => {
  it('name this package alone for an instance', async () => {
    expect(await emit('tests/types/declarations')).toEqual(new Set(['sveltekit-i18n']));
  }, 60_000);

  it('name this package alone for the wiring of a program that imports `/kit` alone', async () => {
    const named = await emit('tests/types/declarations-kit');

    expect(named.size).toBeGreaterThan(0);
    expect([...named].filter((specifier) => specifier !== 'sveltekit-i18n' && specifier !== 'sveltekit-i18n/kit')).toEqual([]);
  }, 60_000);
});
