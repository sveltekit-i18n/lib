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
    // `vite build` and while `vite dev` runs. `documents` names the detector
    // the extension exports, so the keys that hold a document type `<T>`.
    typegen({
      config: 'src/lib/translations/index.ts',
      extractParams: { from: 'sveltekit-i18n' },
      documents: [{ from: '@sveltekit-i18n/extension-portable-text' }],
    }),
  ],
});
