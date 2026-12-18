import html from '@sveltekit-i18n/extension-html';
import type { Config } from 'sveltekit-i18n';
import { defineI18n } from 'sveltekit-i18n/kit';

import cs from './cs.json';
import de from './de.json';
import en from './en.json';

export const LOCALES = ['en', 'cs', 'de'] as const;

export const NAMESPACES = [
  { namespace: 'home', routes: ['/'] },
  { namespace: 'legal', routes: ['/legal'] },
];

// `as const` keeps the locales literal, so `locale` and `setLocale()` complete
// them; `satisfies Config` alone would widen them to `string`.
export const config = {
  // A negotiation candidate after the cookie and `Accept-Language`, so a
  // visitor who matches neither still gets a page in a language.
  defaultLocale: 'en',
  // The shell strings are inline: the error page renders without any `load`
  // having run.
  translations: { en, cs, de },
  loaders: NAMESPACES.map(({ namespace, routes }) => ({
    locale: LOCALES,
    namespace,
    routes,
    loader: async ({ locale, namespace }) => (await import(`./${namespace}/${locale}.json`)).default,
  })),
  // Adds the `T` component. The tags the messages name for the app — `terms`,
  // `product`, `hidden` and the rest — are mapped where they render, in
  // `+page.svelte`; a tag no layer maps renders its text alone, and is
  // reported here. `a: null` unmaps the one tag that links by itself: the
  // app owns every destination, so a translation's own `<a href>` renders as
  // its text.
  extensions: [html({
    onReport: ({ code, locale, key, message }) => console.warn(`[${code}] ${locale} ${key}: ${message}`),
    components: { a: null },
  })],
} as const satisfies Config;

/**
 * One instance per request on the server, one per tab in the browser — never a
 * module-level instance, which every request the server handles would share.
 * `use()` and `get()` hand out each, `T` included.
 */
export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.cookies?.get('lang'),
});
