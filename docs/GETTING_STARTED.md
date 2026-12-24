# Getting Started with sveltekit-i18n

This guide walks a SvelteKit app from nothing to a working multilingual site:
translation files, the SvelteKit wiring, server-side rendering, a language
switcher, route-scoped loading and generated types. Everything here is 3.8.

## Table of Contents

- [Requirements](#requirements)
- [Choose your message format](#choose-your-message-format)
- [Installation](#installation)
- [Basic Concepts](#basic-concepts)
- [Your First Multilingual App](#your-first-multilingual-app)
- [Route-based Loading](#route-based-loading)
- [Switching Locales](#switching-locales)
- [Locale-based Routing](#locale-based-routing)
- [Placeholders and Modifiers](#placeholders-and-modifiers)
- [TypeScript](#typescript)
- [Testing Components That Translate](#testing-components-that-translate)
- [Next Steps](#next-steps)

## Requirements

- **Svelte 5 or newer.** The instance is built on runes; there are no stores in
  it.
- **Node 22, Bun 1.2 or Deno 2, or newer.** The package imports no `node:`
  module, so every runtime that runs your SvelteKit build runs it.
- **ESM only.** There is no CommonJS entry.
- **SvelteKit 2.12 or newer** for the docs' SvelteKit snippets (the language
  switcher reads `page` from `$app/state`), and 2.53 or newer with `@sveltekit-i18n/typegen`,
  which needs Vite 8.

The core ships its rune modules **uncompiled**, for the consumer's bundler to
compile. In a SvelteKit app that happens automatically. In a bare Vite or Vitest
setup, add `@sveltejs/vite-plugin-svelte` and make sure the package is not
externalized (in Vitest: `test.server.deps.inline`).

## Choose your message format

The core, [`@sveltekit-i18n/base`](https://github.com/sveltekit-i18n/base),
owns the state, the loading, the caching, the route matching and the SvelteKit
wiring; a parser interpolates the messages. `sveltekit-i18n` is the core with
the [Curly Message Format](https://curlymessage.dev)'s parser wired in, and
this guide uses it. For another format, install the core and that format's
parser instead:

| Format | Install | The parser's one dependency |
| --- | --- | --- |
| [Curly Message Format](https://curlymessage.dev) | `sveltekit-i18n` (the core and [`parser-curly`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly) come with it) | `@curly-message/parser` |
| [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/) | `@sveltekit-i18n/base` and [`@sveltekit-i18n/parser-icu`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-icu) | `intl-messageformat` |
| [Unicode MessageFormat 2](https://unicode.org/reports/tr35/tr35-messageFormat.html) | `@sveltekit-i18n/base` and [`@sveltekit-i18n/parser-mf2`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-mf2) | `messageformat` |
| [i18next](https://www.i18next.com)'s syntax | `@sveltekit-i18n/base` and [`@sveltekit-i18n/parser-i18next`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-i18next) | `i18next` |
| [Fluent](https://projectfluent.org) | `@sveltekit-i18n/base` and [`@sveltekit-i18n/parser-fluent`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-fluent) | `@fluent/bundle` |

The core has no runtime dependencies (`svelte` is a peer), and each parser has
one, the engine of its format. Either way the app gets the same instance, and
the same SvelteKit wiring and helpers: `sveltekit-i18n/kit` wraps the core's
`defineI18n` only to put the parser in, and `sveltekit-i18n/utils` re-exports
the core's helpers, so on the core they come from `@sveltekit-i18n/base/kit`
and `@sveltekit-i18n/base/utils`. Every other package of the family works the
same on both: [`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen),
whose [`extractParams`](https://github.com/sveltekit-i18n/typegen#extractparams)
names the package the parser comes from, the [extensions](./README.md#extensions)
and the [Svelte CLI add-on](https://github.com/sveltekit-i18n/sv), whose
`format` option picks one of the five. Two things differ. On the core the
config states `parser`, built from the parser's own options, `onReport` among
them, which every parser requires to be stated (`null` included);
`sveltekit-i18n` fills that slot itself and takes the curly parser's options
under [`parserOptions`](#parser-options). And the imports name the core and the
parser rather than `sveltekit-i18n`, as the app below shows.

Pick one of the two: with both, the app carries two parsers, and two copies of
the core as soon as the version it installs differs from the one
`sveltekit-i18n` pins. The [playground](https://sveltekit-i18n.github.io/playground) runs a real instance
in each format, and the parsers'
[`BENCH.md`](https://github.com/sveltekit-i18n/parsers/blob/master/BENCH.md)
measures them beside each other.

### Unicode MessageFormat 2

[Your First Multilingual App](#your-first-multilingual-app) in MessageFormat 2
installs the core and the parser in place of `sveltekit-i18n`:

```bash
npm install @sveltekit-i18n/base @sveltekit-i18n/parser-mf2
```

The messages of [Step 1](#step-1-create-translation-files) take the format's
syntax:

```jsonc
// src/lib/translations/en/common.json
{
  "app.name": "My Application",
  "greeting": "Hello, {$name}!",
  "nav.home": "Home",
  "nav.about": "About"
}
```

```jsonc
// src/lib/translations/cs/common.json
{
  "app.name": "Moje Aplikace",
  "greeting": "Ahoj, {$name}!",
  "nav.home": "Domů",
  "nav.about": "O nás"
}
```

The config of [Step 2](#step-2-define-the-config-and-wire-it) states the
parser, and `defineI18n` comes from the core. This is the module
`npx sv add "@sveltekit-i18n=format:mf2+locales:en,cs+routing:cookie"` writes
with no extensions, in a JavaScript project without `paths.base`, but for the
comment on `preferredLocale` and the indentation, which is tabs there; Step 2
adds its `translations` to it:

```javascript
// src/lib/i18n.js
import { defineI18n } from '@sveltekit-i18n/base/kit';
import parser from '@sveltekit-i18n/parser-mf2';

// Where the core's logs and every report go. Replace it to route them all
// elsewhere; `log.level` and `log.prefix` apply to the core's logs only.
const logger = console;
/** @param {{ message: string }} report */
const onReport = (report) => logger.warn(report.message, report);

/** @satisfies {import('@sveltekit-i18n/parser-mf2').Config} */
export const config = {
  defaultLocale: 'en',
  log: { logger },
  parser: parser({ onReport }),
  loaders: [
    {
      locale: ['en', 'cs'],
      namespace: 'common',
      loader: async ({ locale, namespace }) => (await import(`./translations/${locale}/${namespace}.json`)).default,
    },
  ],
};

export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.cookies?.get('lang'),
});
```

Steps 3 to 7 do not change: the hooks, the layouts and the components import
from `#lib/i18n.js`, and `i18n.t('common.greeting', { name: userName })` fills
`{$name}`, by default between the invisible bidi isolation marks U+2068 and
U+2069, which the parser's
[README](https://github.com/sveltekit-i18n/parsers/tree/master/parser-mf2#bidi-isolation)
explains and shows how to switch off.
[Placeholders and Modifiers](#placeholders-and-modifiers) is the Curly Message
Format's; the other formats differ only in the parser, its options and the
syntax of the messages, which each parser's README describes.

The later sections name `sveltekit-i18n`; on the core they read with the
core's and the parser's packages in its place.
[Parser options](#parser-options) are the curly parser's, under
`parserOptions`: another parser takes its own, in its factory, as
`parser({ onReport })` above. [TypeScript](#typescript) takes `Config` from
the parser's package, as
`import parser, { type Config } from '@sveltekit-i18n/parser-mf2'`, and
`defineI18n` from `@sveltekit-i18n/base/kit`.
[Generating the schema](#generating-the-schema) names the parser's package in
`extractParams`, as `extractParams: { from: '@sveltekit-i18n/parser-mf2' }`.

## Installation

In a SvelteKit 3 project that does not use sveltekit-i18n yet, the [Svelte CLI
add-on](https://github.com/sveltekit-i18n/sv) sets it up for you. It asks for
your locales, the message format, the routing, the extensions, typed keys and a
demo page, then installs the packages and writes what [Your First Multilingual
App](#your-first-multilingual-app) walks through: the translations,
`src/lib/i18n`, the hooks, the layouts and `app.html`.

```bash
npx sv add "@sveltekit-i18n"
```

Its `format` option picks the [message format](#choose-your-message-format):
`curly`, the default, installs `sveltekit-i18n`; `icu`, `mf2`, `i18next` and
`fluent` install `@sveltekit-i18n/base` and the format's parser, and write the
same wiring on the core, as [Unicode MessageFormat 2](#unicode-messageformat-2)
shows for `mf2`. `npx sv add "@sveltekit-i18n=format:mf2"` picks it on the
command line and asks for the rest.

To install it by hand instead:

```bash
npm install sveltekit-i18n
# bun add sveltekit-i18n
# deno add npm:sveltekit-i18n
```

That is the whole install. `@sveltekit-i18n/base` (the core) and
`@sveltekit-i18n/parser-curly` (the message parser) come with it: the core's
whole API, its SvelteKit wiring (`sveltekit-i18n/kit`), its helpers
(`sveltekit-i18n/utils`), the parser's types and its build-time
`extractParamsFactory`, `extractSelectorsFactory` and `cst` are re-exported
here. **Do not install them
alongside.** A dependency of your own on the core, at another version than the
one `sveltekit-i18n` pins exactly, gives the app two copies of the core and two
reactive graphs; one on `parser-curly` at another version gives a second
parser, and a second core too wherever the package manager resolves its peer on
the core to a version other than the pin (npm can, on a fresh install, when the
pin is not the newest `base`).

## Basic Concepts

### Locales

A **locale** is a language identifier (`en`, `cs`, `de-DE`). Locale values are
normalized before they key anything, so `EN`, `en` and `en-us` do not become
separate entries — see
[`sanitizeLocales`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#sanitizelocales).

### Translation keys

Translations are nested objects, flattened to dot notation:

```json
{ "nav": { "home": "Home" } }
```

is read as `i18n.t('common.nav.home')` — the loader's namespace, then the path
inside the file.

### Loaders

A **loader** says how and when a chunk of translations is fetched. It names a
`locale`, a `namespace`, an async `loader` function and optionally `routes`.
`locale` and `namespace` may be lists: the loader is then called once per
locale and namespace pair, with the pair in its props. A loader runs lazily,
only when the current route matches its `routes`, and at most once per
freshness window and route params.

### Namespaces

A loader's `namespace` is a prefix for everything that loader returns
(`common`, `home`, `about`). Namespaces are what make lazy loading possible:
one per page, plus a shared one for navigation and errors. A namespace must not
contain dots. (3.0 called it `key`; that spelling still works and logs a
deprecation warning.)

### The instance

Everything lives on one reactive object:

| Member | What it is |
| --- | --- |
| `t(key, payload?, props?)` | translates for the active locale |
| `l(locale, key, payload?, props?)` | translates for a locale the call names |
| `fallbackLocales(locale?)` | the locales a key the locale lacks is read from, in order |
| `locale` | the active locale; assigning it is a fire-and-forget `setLocale()` |
| `locales` | the locales the config knows |
| `loading` | `true` while any activating load is in flight |
| `initialized` | `true` once a locale and a route are set and translations are present |
| `translations` / `rawTranslations` | the tables, after and before preprocessing |
| `loadTranslations`, `loadNamespace`, `setLocale`, `setRoute` | return the promise of the matching load |
| `preload` | the request of a navigation that may never commit; resolves to a token the commit's `loadTranslations()` or `setRoute()` takes as `{ preloaded }` |
| `loadConfig` | returns the promise of the config load |
| `addTranslations`, `invalidate`, `snapshot`, `hydrate`, `destroy` | synchronous |

Reading a property is reactive wherever reads are tracked — a component
template, `$derived`, `$effect`. There are no stores, no `$t`, no `.get()` and
no `.subscribe()`.

**Do not destructure value properties off the instance** — a destructured value
is a one-time snapshot. `t` and `l` are functions and stay reactive even when
destructured, because their tracked reads happen at call time. To read values as
locals in a component, destructure through `$derived`:

```svelte
<script>
  const { loading, locale } = $derived(i18n);
</script>
```

## Your First Multilingual App

We will build an English/Czech app that renders the visitor's language on the
server, hands its state to the browser, and switches language without a
reload. `sveltekit-i18n/kit` does the wiring: one instance per request on the
server, one per tab in the browser.

### Step 1: Create translation files

```
src/lib/
├── i18n.js
└── translations/
    ├── en/
    │   └── common.json
    └── cs/
        └── common.json
```

```jsonc
// src/lib/translations/en/common.json
{
  "app.name": "My Application",
  "greeting": "Hello, {{name}}!",
  "nav.home": "Home",
  "nav.about": "About"
}
```

```jsonc
// src/lib/translations/cs/common.json
{
  "app.name": "Moje Aplikace",
  "greeting": "Ahoj, {{name}}!",
  "nav.home": "Domů",
  "nav.about": "O nás"
}
```

### Step 2: Define the config and wire it

```javascript
// src/lib/i18n.js
import { defineI18n } from 'sveltekit-i18n/kit';

/** @satisfies {import('sveltekit-i18n').Config} */
export const config = {
  defaultLocale: 'en',
  // Available immediately, in every locale — the language switcher renders
  // each language in its own name from these.
  translations: {
    en: { 'lang.en': 'English', 'lang.cs': 'Czech' },
    cs: { 'lang.en': 'Angličtina', 'lang.cs': 'Čeština' },
  },
  loaders: [
    {
      locale: ['en', 'cs'],
      namespace: 'common',
      loader: async ({ locale, namespace }) => (await import(`./translations/${locale}/${namespace}.json`)).default,
    },
  ],
};

export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.cookies?.get('lang'),
});
```

**Why no instance here?** A module that creates an instance is evaluated
**once per process** on the server, not once per request, so a module-level
instance would be shared by every visitor rendered at the same time — one
visitor's language would end up in another visitor's HTML. `defineI18n` builds
an instance per request on the server and one per tab in the browser; the
module exports the config and the four functions that do that.

**Which locale.** Each request takes the first of these that matches a locale
the config serves: `preferredLocale(event)` (here the `lang` cookie the
switcher below writes), the `Accept-Language` header, `defaultLocale`, then
the first locale the config serves. A visitor asking for
`en-GB` gets `en`.

There is **no `parser` slot**: this package fills it with the Curly Message
Format parser. Its options live under
[`parserOptions`](#parser-options). On the core with another format, the
config states the parser, as [Unicode MessageFormat 2](#unicode-messageformat-2)
shows.

### Step 3: Hook the server

The snippets import from `src/lib` through `#lib`, the entry `sv create`
scaffolds in the `imports` field of a SvelteKit 3 app's `package.json`, and name
the file's extension, which TypeScript needs to resolve such an import. A
SvelteKit 2 app adds the same entry, `"imports": { "#lib/*": "./src/lib/*" }`,
or imports from `$lib` instead, without the extension — as it must on Vite 5
when a `.ts` file is imported from a `.js` module or a plain `<script>`.

```javascript
// src/hooks.server.js
export { handle } from '#lib/i18n.js';
```

```html
<!-- src/app.html -->
<html lang="%lang%" dir="%dir%">
```

`handle` fills `%lang%` with the negotiated locale and `%dir%` with its
direction (`ltr` or `rtl`), in the `<html>` tag.

### Step 4: Load in the root layout

```javascript
// src/routes/+layout.server.js
export { load } from '#lib/i18n.js';
```

```javascript
// src/routes/+layout.js
export { load } from '#lib/i18n.js';
```

One `load` serves both files. On the server it negotiates the locale, loads it
for the route into a fresh instance and returns that instance's state. The
universal half builds the instance the app renders with from that state, so
the loaders the server ran do not run again in the browser, and returns it as
`data.i18n`.

### Step 5: Provide the instance

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { use } from '#lib/i18n.js';
  import LanguageSwitcher from '#lib/components/LanguageSwitcher.svelte';

  let { data, children } = $props();

  use(() => data);
</script>

<header>
  <LanguageSwitcher />
</header>

{@render children()}
```

`use()` provides the instance to every component below, switches the locale
and follows the route as each navigation commits, and keeps
`<html lang>` and `dir` in sync. Call it once, here.

The children render unconditionally: [Step 4](#step-4-load-in-the-root-layout)
already awaited the load, so the markup the server sends is translated, and
gating the whole tree on `loading` would blank text that is already on the page
— on the first paint and again on every locale switch. Where a switch is worth
signalling, show the hint beside the content rather than instead of it:

```svelte
<header>
  <LanguageSwitcher />
  {#if data.i18n.loading}<span class="spinner" aria-live="polite"></span>{/if}
</header>
```

### Step 6: Use translations in components

```svelte
<!-- src/routes/+page.svelte -->
<script>
  import { get } from '#lib/i18n.js';

  const i18n = get();

  const userName = 'World';
</script>

<h1>{i18n.t('common.app.name')}</h1>
<p>{i18n.t('common.greeting', { name: userName })}</p>
<p>Current locale: {i18n.locale}</p>

<nav>
  <a href="/">{i18n.t('common.nav.home')}</a>
  <a href="/about">{i18n.t('common.nav.about')}</a>
</nav>
```

`get()` returns the instance `use()` provided, in any component below the root
layout — the error page included. `t()` reads the reactive translation table
and the reactive locale, so the rendered text updates when either changes — no
subscription, no `$` prefix. Translate in markup, not in `load`: a string built
in `load` stays in the locale of that pass.

### Step 7: Run it

```bash
npm run dev
```

Visit `http://localhost:5173`. View the page source: the translated text and
`<html lang>` are in the HTML the server sent, not filled in afterwards.

## Route-based Loading

For anything larger than one page, load a namespace only where it is used.

### Add page-specific translations

```
src/lib/translations/
├── en/
│   ├── common.json
│   ├── home.json
│   └── about.json
└── cs/
    ├── common.json
    ├── home.json
    └── about.json
```

```jsonc
// src/lib/translations/en/home.json
{
  "title": "Welcome Home",
  "content": "This is the homepage content."
}
```

```jsonc
// src/lib/translations/en/about.json
{
  "title": "About Us",
  "content": "Learn more about our company."
}
```

### Scope the loaders with `routes`

```javascript
// src/lib/i18n.js
const fromFile = async ({ locale, namespace }) => (await import(`./translations/${locale}/${namespace}.json`)).default;

export const config = {
  defaultLocale: 'en',
  translations: {
    en: { 'lang.en': 'English', 'lang.cs': 'Czech' },
    cs: { 'lang.en': 'Angličtina', 'lang.cs': 'Čeština' },
  },
  loaders: [
    // No `routes` → loaded on every page
    { locale: ['en', 'cs'], namespace: 'common', loader: fromFile },

    // Homepage only
    { locale: ['en', 'cs'], namespace: 'home', routes: ['/'], loader: fromFile },

    // About page only
    { locale: ['en', 'cs'], namespace: 'about', routes: ['/about'], loader: fromFile },
  ],
};
```

`routes` entries may be exact strings, regular expressions (`[/^\/products/]`)
or anything with a `test(route)` method. The wiring hands every navigation's
pathname to the instance, so nothing else has to change.

```svelte
<!-- src/routes/about/+page.svelte -->
<script>
  import { get } from '#lib/i18n.js';

  const i18n = get();
</script>

<h1>{i18n.t('about.title')}</h1>
<p>{i18n.t('about.content')}</p>
```

**A namespace may be split.** Each loader is recorded on its own, so several
loaders can fill one namespace from different routes — each part loads where
its route matches and merges into what the others delivered.

**Route params.** A named capture group in a route `RegExp` reaches the loader
as `params`, and the loader runs again when the params change, replacing what
it delivered for the previous ones:

```javascript
{
  locale: ['en', 'cs'],
  namespace: 'article',
  routes: [/^\/article\/(?<slug>[^/]+)/],
  loader: async ({ locale, params }) => (await fetch(`${import.meta.env.VITE_API_ORIGIN}/api/articles/${params.slug}/i18n/${locale}`)).json(),
}
```

A loader runs on the server too, where `fetch` takes only an absolute URL
(the core hands a loader no `fetch` of its own), so build the URL from an
origin, as `VITE_API_ORIGIN` does here, or back the loader with a remote
`query`.

A loader receives `{ locale, namespace, route, params }`. `route` is context,
not a cache key: a loader runs once per freshness window and route params, so
data that varies by route belongs in a param or in `routes`.

## Switching Locales

```svelte
<!-- src/lib/components/LanguageSwitcher.svelte -->
<script>
  import { get } from '#lib/i18n.js';

  const i18n = get();

  const switchTo = (next) => {
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    i18n.locale = next;
  };
</script>

<div class="language-switcher">
  {#each i18n.locales as loc (loc)}
    <button onclick={() => switchTo(loc)} class:active={i18n.locale === loc}>
      {i18n.l(loc, `lang.${loc}`)}
    </button>
  {/each}
</div>

<style>
  .language-switcher {
    display: flex;
    gap: 0.5rem;
  }

  button {
    padding: 0.5rem 1rem;
    border: 1px solid #ccc;
    background: white;
    cursor: pointer;
  }

  button.active {
    background: #007bff;
    color: white;
    border-color: #007bff;
  }
</style>
```

`l(locale, key)` translates for a locale the call names instead of the active
one — which is how each button reads in its own language: `l('cs', 'lang.cs')`
is `Čeština` even while the app is in English. (`t('lang.cs')` would give
`Czech`, the name in the active language.)

**The server's answer rules.** A switch in the browser stands across
navigations until the server answers differently. The cookie is what
`preferredLocale` reads, so the server's next answer is the new locale: the
choice survives a reload, and the server renders it directly. Without the
cookie, the switch lasts until a reload.

**What happens on a click:**

1. The cookie is written, and `i18n.locale = next` starts the load.
2. Missing namespaces for the new locale are fetched; ones already held are not.
3. `loading` is `true` while that runs.
4. `locale` advances, every `t()` and `l()` read re-renders, and `use()`
   updates `<html lang>` and `dir`.

To know when the switch finished, await it instead:

```javascript
await i18n.setLocale('cs');
```

## Locale-based Routing

For `/en/about` and `/cs/about`, put the routes under a `[lang]` parameter and
let `preferredLocale` read it:

```
src/routes/
├── +layout.js
├── +layout.server.js
├── +layout.svelte
└── [lang]/
    ├── +page.svelte
    └── about/
        └── +page.svelte
```

```javascript
// src/lib/i18n.js
export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.params.lang,
});
```

The locale then comes from the URL — which is also what a prerendered page
needs, since it has no visitor to read a cookie from. A link to another
locale's URL switches the tab when the navigation commits. Loader `routes` see
the locale segment, since they match the URL's pathname: scope them with a pattern
such as `/^\/[^/]+\/about$/`.

## Placeholders and Modifiers

Messages use the [Curly Message Format](https://curlymessage.dev).

```json
{
  "greeting": "Hello, {{name}}!",
  "welcome": "Welcome, {{name; default:Guest;}}!",
  "items": "You have {{count}} {{count:plural; one:item; other:items;}}.",
  "price": "Total: {{amount:currency;}}",
  "updated": "Updated {{time:ago;}}"
}
```

```javascript
i18n.t('common.greeting', { name: 'Alice' });                              // → "Hello, Alice!"
i18n.t('common.welcome', {});                                              // → "Welcome, Guest!"
i18n.t('common.items', { count: 1 });                                      // → "You have 1 item."
i18n.t('common.items', { count: 5 });                                      // → "You have 5 items."
i18n.t('common.price', { amount: 99.99 }, { currency: { currency: 'USD' } }); // → "Total: $99.99"
i18n.t('common.updated', { time: -3600000 });                              // → "Updated 1 hour ago"
```

The second argument is the **payload** (the values placeholders name), the third
the per-call **props** (formatting options, keyed by modifier name). Built-in
modifiers are `number`, `date`, `ago` and `currency`, the plural selections
`plural` and `ordinal`, which select by the locale's CLDR plural categories, and
the comparisons `eq`, `ne`, `lt`, `lte`, `gt` and `gte`. The full syntax is in the
[parser's README](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly).

### Parser options

```javascript
/** @type {import('sveltekit-i18n').Config} */
export const config = {
  parserOptions: {
    // The bottom formatting layer; call props and payload wrappers layer over it.
    modifierDefaults: {
      number: { maximumFractionDigits: 2 },
      currency: { currency: 'USD' },
    },
    // Your own modifiers, over the built-in ones.
    customModifiers: {
      upper: ({ value }) => value.toUpperCase(),
    },
  },
  loaders: [/* … */],
};
```

Reports never raise: a placeholder that cannot resolve takes its fallback and
the rest of the message renders, and the report goes to the logger
[`log`](./README.md#log) configures, at `warn`.
[`onReport`](./README.md#parseroptionsonreport) sends reports elsewhere, and
`null` discards them.

Two more options govern how a payload's values are read —
[`recognizeWrappers`](./README.md#parseroptionsrecognizewrappers) and
[`onSuspectValue`](./README.md#parseroptionsonsuspectvalue). All five are in
the [reference](./README.md#parser-options).

## TypeScript

The config type is exported as `Config`:

```typescript
import { type Config } from 'sveltekit-i18n';
import { defineI18n } from 'sveltekit-i18n/kit';

export const config = { loaders: [/* … */] } as const satisfies Config;

export const { handle, load, use, get } = defineI18n(config);
```

`satisfies` checks the config, and `as const` keeps its locales as literals:
`satisfies Config` alone widens them to `string`, since `Config` types a locale
as a `string`. Annotating it instead (`const config: Config = …`) makes the
annotation, not the literal, the type `defineI18n` sees. Either way costs the
locale completion the literal would have given `setLocale()`, `l()`,
`invalidate()` and `locale`; passing the literal straight to `defineI18n`
keeps it too. The completion is a
hint, never a constraint: a locale can arrive from a URL, a cookie or an
`Accept-Language` header, so any string still compiles.

### Typing keys and payloads with `schema`

A schema maps each key to the payload its message expects. Register it once
for the app — a global script filling the global `SvelteKitI18n.Register`
interface — and every instance whose config states no `schema` is typed by it:
`get()`, `use()` and `data.i18n` from `defineI18n(config)`, and
`new I18n(config)`. [typegen](#generating-the-schema) writes that file for you;
by hand, it is:

```typescript
// src/i18n-schema.d.ts — a global script: no top-level import or export
interface TranslationSchema {
  'common.greeting': { name: string };
  'common.nav.home': never;
}

declare namespace SvelteKitI18n {
  interface Register {
    schema: TranslationSchema;
  }
}
```

```typescript
export const { handle, load, use, get } = defineI18n(config);

const i18n = get();

i18n.t('common.greeting', { name: 'Alice' }); // ok
i18n.t('common.nav.home');                    // ok — takes no payload
i18n.t('common.greting', { name: 'Alice' });  // Error: not a key of the schema
i18n.t('common.greeting', {});                // Error: `name` is required
```

The registry needs `sveltekit-i18n` 3.1 or newer; an older core ignores it
without a diagnostic. A config may instead state its own `schema`, which wins
over the registry. Only the schema's **type** is read, which is why `{} as …`
is the idiom:

```typescript
defineI18n({ ...config, schema: {} as TranslationSchema });
```

A schema whose keys are not a closed set (`Record<string, …>`, or no keys at
all) degrades to plain `string` keys rather than rejecting every call, so
`schema: {}` opts an instance out of the registry where the constructor infers
the config's type (a type argument decides on its own) — for a second instance
with a catalogue of its own, a test, a story. The registry covers the whole
program, so only the app registers: a library never does.

### Generating the schema

Writing the schema by hand does not scale.
[`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen) is a
Vite plugin that writes it from your translations:

```bash
npm install -D @sveltekit-i18n/typegen
```

```javascript
// vite.config.js
import { sveltekit } from '@sveltejs/kit/vite';
import { typegen } from '@sveltekit-i18n/typegen';

export default {
  plugins: [
    sveltekit(),
    typegen({
      config: 'src/lib/i18n.js',
      extractParams: { from: 'sveltekit-i18n' },
    }),
  ],
};
```

It evaluates `src/lib/i18n.js` the way `vite dev` would, reads its `config`
export, runs the loaders, and writes `src/i18n-schema.d.ts` on `vite build` and
whenever a translation changes under `vite dev`. The payloads come from this
package's `extractParamsFactory`, which `extractParams: { from: 'sveltekit-i18n' }`
points at. The file declares a global `TranslationSchema` and registers it, so the config module needs nothing more:

```javascript
// src/lib/i18n.js
// @ts-check
import { defineI18n } from 'sveltekit-i18n/kit';

export const config = {/* as in Step 2 */};

export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.cookies?.get('lang'),
});
```

sveltekit-i18n 3.0 has neither `/kit` nor the registry: there point the slot
of the config handed to `new I18n()` at it, `schema: /** @type {TranslationSchema} */ ({})`,
in TypeScript `schema: {} as TranslationSchema`.
JavaScript files need `// @ts-check` (or `checkJs`) for the types to be
checked at all. Add `src/i18n-schema.d.ts` to
`.gitignore`: it is reproducible from your translations. The file does not
exist until Vite first runs the plugin: `vite dev` or `vite build` writes an
empty placeholder first, under which `t()` takes plain strings, then the
generated schema. A type check that runs before any Vite run — a fresh clone,
or CI running only `svelte-kit sync && svelte-check` — sees no schema: keys
are plain strings, and a config that casts to `TranslationSchema` fails on the
missing name. Run `vite build` first.

To read keys as members of `t` — `i18n.t.home.title()`, typed from the same
schema — add
[`@sveltekit-i18n/extension-typed-access`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access)
to the config's `extensions` (see [Keys as members of `t`](./README.md#keys-as-members-of-t)).

### One payload type for every message

State it through the type arguments — annotating the config variable does not:

```typescript
import { I18n, type Config } from 'sveltekit-i18n';

type Payload = { name: string };

const config: Config<Payload> = { loaders: [/* … */] };

export const i18n = new I18n<Config<Payload>, Payload>(config);
```

This is for an app without a registered schema: `Config<Payload>` leaves the
schema slot `any`, so a registered schema types the instance instead. See the
[opt-out](./README.md#one-payload-type-for-every-message).

### `instanceof` does not hold

`new I18n(config)` returns the **core's** instance (and `config.extensions` may
replace it again), so `i18n instanceof I18n` is `false`. Test for a member you
use instead. This is documented, not fixed.

## Testing Components That Translate

A real instance is cheap and synchronous: `translations` are available before
any loader runs, so its first load activates the locale before it returns, and
a test needs no loader, no `await` and no mock.

```javascript
import { I18n } from 'sveltekit-i18n';

const i18n = new I18n({
  defaultLocale: 'en',
  translations: { en: { 'common.greeting': 'Hello, {{name}}!' } },
});

i18n.loadTranslations('en');

i18n.t('common.greeting', { name: 'Alice' }); // → "Hello, Alice!"
```

A component that reads the instance through `get()` finds it where `use()` put
it, which a test renders without. Hand it a real instance by mocking your
module's `get`:

```javascript
import { render } from '@testing-library/svelte';
import { vi } from 'vitest';
import Greeting from '#lib/components/Greeting.svelte';

vi.mock('#lib/i18n.js', async () => {
  const { I18n } = await import('sveltekit-i18n');
  const i18n = new I18n({
    defaultLocale: 'en',
    translations: { en: { 'common.greeting': 'Hello, {{name}}!' } },
  });

  i18n.loadTranslations('en');

  return { get: () => i18n };
});

render(Greeting);
```

Where a stub is enough, `t` is a plain function on a plain object:

```javascript
const i18n = { t: (key) => key, locale: 'en', locales: ['en'] };
```

Because each test builds its own instance, there is no state to reset between
cases — the same property that makes per-request instances right on the server.

## Next Steps

### 📚 Learn More

- **[API Documentation](./README.md)** – this package's reference
- **[Core API reference](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md)** – every shared member, in full
- **[Architecture Overview](./ARCHITECTURE.md)** – how everything works
- **[Best Practices](./BEST_PRACTICES.md)** – recommended patterns and organization
- **[Troubleshooting](./TROUBLESHOOTING.md)** – common issues and solutions

### 🔧 Where to go from here

- **What `/kit` does, and its pitfalls** – prerendering, caching negotiated
  responses, combining `handle` and `load` with your own:
  [SvelteKit](./README.md#sveltekit).
- **Loading translations from an API or a CMS** – a loader is just an async
  function; pair a finite `cache` (or `invalidate()`) with a source that changes
  while the app runs, or set `cache: false` on a loader whose source caches on
  its own.
- **Namespaces on demand** – `loadNamespace('editor')` loads one namespace for
  a modal or a panel, whatever the route.
- **An app under a base path** – set `config.basePath` to SvelteKit's `paths.base`.
- **`preprocess`** – how loaded payloads are flattened (`'full'`,
  `'preserveArrays'`, `'none'`, or your own function).
- **Extensions** – `config.extensions` pipes the constructed instance through
  adapter functions, left to right, and `new I18n(config)` evaluates to the last
  one's output. The `$t` store form is one of them:
  [`@sveltekit-i18n/extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores).
  [`@sveltekit-i18n/extension-typed-access`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access)
  reads keys as members of `t`, and
  [`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html)
  and [`@sveltekit-i18n/extension-markdown`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown)
  render the markup or the Markdown a message carries as elements, without
  `{@html}`, as `extension-slate`, `extension-portable-text`,
  `extension-prosemirror` and `extension-contentful` render the rich-text
  documents a CMS delivers (see [Extensions](./README.md#extensions)).
- **A different message format** – this package fills the parser slot itself, so
  another format means building on
  [`@sveltekit-i18n/base`](https://github.com/sveltekit-i18n/base) directly.

### 💡 Tips

1. **Export the config, let `/kit` build the instances.** One per request on
   the server, one per tab in the browser, reached through `get()`.
2. **Start with one namespace** (`common`) and split by route when it grows.
3. **Await the load methods** instead of polling `loading` —
   `loadTranslations`, `loadNamespace`, `setLocale` and `setRoute` each return
   the promise of the matching load.
4. **Consistent keys** – dot notation, clear naming (`page.section.item`).

## Need Help?

- **[Troubleshooting Guide](./TROUBLESHOOTING.md)** – common issues
- **[GitHub Issues](https://github.com/sveltekit-i18n/lib/issues)** – report bugs or ask questions
- **[Examples](../examples)** – standalone applications on v3

Happy translating! 🌍
