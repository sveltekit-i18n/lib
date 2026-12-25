import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { typegen } from '@sveltekit-i18n/typegen';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    // The locale is negotiated per request from a cookie and `Accept-Language`,
    // so this example needs a server at runtime.
    sveltekit({ adapter: adapter() }),
    // Writes `src/i18n-schema.d.ts` from the config's own loaders, on
    // `vite build` and while `vite dev` runs, and checks the catalogues.
    typegen({
      config: 'src/lib/translations/index.ts',
      extractParams: { from: 'sveltekit-i18n' },
      extractSelectors: { from: 'sveltekit-i18n' },
      diagnostics: {
        // An `error` fails `vite build` and `check:i18n`; `vite dev` only logs it.
        checks: {
          'key-missing': 'error',
          'locale-unchecked': 'error',
          'param-mismatch': 'error',
          'plural-missing': 'error',
        },
        // Slovak leaves this key to its fallback on purpose, and Welsh all but its counter.
        ignore: ['sk:about.lead', 'cy:*'],
      },
    }),
  ],
});
