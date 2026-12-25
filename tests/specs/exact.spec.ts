import { describe, expect, it } from 'vitest';

import { compile } from '../utils/tsc';

// `exactOptionalPropertyTypes` tells a property left out from one stated as
// `undefined`, and it applies to a whole program, so the fixture is a program
// of its own, compiled against this package's build (`pretest` builds it).
describe('exactOptionalPropertyTypes', () => {
  it('takes the parser\'s options, a channel stated as `undefined` included', async () => {
    expect(await compile('tests/types/exact/tsconfig.json')).toBe('');
  }, 60_000);
});
