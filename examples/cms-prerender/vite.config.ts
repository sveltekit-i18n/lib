import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { typegen } from '@sveltekit-i18n/typegen';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    // No fallback: every page is written out, and an unknown URL is answered by
    // whatever serves the files. locale-router-advanced takes the other option.
    sveltekit({
      adapter: adapter(),
      // Remote functions are experimental in SvelteKit 3.
      experimental: { remoteFunctions: true },
    }),
    // Writes `src/i18n-schema.d.ts` on `vite build` and while `vite dev` runs:
    // the seeded `translations` give its keys, and the namespaces the remote
    // function loads are typed open.
    typegen({ config: 'src/lib/translations/index.ts', extractParams: { from: 'sveltekit-i18n' } }),
  ],
});
