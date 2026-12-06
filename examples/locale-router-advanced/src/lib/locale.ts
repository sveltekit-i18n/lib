export const DEFAULT_LOCALE = 'en';

export const LOCALES = ['en', 'cs', 'de'] as const;

export type Locale = (typeof LOCALES)[number];

/** The locales that appear in the URL. The default one deliberately does not. */
export const PREFIXED = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

export const isPrefixed = (value: string): value is Locale => (PREFIXED as readonly string[]).includes(value);

export const prefixOf = (locale: string): string => (locale === DEFAULT_LOCALE ? '' : `/${locale}`);

/**
 * The first segment as the `locale` matcher of `params` receives it: decoded,
 * so `/c%73/about` reads as `cs` here too.
 */
const segmentOf = (pathname: string): string => {
  const [, segment = ''] = pathname.split('/');

  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

export const localeOf = (pathname: string): Locale => {
  const segment = segmentOf(pathname);

  return isPrefixed(segment) ? segment : DEFAULT_LOCALE;
};

/**
 * The path without its locale prefix, however it is spelled, which a link puts
 * under another locale. One leading slash: `//host/x` is another site.
 */
export const routeOf = (pathname: string, locale: string): string =>
  (prefixOf(locale) ? pathname.replace(/^\/[^/]*/, '') : pathname).replace(/^\/+/, '/') || '/';

/** `route` under `locale`'s prefix: `/cs/about`, and `/about` in the default locale. */
export const pathOf = (route: string, locale: string): string =>
  `${prefixOf(locale)}${route === '/' ? '' : route}` || '/';
