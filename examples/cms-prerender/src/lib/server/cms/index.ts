// Stands in for a CMS client: the catalogues of each namespace, by locale, as
// a request to the CMS's API would return them. In a deployment, only the build
// calls it; `vite dev` calls it on every request.
const CONTENT = import.meta.glob<Record<string, unknown>>('./*/*.json', { eager: true, import: 'default' });

export const read = async (locale: string, namespace: string): Promise<Record<string, unknown>> => {
  const entry = CONTENT[`./${namespace}/${locale}.json`];

  if (!entry) throw new Error(`The CMS has no '${namespace}' in '${locale}'.`);

  return entry;
};
