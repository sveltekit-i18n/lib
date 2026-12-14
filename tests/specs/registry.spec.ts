import { describe, expect, it } from 'vitest';

import { compile } from '../utils/tsc';

// The fixture registers a schema in `SvelteKitI18n.Register`, which types
// every schema-less instance of the program it is part of, so it is a program
// of its own, compiled against this package's build (`pretest` builds it). A
// case that stops narrowing fails on its unused `@ts-expect-error`, and the
// bare `I18n` type, which reads no registered schema, fails by an error.
describe('the type registry', () => {
  it('types a schema-less instance by the registered schema, yields to a stated one, and leaves the bare type open', async () => {
    expect(await compile('tests/types/registry/tsconfig.json')).toBe('');
  }, 60_000);
});
