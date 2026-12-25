# Examples

Each directory is a standalone SvelteKit application on `sveltekit-i18n` 3.x.
They cover the **application-shaped** decisions — an adapter, a
`vite.config.ts`, a `hooks.server.ts`, a route tree — the things that are hard
to get right from a snippet. Every one of them wires SvelteKit through
`sveltekit-i18n/kit`; what sets them apart is mostly where `preferredLocale`
reads the locale from.

They are written in TypeScript, and each generates its schema with
[`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen), so a
key that is not in the catalogue is a type error — see
[`multi-page`](./multi-page#typed-keys). In
[`cms-prerender`](./cms-prerender), the namespaces a remote function loads
are typed open instead.

Everything that is really three lines of configuration lives on the
[playground](https://sveltekit-i18n.github.io/playground) instead, where a real
instance answers as you change it: message formats (`parser-curly`,
`parser-icu`, `parser-mf2`, `parser-i18next`, `parser-fluent`),
`config.preprocess`, `config.loaders` matching and freshness, and
`config.fallbackLocale`.

Each **run it** below opens that directory in
[StackBlitz](https://stackblitz.com), which boots Node and the dev server inside
the browser tab and lands on the example's `config`. Nothing is installed, and
nothing is deployed that could drift from what is in this repository.

## Routing

[`multi-page`](./multi-page) — the common case · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/multi-page?startScript=dev&file=src/lib/translations/index.ts)
- several routes, no locale in the URL
- `preferredLocale` reads a `lang` cookie; `Accept-Language` comes next
- one namespace per route, and a translated error page
- Arabic as a right-to-left locale: `dir` follows the locale
- Slovak translated in part: `fallbackLocale` reads what it lacks in English,
  and the about page lists `fallbackLocales()` and what `matchLoaders()` says
  the route loads, for a namespace whose route is a predicate
- Welsh, with all six plural categories: the counter reads in each, with an
  exact number over its category and a plural nested in it, and the rest in
  English
- typegen's [checks](./multi-page#checks): a missing key, a differing payload
  or a missing plural branch fails the build
- `@sveltejs/adapter-node`

[`locale-param`](./locale-param) — the locale in the query string · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/locale-param?startScript=dev&file=src/lib/translations/index.ts)
- `/about?lang=cs`: `preferredLocale` reads the query, on the server before
  rendering
- internal links carry the locale; the default locale keeps the bare URL
- `required: true` on its loaders: a namespace that fails to load is a 500, not
  a page of bare keys
- not the SEO option — a query parameter is the same page to a crawler
- `@sveltejs/adapter-node`

[`locale-router`](./locale-router) — the locale in the path, prerendered · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/locale-router?startScript=dev&file=src/lib/translations/index.ts)
- `/en/about`, `/cs/about`, `/de/about`: `preferredLocale` reads the path
- `entries()` for what the crawler cannot discover on its own
- `@sveltejs/adapter-node`, everything prerendered

[`locale-router-static`](./locale-router-static) — the same, with no server · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/locale-router-static?startScript=dev&file=src/lib/translations/index.ts)
- one HTML file per page per locale
- an unknown URL is the host's 404, not the app's
- `@sveltejs/adapter-static`

[`locale-router-advanced`](./locale-router-advanced) — the default locale has no prefix · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/locale-router-advanced?startScript=dev&file=src/lib/translations/index.ts)
- `/about` is English, `/cs/about` is Czech, whatever the browser asks for
- a `404.html` fallback shell, so the error page is **yours** and arrives
  translated on the first hit
- the routing the [documentation site](https://sveltekit-i18n.github.io/)
  itself uses
- `@sveltejs/adapter-static`

[`translated-paths`](./translated-paths) — a pathname of its own per locale · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/translated-paths?startScript=dev&file=src/lib/translations/index.ts)
- `/about`, `/cs/o-nas`, `/de/ueber-uns` from one route tree, with no `[lang]`
  segment: `pathnames` and the `reroute` hook
- links written once, canonical, through `localizeHref`; a switcher and
  `hreflang` alternates through `delocalize`
- `/cs/about` redirects to `/cs/o-nas`; an unknown pathname is a 404 in the
  locale of its prefix
- `@sveltejs/adapter-node`: home and about prerendered at every pathname, the
  products rendered per request

[`locale-domains`](./locale-domains) — a locale at a domain of its own
- `example.com` in English and German, `example.cz` in Czech, from one app:
  `domains` beside `pathnames`, with `localhost` and `cz.localhost` in
  development
- a switcher and `hreflang` alternates through `localizeHref`, which names the
  other domain only where a link leaves this one
- `example.com/o-nas` redirects to `example.cz/o-nas`; an unknown pathname is
  a 404 in the locale of its host
- `@sveltejs/adapter-node`, every page rendered per request; no StackBlitz
  link, as a dev server inside a browser tab answers at a single host

## Component-scoped translations

[`component-scoped-csr`](./component-scoped-csr) · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/component-scoped-csr?startScript=dev&file=src/lib/translations/index.ts)
- a component with its own instance and its own lexicon, loaded in the browser
- not in the server-rendered HTML — the trade-off, shown deliberately

[`component-scoped-ssr`](./component-scoped-ssr) · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/component-scoped-ssr?startScript=dev&file=src/lib/translations/index.ts)
- the same component, loaded by the page and handed down as a
  `snapshot({ records: true })` its instance applies with `hydrate()`
- complete on the first render, still reactive afterwards

## Content

[`mdsvex`](./mdsvex) · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/mdsvex?startScript=dev&file=src/lib/translations/index.ts)
- a `.svx` route: `t()` in Markdown, route-scoped loading, prerendered per locale

[`cms-prerender`](./cms-prerender) — translations from a CMS, read at build time · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/cms-prerender?startScript=dev&file=src/lib/translations/index.ts)
- each namespace comes through a remote `prerender` function, which the build
  calls once per locale and namespace and writes out as a static file
- the deployment never reaches the CMS, so it can stay private
- a change in the CMS shows after the next build, which its webhook can start
- `@sveltejs/adapter-static`

## Extensions

[`stores`](./stores) — the `$t` store surface · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/stores?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores)
  in the config handed to `defineI18n()`: `use()` and `get()` hand out `$t`,
  `$l`, `$locale` and `$loading`
- a language switcher bound to `$locale`, the way v2 wrote it
- one page, `@sveltejs/adapter-node`

[`typed-access`](./typed-access) — keys as members of `t` · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/typed-access?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-typed-access`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access)
  in the config handed to `defineI18n()`: `t.home.title()` beside
  `t('home.title')`, typed from the generated schema
- a typed payload, `t.home.counter.text({ count })`
- one page, `@sveltejs/adapter-node`

[`html`](./html) — markup in a message, rendered as elements · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/html?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html)
  in the config handed to `defineI18n()`: `<i18n.T key="…" />` renders the
  markup, `t()` still returns it as text
- an escaped payload, a tag rendered as a component, block elements per usage,
  and what is dropped and reported
- one page, `@sveltejs/adapter-node`

[`accessible-rich-text`](./accessible-rich-text) — accessibility patterns in a message with markup · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/accessible-rich-text?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html)
  with a component map per usage: a message names its parts by tags of its
  own, and the app decides what each renders as
- links inside a sentence whose word order differs per locale, with the
  address the app's; an English product name marked with `lang` inside a
  Czech or German sentence
- a translated `aria-label`, visually hidden text, and a Svelte component
  mapped into a message
- two pages, `@sveltejs/adapter-node`

[`markdown`](./markdown) — Markdown in a message, rendered as elements · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/markdown?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-markdown`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown)
  in the config handed to `defineI18n()`: `<i18n.T key="…" />` renders the
  Markdown, `t()` still returns it as text
- a payload rendered as text, a link rendered as a component, paragraphs and
  a backslash break per usage, and what stays text and is reported
- one page, `@sveltejs/adapter-node`

[`slate`](./slate) — a rich-text document as a CMS delivers it, rendered as elements · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/slate?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-slate`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-slate)
  in the config handed to `defineI18n()`: `<i18n.T key="…" />` renders the
  document a key holds, and `@sveltekit-i18n/typegen`'s `documents` types it
- a payload in every text leaf, a link rendered as a component, a document
  the locale lacks rendered from the fallback locale, and what is dropped and
  reported
- one page, `@sveltejs/adapter-node`

[`portable-text`](./portable-text) — a Portable Text document as Sanity delivers it, rendered as elements · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/portable-text?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-portable-text`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-portable-text)
  in the config handed to `defineI18n()`: `<i18n.T key="…" />` renders the
  document a key holds, and `@sveltekit-i18n/typegen`'s `documents` types it
- a payload in every span, a link annotation rendered as a component, a
  document the locale lacks rendered from the fallback locale, and what is
  dropped and reported
- one page, `@sveltejs/adapter-node`

[`prosemirror`](./prosemirror) — a ProseMirror document as Tiptap and Storyblok store it, rendered as elements · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/prosemirror?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-prosemirror`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-prosemirror)
  in the config handed to `defineI18n()`: `<i18n.T key="…" />` renders the
  document a key holds, and `@sveltekit-i18n/typegen`'s `documents` types it
- a payload in every text node, a link mark rendered as a component, a
  document the locale lacks rendered from the fallback locale, and what is
  dropped and reported
- one page, `@sveltejs/adapter-node`

[`contentful`](./contentful) — a Contentful Rich Text document, rendered as elements · [run it](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/contentful?startScript=dev&file=src/lib/translations/index.ts)
- [`@sveltekit-i18n/extension-contentful`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-contentful)
  in the config handed to `defineI18n()`: `<i18n.T key="…" />` renders the
  document a key holds, and `@sveltekit-i18n/typegen`'s `documents` types it
- a payload in every text node, a hyperlink rendered as a component, a
  document the locale lacks rendered from the fallback locale, and what is
  dropped and reported
- one page, `@sveltejs/adapter-node`

## How to use an example

Copy the directory out of this repository and install:

```bash
npm install          # or pnpm install, yarn, …
npm run dev -- --open
```

Inside this repository the examples resolve `sveltekit-i18n` through the
workspace, so they always build against the current source. On their own they
resolve the published package.

## In CI

Every example is built on each change under `examples/**`, and the build output
is checked for a known translated string. An exit code proves nothing here: a
page that renders without its translations still builds.
