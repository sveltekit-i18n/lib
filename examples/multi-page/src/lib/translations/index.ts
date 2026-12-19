import type { Config } from 'sveltekit-i18n';
import { defineI18n } from 'sveltekit-i18n/kit';

import ar from './ar.json';
import cs from './cs.json';
import cy from './cy.json';
import de from './de.json';
import en from './en.json';
import sk from './sk.json';

// Arabic is written right to left: `%dir%` in `app.html` and `use()` follow it.
// Slovak is translated in part: `fallbackLocale` below fills in the rest.
// Welsh holds only its plural counter, whose count takes all six categories.
export const LOCALES = ['en', 'cs', 'de', 'ar', 'sk', 'cy'] as const;

/**
 * The shell strings are inline rather than loaded — the error page renders
 * without any `load` having run, so whatever it needs has to be there from
 * construction. The namespaces below are route-scoped to show the other half.
 */
export const NAMESPACES = [
  { namespace: 'home', routes: ['/'] },
  // A predicate: the about section, and any page that is ever added below it.
  // `cache` is the loader's own freshness window: a visit more than a minute
  // after its last load runs it again; `home` keeps the config's, which never ends.
  { namespace: 'about', routes: [(route: string) => route === '/about' || route.startsWith('/about/')], cache: 60_000 },
];

// `as const` keeps the locales literal, so `setLocale()` and `locale` complete
// them; `satisfies Config` alone would widen them to `string`.
export const config = {
  // A negotiation candidate after the cookie and `Accept-Language`, so a
  // visitor who matches neither still gets a page in a language.
  defaultLocale: 'en',
  // Where a key the active locale lacks is read.
  fallbackLocale: 'en',
  translations: { en, cs, de, ar, sk, cy },
  loaders: NAMESPACES.map(({ namespace, routes, cache }) => ({
    locale: LOCALES,
    namespace,
    routes,
    cache,
    loader: async ({ locale, namespace }) => (await import(`./${namespace}/${locale}.json`)).default,
  })),
} as const satisfies Config;

/**
 * One instance per request on the server, one per tab in the browser — never a
 * module-level instance, which every request the server handles would share.
 * The `lang` cookie the language switcher writes wins over `Accept-Language`.
 */
export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.cookies?.get('lang'),
});
