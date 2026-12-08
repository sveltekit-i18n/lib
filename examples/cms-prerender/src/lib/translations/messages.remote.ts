import { prerender } from '$app/server';

import { LOCALES } from '#lib/locale.js';
import { read } from '#lib/server/cms/index.js';

const NAMESPACES = ['home', 'about'];

type Catalogue = { locale: string; namespace: string };

/**
 * Called at build time for every argument `inputs` lists, and written out as a
 * static file per argument. Without `dynamic`, the deployment never calls the
 * CMS: an argument the build did not write is a 404, which fails the load.
 */
export const messages = prerender(
  'unchecked',
  ({ locale, namespace }: Catalogue) => read(locale, namespace),
  { inputs: (): Catalogue[] => LOCALES.flatMap((locale) => NAMESPACES.map((namespace) => ({ locale, namespace }))) },
);
