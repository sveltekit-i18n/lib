import { DEFAULT_LOCALE, LOCALES } from './docs.js';

export const PREFIXED = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

/** The first segment as the `locale` matcher of `params` receives it: decoded,
 *  so `/c%73/docs` reads as `cs` here too. */
const segmentOf = (pathname) => {
  const [, segment = ''] = pathname.split('/');

  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/** The error page renders with no route matched, so `params` carries nothing:
 *  the locale has to come from the path itself. */
export const localeOf = (pathname) => {
  const segment = segmentOf(pathname);

  return PREFIXED.includes(segment) ? segment : DEFAULT_LOCALE;
};

export const prefixOf = (locale) => (locale === DEFAULT_LOCALE ? '' : `/${locale}`);

/** The path without its locale prefix, however it is spelled, so the switcher
 *  can re-prefix it. One leading slash: `//host/x` is another site. */
export const routeOf = (pathname, locale) =>
  (prefixOf(locale) ? pathname.replace(/^\/[^/]*/, '') : pathname).replace(/^\/+/, '/') || '/';
