import { REPO } from './docs.js';

/** The groups and their order mirror `examples/README.md`, which stays the
 *  long-form reference — this page is the launcher index it links out to. */
export const GROUPS = ['routing', 'component', 'content', 'extensions'];

export const EXAMPLES = [
  { name: 'multi-page', group: 'routing', adapter: 'node' },
  { name: 'locale-param', group: 'routing', adapter: 'node' },
  { name: 'locale-router', group: 'routing', adapter: 'node' },
  { name: 'locale-router-static', group: 'routing', adapter: 'static' },
  { name: 'locale-router-advanced', group: 'routing', adapter: 'static' },
  { name: 'translated-paths', group: 'routing', adapter: 'node' },
  // A dev server inside a browser tab answers at a single host, which the
  // example's map does not list.
  { name: 'locale-domains', group: 'routing', adapter: 'node', run: false },
  { name: 'component-scoped-csr', group: 'component', adapter: 'node' },
  { name: 'component-scoped-ssr', group: 'component', adapter: 'node' },
  { name: 'mdsvex', group: 'content', adapter: 'static' },
  { name: 'cms-prerender', group: 'content', adapter: 'static' },
  { name: 'stores', group: 'extensions', adapter: 'node' },
  { name: 'typed-access', group: 'extensions', adapter: 'node' },
  { name: 'html', group: 'extensions', adapter: 'node' },
  { name: 'accessible-rich-text', group: 'extensions', adapter: 'node' },
  { name: 'markdown', group: 'extensions', adapter: 'node' },
  { name: 'slate', group: 'extensions', adapter: 'node' },
  { name: 'portable-text', group: 'extensions', adapter: 'node' },
  { name: 'prosemirror', group: 'extensions', adapter: 'node' },
  { name: 'contentful', group: 'extensions', adapter: 'node' },
];

const STACKBLITZ = REPO.replace('https://github.com/', 'https://stackblitz.com/github/');

/** The launcher `examples/README.md` carries: the dev server boots inside the
 *  browser tab and opens on that example's config. */
export const runHref = (name) => `${STACKBLITZ}/tree/master/examples/${name}?startScript=dev&file=src/lib/translations/index.ts`;

export const sourceHref = (name) => `${REPO}/tree/master/examples/${name}`;
