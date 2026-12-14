import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { compile } from '../utils/tsc';

// An app that exports an instance has its declarations emitted, and under
// pnpm it reaches this package alone. This repository installs with pnpm, so
// a declaration naming the parser's own dependency fails the emit here; the
// core and the parser are reachable here, so naming them fails the check.
describe('the declarations an app emits for an instance', () => {
  it('name this package alone', async () => {
    const out = await mkdtemp(join(tmpdir(), 'declarations-'));

    try {
      expect(await compile('tests/types/declarations/tsconfig.json', '--outDir', out)).toBe('');

      const emitted = await readFile(join(out, 'index.d.ts'), 'utf8');
      const named = [...emitted.matchAll(/(?:from |import\()["']([^"']+)["']/g)].map(([, specifier]) => specifier);

      expect(named.length).toBeGreaterThan(0);
      expect(new Set(named)).toEqual(new Set(['sveltekit-i18n']));
    } finally {
      await rm(out, { recursive: true, force: true });
    }
  }, 60_000);
});
