import { copyFile, mkdir, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { compile, ROOT } from '../utils/tsc';

/**
 * The module specifiers the declarations emitted for the program in
 * `fixture` name, compiled as an app that installs this package with pnpm
 * does: from a directory of its own, whose `node_modules` holds this package
 * alone, linked. `tsc` follows the link to this repository, whose own
 * dependencies pnpm installed, so the core and the parser resolve where an
 * app can name neither, and the parser's dependency is not publicly hoisted.
 */
const emit = async (fixture: string) => {
  const app = await mkdtemp(join(tmpdir(), 'declarations-'));

  try {
    await mkdir(join(app, 'node_modules'));
    // A junction needs no privilege on Windows, and the type is ignored elsewhere.
    await symlink(ROOT, join(app, 'node_modules/sveltekit-i18n'), 'junction');
    await copyFile(join(ROOT, fixture, 'index.ts'), join(app, 'index.ts'));
    await copyFile(join(ROOT, fixture, 'tsconfig.json'), join(app, 'tsconfig.json'));

    expect(await compile(join(app, 'tsconfig.json'), '--outDir', join(app, 'out'))).toBe('');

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

  // A member typed by the instance's payload, spelled again by the extension
  // after it, as `[markdown(options), stores]` does.
  it('name this package alone for an instance whose extensions spell its payload', async () => {
    expect(await emit('tests/types/declarations-extensions')).toEqual(new Set(['sveltekit-i18n']));
  }, 60_000);

  it('name this package alone for the wiring of a program that imports `/kit` alone', async () => {
    expect(await emit('tests/types/declarations-kit')).toEqual(new Set(['sveltekit-i18n', 'sveltekit-i18n/kit']));
  }, 60_000);

  it('name this package alone for the wiring of a program whose extensions spell its payload', async () => {
    expect(await emit('tests/types/declarations-kit-extensions')).toEqual(new Set(['sveltekit-i18n', 'sveltekit-i18n/kit']));
  }, 60_000);

  it('name this package alone for a helper of a program that imports `/utils` alone', async () => {
    expect(await emit('tests/types/declarations-utils')).toEqual(new Set(['sveltekit-i18n']));
  }, 60_000);
});
