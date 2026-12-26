# sveltekit-i18n API Documentation

Complete API reference for `sveltekit-i18n` – [`@sveltekit-i18n/base`](https://github.com/sveltekit-i18n/base)
wired with [`@sveltekit-i18n/parser-curly`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly),
shipped as one install.

The snippets import from `src/lib` through `#lib`, the entry `sv create`
scaffolds in the `imports` field of a SvelteKit 3 app's `package.json`, and name
the file's extension, which TypeScript needs to resolve such an import. A
SvelteKit 2 app adds the same entry, `"imports": { "#lib/*": "./src/lib/*" }`,
or imports from `$lib` instead, without the extension — as it must on Vite 5
when a `.ts` file is imported from a `.js` module or a plain `<script>`.

## Table of Contents

- [What this package is](#what-this-package-is)
- [Installation and packaging](#installation-and-packaging)
- [Configuration](#configuration)
- [Parser options](#parser-options)
- [The instance](#the-instance)
- [Message format](#message-format)
- [Exported types](#exported-types)
- [Utilities](#utilities)
- [TypeScript](#typescript)
- [Extensions](#extensions)
- [SvelteKit](#sveltekit)
- [Server-Side Rendering](#server-side-rendering)
- [Testing components that translate](#testing-components-that-translate)
- [Migrating from v2](#migrating-from-v2)
- [Upgrading from 3.7](#upgrading-from-37)
- [Upgrading from 3.6](#upgrading-from-36)
- [Upgrading from 3.5](#upgrading-from-35)
- [Upgrading from 3.4](#upgrading-from-34)
- [Upgrading from 3.3](#upgrading-from-33)
- [Upgrading from 3.2](#upgrading-from-32)
- [Upgrading from 3.1](#upgrading-from-31)
- [Upgrading from 3.0](#upgrading-from-30)
- [See Also](#see-also)

## What this package is

The core owns translation state, loading, caching, route matching and
preprocessing. It does **not** own message interpolation — a parser does, and
the core takes one through `config.parser`. This package fills that slot with
`parser-curly` and re-exports the core's whole surface, so an application
installs one package and never states a parser.

What follows from that:

- **`config` has no `parser` slot.** Passing one is a type error. The parser's
  own options live under [`config.parserOptions`](#parser-options).
- **Everything else is the core's**, unchanged. The members below are the core's
  members; this document describes them at the level a consumer of this package
  needs and links to the
  [base API documentation](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md)
  for the full detail.
- **Every name the core publishes is reachable from here.** `Config` and
  `Parser` already name this package's own types, so the core's namespaces of
  those names are re-exported as [`BaseConfig` and `BaseParser`](#exported-types),
  and the core's instance type as `BaseI18n`, since `I18n` types this package's.
- **Three entry points, like the core's.** `sveltekit-i18n` carries the
  instance and the types, [`sveltekit-i18n/kit`](#sveltekit) the SvelteKit
  wiring, and [`sveltekit-i18n/utils`](#utilities) the helpers. Every instance
  either of the first two builds has the parser in place.

```javascript
// src/lib/i18n.js
import { I18n } from 'sveltekit-i18n';

/** @satisfies {import('sveltekit-i18n').Config} */
export const config = {
  loaders: [
    {
      locale: ['en', 'cs'],
      namespace: 'common',
      loader: async ({ locale, namespace }) => (await import(`./translations/${locale}/${namespace}.json`)).default,
    },
  ],
};

export const i18n = new I18n(config);
```

`I18n` is a named export; the default export is the same binding, so
`import I18n from 'sveltekit-i18n'` works too. A module-level instance like
this one suits a client-only app; an app that renders on a server builds its
instances through [`sveltekit-i18n/kit`](#sveltekit).

**⚠️ `i18n instanceof I18n` is `false`.** The constructor returns the core's
instance rather than one of its own, and [`config.extensions`](#extensions) may
replace it again. Feature-detect (`typeof i18n.t === 'function'`) if you have to
test a value; the caveat is documented rather than fixed.

## Installation and packaging

In a SvelteKit 3 project, `npx sv add "@sveltekit-i18n"` runs the
[Svelte CLI add-on](https://github.com/sveltekit-i18n/sv), which installs the
packages and writes the wiring the [Getting Started guide](./GETTING_STARTED.md)
walks through. Its `format` option picks the message format: `curly`, the
default, installs this package; `icu`, `mf2`, `i18next` and `fluent` install
`@sveltekit-i18n/base` and the format's parser instead, as
[Choose your message format](./GETTING_STARTED.md#choose-your-message-format)
sets out. By hand:

```bash
npm install sveltekit-i18n
```

That is the whole install. `@sveltekit-i18n/base` and
`@sveltekit-i18n/parser-curly` come with it.

**⚠️ Do not install them alongside.** A core at another version than the one
`sveltekit-i18n` pins exactly puts two copies of it in one application, which
means two reactive graphs: an instance built from one of them is invisible to
components reading the other. Every name the core publishes is reachable from
here — [`tests/specs/exports.spec.ts`](../tests/specs/exports.spec.ts) fails if
one stops being — so nothing this package builds on has to be installed beside
it. Of the parser this package re-exports its types (`Parser`, `Modifier`,
`Report`, `Cst`, `FormatParser`) and its build-time [`extractParamsFactory`](#extractparamsfactory),
[`extractSelectorsFactory`](#extractselectorsfactory) and [`cst`](#cst); the parser factory itself is wired internally, so there is
nothing to construct.

| Aspect | Requirement |
| --- | --- |
| Module format | ESM only — there is no CJS entry |
| Node | `>=22` |
| Svelte | `>=5` (peer dependency; the instance is runes-based) |
| SvelteKit | `>=2.12` for the docs' snippets (the language switcher reads `page` from `$app/state`); `>=2.53` with [typegen](#generating-the-schema-with-typegen), which needs Vite 8 |

The core ships its rune modules **uncompiled**, for the consumer's bundler to
compile. In a SvelteKit application that is automatic. In a bare Vite or Vitest
setup, add `@sveltejs/vite-plugin-svelte` and make sure the core is not
externalized — in Vitest that means `test.server.deps.inline`, since an
externalized dependency never reaches the plugin.

## Configuration

The config is the core's config minus `parser`, plus `parserOptions`:

```javascript
import { I18n } from 'sveltekit-i18n';

/** @type {import('sveltekit-i18n').Config} */
export const config = {
  loaders: [/* ... */],
  parserOptions: {/* parser-curly options */},
};

export const i18n = new I18n(config);
```

Every slot is optional. An instance built with no config at all is valid — it
renders nothing until [`loadConfig()`](#loadconfigconfig) gives it one.

| Slot | Type | Default | What it does |
| --- | --- | --- | --- |
| [`parserOptions`](#parser-options) | `Parser.Options`, with `onReport` optional | reports to the [`log`](#log) logger | options for the bundled curly parser |
| `loaders` | `readonly Loader.LoaderModule[]` | – | how and when translations are fetched |
| `translations` | `Translations.T` | – | locale-indexed seed data, present before any loader runs |
| `basePath` | `string` | – | SvelteKit's `paths.base`, stripped from every route handed in |
| `defaultLocale` | `string \| { [locale]: string \| string[] }` | – | the locale used when the requested one is served by nothing |
| `initLocale` | `string` | – | deprecated: load and activate this locale on construction |
| `fallbackLocale` | `string \| { [locale]: string \| string[] }` | – | locale read when a key is missing in the active one |
| `fallbackValue` | `any` | the key itself | what `t`/`l` return for a missing key |
| `preprocess` | `'full' \| 'preserveArrays' \| 'none' \| fn` | `'full'` | how loaded data is transformed before it is stored |
| `sanitizeLocales` | `boolean \| (locale) => string` | `true` | how locale identifiers are normalized |
| `cache` | `number` (ms) \| `false` | `Number.POSITIVE_INFINITY` | how long loaded translations stay fresh |
| `log` | `{ level?, prefix?, logger? }` | `{ level: 'warn', prefix: '[i18n]: ', logger: console }` | diagnostics |
| `schema` | type-only map of key → payload | – | types the keys and payloads of `t`/`l` |
| `extensions` | `readonly Extension.T[]` | `[]` | adapter functions the constructed instance is piped through |

### `loaders`

Each entry declares a `locale`, a `namespace` (the prefix its data is stored
under — no dots) and an async `loader`. Both `locale` and `namespace` may be
arrays: the descriptor then stands for one loader per locale and namespace
pair, called with that pair in its props. An optional `routes` array scopes
it: a string (an exact match), a `RegExp`, or a predicate given the route
path, matched without [`basePath`](#basepath). An object with a `test` method
(`Loader.RouteMatcher`) still works, and is deprecated: pass a predicate
instead.

```javascript
/** @satisfies {import('sveltekit-i18n').Config} */
const config = {
  loaders: [
    // Every page, one call per locale and namespace
    {
      locale: ['en', 'cs'],
      namespace: ['common', 'nav'],
      loader: async ({ locale, namespace }) => (await import(`./${locale}/${namespace}.json`)).default,
    },
    // Product pages only
    {
      locale: 'en',
      namespace: 'products',
      routes: [/^\/products/],
      loader: async () => (await import('./en/products.json')).default,
    },
    // A predicate, given the route path
    {
      locale: 'en',
      namespace: 'docs',
      routes: [(route) => route === '/docs' || route.startsWith('/docs/')],
      loader: async () => (await import('./en/docs.json')).default,
    },
    // A named group is a route param, handed to the loader
    {
      locale: 'en',
      namespace: 'article',
      routes: [/^\/article\/(?<id>[^/]+)/],
      loader: async ({ locale, params }) => (await fetch(`${import.meta.env.VITE_API_ORIGIN}/api/articles/${params.id}/i18n/${locale}`)).json(),
    },
  ],
};
```

A loader receives `{ locale, namespace, route, params }` — plain data, so it
can be backed by anything, a SvelteKit remote `query` included. A loader runs on the server too, where `fetch` takes only an absolute URL
(the core hands a loader no `fetch` of its own), so build the URL from an
origin, as `VITE_API_ORIGIN` does here, or back the loader with a remote
`query`.

**`key` is the deprecated spelling of `namespace`.** It still works, takes a
single namespace, and is reported through the logger at `warn` once per loader
descriptor; it is removed in the next major. Naming both is a type error.

- **A loader runs once per freshness window and route params.** Its record is
  kept per loader, not per namespace, so a namespace can be split into
  `routes`-scoped loaders: each part loads on its own route and merges into the
  rest. `route` is context, not a cache key — data that varies by route is
  captured as a route param or scoped with `routes`.
- **Route params.** A named capture group in a route `RegExp` reaches the
  loader as `params`, and the loader runs again when they change; its new data
  replaces what it delivered for the previous params. Use `(?:...)` where you
  only need grouping.
- **A number as `cache`** gives the loader a freshness window of its own, in
  milliseconds, in place of the config's [`cache`](#cache), whatever that is:
  `cache: 60_000` runs it again on the first activating trigger once a minute
  has passed since its window opened. `cache: 0` is such a window, always stale, not `cache: false`.
- **`cache: false`** marks a loader whose source caches on its own — a remote
  `query`, an SWR layer, an HTTP cache. It runs on every trigger that selects
  it, sharing a fetch of it already in flight for the same params and route,
  and the config's [`cache`](#cache) window does not cover it. A call handed a
  [`preload()`](#preloadlocale-route) token shows what that preload fetched
  instead of running it again. What the preload shared from a fetch already in
  flight is shown, then fetched again behind it, since that fetch started
  before the navigation was requested.
- **A loader that throws** is logged and runs again on the next trigger; the
  rest of the load lands without it. One that returns nothing has answered and
  counts as loaded.
- **`required: true`** marks a loader the app cannot render without. Whatever
  it throws rejects the load, once the other loaders have settled: the locale
  does not advance, the call is undone, and every call that shares the load
  rejects, a warm one and a [`preload()`](#preloadlocale-route) included. A
  fallback locale's `required` loader counts too. The load rejects with an
  `Error` whose `name` is `'RequiredLoaderError'`, with the `locale` and the
  `namespace` of the loader and what it threw as `cause`
  (`Loader.RequiredError`); a `redirect()` or an `error()` below 500 rejects
  as it is. Awaited in a SvelteKit `load`, the wiring's included, it is an
  [unknown error](https://svelte.dev/docs/kit/errors#Unknown-errors)
  (SvelteKit 2 calls it unexpected): a 500 that reaches `handleError`, as
  [`examples/locale-param`](../examples/locale-param) shows. Only a boolean is
  accepted.
- **SvelteKit's `redirect()` and `error()` below 500** are the exception: they
  reject the load, the locale does not advance, and the call is undone. Awaited
  in a `load`, they reach SvelteKit, which follows them. A loader that
  redirects must not run on the page it redirects to.

**📖 Full detail** (sharing a namespace, route params, `cache: false`,
`required`, control flow and where SvelteKit follows it):
[base — `loaders`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#loaders).

**Loading at build time.** A static import into [`translations`](#translations)
lands in the bundle, an `import()` loader in a chunk per file the bundler
emits, a loader that calls `fetch` or a remote `query` reads at run time, and
one that calls a remote `prerender` reads a CMS once, at build time, into a
static file per argument. How the four compare, and how each combines with
prerendering and the SSR hand-off:
[base — Loading at build time](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#loading-at-build-time).
The [locale-router-static example](../examples/locale-router-static), which
prerenders every page, uses the first two, and the
[cms-prerender example](../examples/cms-prerender) the last.

### `translations`

Locale-indexed data that is present before any loader runs — language names,
critical strings:

```javascript
const config = {
  translations: {
    en: { 'languages.en': 'English', 'languages.cs': 'Czech' },
    cs: { 'languages.en': 'Angličtina', 'languages.cs': 'Čeština' },
  },
};
```

It is applied synchronously during construction, and it only **seeds** the
tables: it records nothing, so a loader of a namespace it names still runs on
its triggers and merges over it. To hand a server's state to the client, use
[`hydrate()`](#hydrateenvelope), or let [`sveltekit-i18n/kit`](#sveltekit) do
it.

### `defaultLocale`

The locale used when the requested one is served by nothing, the same with
[`sveltekit-i18n/kit`](#sveltekit) and with `new I18n(config)`. It never starts
a load.

```javascript
const config = {
  defaultLocale: 'en',
  loaders: [/* ... */],
};
```

With `sveltekit-i18n/kit` it is the locale a visitor gets when nothing they
prefer is served (see [Which locale](#which-locale)). With `new I18n(config)`
a request for a locale no loader and no `translations` serve activates it
instead: `loadTranslations('de')` on a config serving only `en` and `cs`
makes [`locale`](#locale) `'en'`. The constructor loads nothing for it, so the
first load is yours to start, as the `load` of a SvelteKit app does anyway.

As a map it selects per requested locale: a key names a locale to select for,
`'*'` every locale no key names, and a value the locale to use, or a list of
them, of which the first one served is taken —
`{ sk: 'cs', '*': 'en' }` gives a visitor asking for Slovak Czech, anyone else
English. A locale the config serves is never redirected.

A config that states `defaultLocale` selects by it alone: `fallbackLocale`
then only supplies missing translations, so a request for a locale nothing
serves no longer activates it, and `sveltekit-i18n/kit` tries neither it nor
`initLocale`. A config without `defaultLocale` selects as it did before the
key existed.

**📖 Full detail** (how a map's keys are matched, with `sveltekit-i18n/kit`
and without it):
[base — `defaultLocale`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#defaultlocale).

### `initLocale`

**Deprecated:** state [`defaultLocale`](#defaultlocale) instead. Without
`sveltekit-i18n/kit`, also start the first load yourself:
`i18n.loadTranslations(locale)` is the load the constructor started.

`initLocale` starts a load on construction and activates that locale once it
resolves, beside a `defaultLocale` too. With
[`sveltekit-i18n/kit`](#sveltekit) it is a negotiation candidate instead, in a
config without `defaultLocale`: the locale a visitor gets when nothing they
prefer is served, loaded only when negotiation picks it (see
[Which locale](#which-locale)).

A config that states it is reported at `warn`, through the logger
[`log`](#log) configures, once per config: a copy, a
[`loadConfig()`](#loadconfigconfig) of it and the instances
`sveltekit-i18n/kit` builds from it count as one.

### `fallbackLocale`

Read whenever a key is missing in the active locale. Its translations are
loaded alongside, which roughly doubles what a page fetches, so use it
deliberately.

A map names the fallbacks per locale, one locale or a list in the order a
missing key is read in:

```javascript
const config = {
  fallbackLocale: { sk: ['cs', 'en'], '*': 'en' },
  loaders: [/* ... */],
};
```

The active locale reads its own key, then the key of the nearest range above
it (`sk-SK` reads `sk`), then `'*'`. The lists do not chain, a locale is no
fallback of itself, and a key with an empty list (`sk: []`) leaves its locale
without one. A load of a locale loads its own list with it, and no locale the
list does not name.

In a config without [`defaultLocale`](#defaultlocale), a request for a locale
nothing serves activates `fallbackLocale` instead (a map: the first locale it
lists under `'*'` that the config serves).

**📖 Full detail:**
[base — `fallbackLocale`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#fallbacklocale).

### `fallbackValue`

What `t`/`l` return for a key that resolves nowhere. Defaults to the key
itself, which makes missing translations visible in development; set `''` to
hide them in production.

### `preprocess`

How loaded data is shaped before it is stored. `'full'` (default) flattens
nested objects and arrays to dot notation, `'preserveArrays'` keeps arrays
intact, `'none'` stores the payload as it arrived, and a function replaces the
built-in flattening entirely — [`toDotNotation`](#utilities) is published so a
custom function can end up in dot notation anyway.

[`rawTranslations`](#translations--rawtranslations) holds what arrived;
[`translations`](#translations--rawtranslations) holds the result.

### `basePath`

The path the app is served under — SvelteKit's `paths.base`, spelled as it
appears in `url.pathname`. Every route handed to `setRoute()` and
`loadTranslations()` loses it on the way in, on a segment boundary, so loader
`routes` keep naming the app's own paths (`/about`, not `/repo/about`). The
`route` a loader receives and the snapshot's route never carry it.

```javascript
// src/lib/i18n.js
export const config = {
  basePath: import.meta.env.VITE_BASE_PATH,
  loaders: [/* ... */],
};
```

Set `paths.base` from the same variable — in the `sveltekit()` options in
`vite.config.js` on SvelteKit 3, as `kit.paths.base` in `svelte.config.js` on
SvelteKit 2:

```javascript
// vite.config.js (SvelteKit 3)
sveltekit({ paths: { base: process.env.VITE_BASE_PATH ?? '' } }),
```

Set the variable in the environment of the build (the shell or the CI job): a
config file reads `process.env`, which `.env` does not reach.
`import.meta.env.VITE_*` reads the same on both majors, while SvelteKit 3
exports from `$env/static/public` only what `src/env.ts` declares, and
deprecates it. The [`/kit`](#sveltekit) wiring warns once, on the server, when
a prefix it cannot account for stands in front of the route SvelteKit matched.

### `sanitizeLocales`

`true` (default) resolves locales through `Intl`, so `en-us`, `EN-US` and
`en-US` are one locale — `'en-US'` — wherever the value came from. `false`
keeps locales exactly as authored. A function normalizes them your way and
runs on lookups too, so keep it cheap and pure.

Whatever it is, it applies to every locale the instance handles: loader
locales, `defaultLocale`, `initLocale`, `fallbackLocale`, the keys of
`translations` and every locale passed to `l()`, `setLocale()`,
`loadTranslations()` or `invalidate()`.
[`sanitizeLocales()`](#utilities) is exported so application code can normalize
a value the same way before comparing it against `locale`.

### `cache`

How long a locale's translations stay fresh, in milliseconds. The default never
expires: each loader runs once per locale and route params, and translation
files ship with the application. A finite window suits a CMS or an API — once
elapsed, the **next** activating load trigger (`loadTranslations`,
`setLocale`, `setRoute`) or [`preload()`](#preloadlocale-route) refetches;
nothing refetches on its own in the background, and a call handed a preload's
token leaves the window to that preload. For event-driven refreshes keep the
default and call [`invalidate()`](#invalidatelocale-namespace). A loader with
`cache: false` starts no window and is not covered by one, and a loader that
states a number as its [`cache`](#loaders) keeps a window of its own in place
of this one.

`cache: false` leaves caching to the sources: every loader that states no
`cache` of its own runs as a `cache: false` loader does, and one that states a
number keeps its window. `cache: 0` is not `cache: false`: both fetch again on
every activating trigger, but `0` also fetches right after a
[`hydrate()`](#hydrateenvelope) and keeps data for route params nobody asked
for yet, while `false` leaves freshness to the source.

Expiry and invalidation drop bookkeeping, never displayed data by themselves:
what is shown stays until the refetch lands, and then each loader's fresh data
replaces what it delivered before, so a key its source dropped goes. Seeded
data, a plain `hydrate()`'s included, came from no loader and stays.

**📖 Full detail** (a window per loader, `cache: 0` beside `cache: false`):
[base — A window per loader](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#a-window-per-loader),
[base — No caching by the core](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#no-caching-by-the-core).

### `log`

```javascript
const config = {
  log: {
    level: 'warn',            // 'error' | 'warn' | 'debug'
    prefix: '[MyApp i18n]: ',
    logger: console,          // anything matching `Logger.T`
  },
};
```

Every level method takes the prefixed message; where a thrown value caused the
report, it follows as a second argument, raw. A custom logger may omit levels
it does not care about — a missing method is skipped, never called.

The core keeps one logger for all its instances, built from the last `log` one
of them was configured with. The parser's reports go, by default, to a logger
built from the instance's own `log`, at `warn` — see
[`parserOptions.onReport`](#parseroptionsonreport).

### `schema`

A type-only map of translation key to the payload that key's message expects.
Only its type is read, so the slot may hold an empty value. Without it, the
schema the app registers types the instance. See
[TypeScript](#typing-keys-and-payloads-with-schema).

### The `extensions` pipe

Adapter functions the constructed instance is piped through, left to right, so
`new I18n(config)` evaluates to the last one's output. See
[Extensions](#extensions).

**📖 Every slot in full:**
[base — Configuration](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#configuration).

## Parser options

`config.parserOptions` is handed to `parser-curly`, which resolves every message
through [`@curly-message/parser`](https://github.com/curly-message/parsers), the
[Curly Message Format](https://curlymessage.dev)'s reference
implementation.

```javascript
const config = {
  parserOptions: {
    modifierDefaults: { number: { maximumFractionDigits: 2 } },
    customModifiers: { upper: ({ value }) => value.toUpperCase() },
    recognizeWrappers: true,
    onSuspectValue: null,
  },
};
```

The options reach the parser through the constructor **and** through
[`loadConfig()`](#loadconfigconfig); a reconfiguration that names no
`parserOptions` still has a parser, built at its defaults. The parser reads
them once, when it is built: an entry changed in place afterwards changes
nothing, so new options go through `loadConfig()`.

### `parserOptions.modifierDefaults`

**Type:** `{ [modifierName]: object }`

The bottom formatting layer, keyed by modifier name. The props a call passes,
and a payload wrapper's own props, layer over it **property by property** — a
layer overrides only what it names:

```
modifierDefaults  { number: { maximumFractionDigits: 4, useGrouping: false } }
call props        { number: { useGrouping: true } }
wrapper props     { number: { maximumFractionDigits: 1 } }
effective         { maximumFractionDigits: 1, useGrouping: true }  →  "1,234.6"
```

The built-in modifiers and what they take:

| Modifier | Reads the value as | Options |
| --- | --- | --- |
| `number` | a number | `Intl.NumberFormat` options; at most two fraction digits unless a layer names `maximumFractionDigits`, or a `minimumFractionDigits` above two widens that default |
| `date` | milliseconds since the epoch, or text `Date` parses | `Intl.DateTimeFormat` options |
| `ago` | a signed millisecond delta from now, negative for the past | `Intl.RelativeTimeFormat` options, plus `format`: a unit from `second` to `year`, or `auto` |
| `currency` | a number, multiplied by `ratio` (default `1`) | `Intl.NumberFormat` options in the currency style; `currency` names the code |
| `plural` | a number | `Intl.PluralRules` options but `type`; it also reads the digit options of `number`, so it selects by the number as `number` shows it |
| `ordinal` | an integer | `Intl.PluralRules` options but `type` |

```javascript
const config = {
  parserOptions: {
    modifierDefaults: {
      number: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      date: { dateStyle: 'medium' },
      ago: { numeric: 'auto' },
      currency: { currency: 'USD' },
    },
  },
};
```

```json
{ "price": "Price: {{value:number;}}" }
```

```javascript
i18n.t('price', { value: 99 })
// → "Price: 99.00" (with the defaults above)

i18n.t('price', { value: 99.999 }, { number: { minimumFractionDigits: 3, maximumFractionDigits: 3 } })
// → "Price: 99.999"
```

Because the layers merge rather than replace, an override of one half of a
paired option has to name the other half too — against the
`maximumFractionDigits: 2` the defaults above pin, a call raising only
`minimumFractionDigits` leaves `Intl` an impossible range, and the placeholder
takes its fallback with a `failed-modifier` report. Where no layer names it,
the modifier's own two-digit default widens to fit instead, so the same call
against an unconfigured `number` renders all three digits and reports nothing.

The formatting modifiers keep the `Intl` object a request builds, and a later
request that spells the same locale and options the same way reuses it. A kept
object shows what the host showed when it was built: where no layer names a
`timeZone`, a host that changes its zone while running (`process.env.TZ` set at
runtime) goes on showing a kept request's dates in the old zone. Naming a
`timeZone` in any layer, `modifierDefaults` included, avoids that.

**⚠️ Per-call options are keyed by modifier name.** v2 took them flat
(`t('price', { value: 99 }, { minimumFractionDigits: 3 })`); v3 takes
`{ number: { … } }`, so one call can configure several modifiers at once.

### `parserOptions.customModifiers`

**Type:** `{ [name]: (props) => string | undefined }`

A modifier is a function of `{ value, options, defaultValue, props, locale }`:

- **`value`** — the placeholder's value, already text.
- **`options`** — the options the placeholder declares, as `[{ key, value }]`
  in source order.
- **`defaultValue`** — the fallback chain behind the placeholder, resolved when
  read.
- **`props`** — the composed formatting layers under this modifier's own name;
  an empty object where nothing is configured.
- **`locale`** — the locale the message is being rendered for.

What it returns becomes text. Returning nothing leaves the placeholder to its
fallback, and so does throwing, which is reported as `failed-modifier`. An
absent value takes the fallback before any modifier runs. A modifier registered
under a built-in name replaces it.

```javascript
const config = {
  parserOptions: {
    customModifiers: {
      upper: ({ value }) => value.toUpperCase(),

      // `props` is what the call passes under `truncate`
      truncate: ({ value, props }) => {
        const maxLength = props.maxLength ?? 50;

        return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
      },

      // Options are the placeholder's own; `defaultValue` is its fallback
      eqAbs: ({ value, options, defaultValue }) =>
        options.find(({ key }) => Math.abs(+key) === Math.abs(+value))?.value ?? defaultValue,
    },
  },
};
```

```json
{
  "title": "{{text:upper;}}",
  "description": "{{text:truncate;}}",
  "score": "{{value:eqAbs; 10:Perfect score!; default:Not quite.;}}"
}
```

```javascript
i18n.t('title', { text: 'hello world' })
// → "HELLO WORLD"

i18n.t('description', { text: 'This text is far too long to display' }, { truncate: { maxLength: 20 } })
// → "This text is far too..."

i18n.t('score', { value: -10 })
// → "Perfect score!"
```

### `parserOptions.onReport`

**Type:** `((report: Report) => void) | null | undefined`

**Default:** the logger [`log`](#log) configures, at `warn`; `undefined` keeps it

Where parser diagnostics go. The format prescribes no diagnostics channel and
neither does the parser package, which requires the key to be stated — `null`
included — so that silence is a decision rather than an omission. **This package
states it**, so `onReport` is optional here: each report goes, as one line, to
a logger [`loggerFactory()`](#loggerfactoryoptions) builds from the instance's
[`log`](#log), at `warn` —

```text
[i18n]: A placeholder named a modifier this parser does not know. (unknown-modifier in "home.title": {{name:upper;}})
```

— so a `level` of `'error'` drops them, and a `log` a
[`loadConfig()`](#loadconfigconfig) leaves out keeps the one before it. A call
reports each time it meets the problem, so a broken placeholder on a page logs
on every render of it. A
channel of your own routes them elsewhere, and `null` discards them:

```javascript
const config = {
  parserOptions: {
    onReport: ({ code, id, message }) =>
      tracker.warn(`${message} (${code}${id === undefined ? '' : ` in ${id}`})`),
  },
};
```

A report never raises: the placeholder takes its fallback (the empty string for
`missing-locale`) and the rest of the message resolves.

A `Report` carries:

| Field | Meaning |
| --- | --- |
| `code` | `unknown-modifier`, `failed-modifier`, `missing-options`, `unserializable-value`, `missing-locale`, `output-limit`, `read-limit` or `nesting-limit` |
| `origin` | who fixes it: `message` (the message as written), `payload` (what the call passed) or `limit` (a bound the parser set) |
| `message` | a self-contained English sentence carrying nothing from the payload |
| `id` | the message's id — the translation key the core passed |
| `limit` | the limit reached, for the three limit reports |
| `text` | the excerpt — the placeholder that named the trouble, or the message as it was passed — message text throughout and never a payload value, cut to 120 code units and escaped, so it can be written anywhere |

### `parserOptions.recognizeWrappers`

**Type:** `boolean`

**Default:** `true`

Whether a payload entry shaped like a wrapper — a plain object owning at least
one of `value`, `default` and `props` and nothing else — configures its value
rather than being the value. Set it to `false` where the payload carries data
the application did not write, so an object arriving from an API cannot be read
as configuration by accident.

### `parserOptions.onSuspectValue`

**Type:** `((suspect: Parser.Suspect) => void) | null | undefined`

**Default:** `null`

A migration aid. A payload value is data, so a value holding what version 1 of
the format read as syntax — a placeholder, an escape — now reaches the output as
it stands. This announces such a value, for a catalogue that composed messages
through its payload; nothing is looked for while it is unset, and it is not a
report: the placeholder resolved to exactly the text the payload holds.

**📖 Full parser reference:**
[parser-curly](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly#readme).

## The instance

Everything lives on **one reactive object**. There are no stores, no `.get()`
duals and no subscriptions: reads are plain property and method access, and they
are reactive wherever reads are tracked — a component template, `$derived`,
`$effect`.

```javascript
export const i18n = new I18n(config);
```

| Member | Kind |
| --- | --- |
| `locale`, `locales`, `loading`, `initialized`, `translations`, `rawTranslations` | reactive properties |
| `t`, `l`, `fallbackLocales` | reactive functions |
| `loadTranslations`, `preload`, `loadNamespace`, `loadConfig`, `setLocale`, `setRoute` | promise-returning |
| `addTranslations`, `invalidate`, `snapshot`, `hydrate`, `destroy` | synchronous |

**⚠️ Do not destructure the value properties.** A destructured value is a
one-time snapshot and never updates. `t` and `l` are functions and stay reactive
even when destructured, because their tracked reads happen at call time — their
identity is refreshed whenever the config, the translations or the locale
change, so passing `t` to a child component is tracked as well.

Inside a component, destructure through `$derived(i18n)` if you want short
names — each binding then stays in sync:

```svelte
<script>
  import { i18n } from '#lib/i18n.js';

  const { loading, locale } = $derived(i18n);
</script>

{#if loading}Loading…{:else}{locale}{/if}
```

### Reactive properties

#### `locale`

**Type:** `string | undefined` (reactive; assignable)

The **active** locale — the one whose translations are loaded. Assigning it is
a fire-and-forget [`setLocale()`](#setlocalelocale), so the value advances once
the new locale's translations resolved, not synchronously on assignment. The
last request wins: a superseded load never overwrites a newer one when they
resolve out of order.

```svelte
<p>Current language: {i18n.locale}</p>
<button onclick={() => { i18n.locale = 'cs'; }}>Čeština</button>
```

Await the change explicitly when you need to know it finished:
`await i18n.setLocale('cs')`.

#### `locales`

**Type:** `string[]` (reactive)

Every locale the instance knows — from loaders and from added translations.

```svelte
{#each i18n.locales as loc}
  <button onclick={() => i18n.setLocale(loc)}>{loc}</button>
{/each}
```

#### `loading`

**Type:** `boolean` (reactive)

`true` while **any** activating load is in flight, back to `false` once the
last one settles. A warm load — `loadTranslations(…, { activate: false })`,
`loadNamespace()` — does not count until an activating trigger joins it, and a
[`preload()`](#preloadlocale-route) does not count. To
wait for a specific load, await the promise the method that started it
returned — never poll this flag.

#### `initialized`

**Type:** `boolean` (reactive)

`true` once a locale and a route are set and translations are present. Useful
to gate the first render.

#### `translations` / `rawTranslations`

**Type:** `Record<string, Record<string, any>>` (reactive)

The locale-indexed tables — `rawTranslations` before preprocessing,
`translations` after. Both are indexed by the normalized locale, the same value
`locale` reports. Treat them as read-only and write through
[`addTranslations()`](#addtranslationstranslations).

### Reactive functions

#### `t(key, payload?, props?)`

**Type:** `(key: string, payload?: object, props?: object) => string`

Translates `key` for the active locale. `payload` carries the values the
message's placeholders name; `props` carries per-call formatting options, keyed
by modifier name.

```svelte
<script>
  import { i18n } from '#lib/i18n.js';
</script>

<h1>{i18n.t('home.title')}</h1>
<p>{i18n.t('common.greeting', { name: 'Alice' })}</p>
<p>{i18n.t('cart.total', { amount: 99.99 }, { currency: { currency: 'EUR' } })}</p>
```

The call reads the reactive translation table and locale, so the rendered text
updates when either changes. Outside a template it is an ordinary function call.

A missing key returns [`config.fallbackValue`](#fallbackvalue) — the key itself
by default. A [`schema`](#typing-keys-and-payloads-with-schema) narrows `key`
and `payload`.

#### `l(locale, key, payload?, props?)`

**Type:** `(locale: string, key: string, payload?: object, props?: object) => string`

Like `t`, for a locale the call names — useful for a language switcher
rendering each language in its own name. The locale is normalized before the
lookup, so by default `l('EN', …)` and `l('en', …)` read the same table.

```svelte
{#each i18n.locales as loc}
  <button onclick={() => i18n.setLocale(loc)}>{i18n.l(loc, 'languages.name')}</button>
{/each}
```

`l` reads what is loaded: for text that keeps its language whatever the page
shows, load that locale first with a warm load, as
[base — Translating in a fixed locale](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#translating-in-a-fixed-locale)
shows.

#### `fallbackLocales(locale?)`

**Returns:** `string[]` (reactive)

The locales a key missing from `locale` is read in, in order and without
`locale` itself. Without an argument, those of the active locale. The list
holds the config's [`fallbackLocale`](#fallbacklocale), or what its map lists
for `locale`, and is empty when the config states none, when it lists none for
`locale` or `locale` alone, and while no locale is active and none is given.
Code that reads the tables itself reads it to fall back as `t` and `l` do:

```ts
const read = (locale: string, namespace: string) => [locale, ...i18n.fallbackLocales(locale)]
  .map((each) => i18n.rawTranslations[each]?.[namespace])
  .find((value) => value !== undefined);
```

**📖** [base — `fallbackLocales(locale?)`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#fallbacklocaleslocale).

### Promise-returning methods

`loadTranslations`, `loadNamespace`, `setLocale` and `setRoute` each return the
promise of the **matching** load. Concurrent duplicate triggers that select the
same loaders for the same locale and route join the load already in flight and
receive its promise instead of fetching twice, so awaiting is all the
coordination an application needs. `loadConfig` is the exception: it returns
the promise of the config load, which starts a load only when the new config
names a locale to load for. [`preload`](#preloadlocale-route) resolves to a
token instead, which the call that commits the navigation takes.

A loader that throws is caught and logged individually; the load fails only
for SvelteKit's `redirect()` or an `error()` below 500, or for a loader that
states `required: true`, which rejects every call that shares it (see
[`loaders`](#loaders)).

#### `loadTranslations(locale, route?, options?)`

**Type:** `(locale: string, route?: string, options?: { activate?: boolean; preloaded?: Loader.Preloaded | undefined }) => Promise<void>`

Loads translations for a locale and route, and activates the locale once they
resolved. A locale nothing serves resolves without changing anything, the
route included.

```javascript
// src/routes/+layout.js — a client-only app
import { i18n } from '#lib/i18n.js';

export const ssr = false;

export const load = async ({ url }) => {
  await i18n.loadTranslations('en', url.pathname);
};
```

The instance above is a module-level singleton, which on the server is shared by
every request in the process, and this `load` activates it for a preload too —
a page a hovered link leads to. See [SvelteKit](#sveltekit) for the wiring that
does neither, or [Server-Side Rendering](#server-side-rendering) to wire it by
hand.

**`{ activate: false }`** only fills the tables: the locale, the route and
`loading` stay as they were, so nothing on screen changes. Data a loader
delivers for other route params than the current route asks for is kept aside,
and the activating trigger that asks for those params applies it instead of
fetching it again. It judges no [`cache`](#cache) window, and the call that
commits runs a `cache: false` loader again; for the request of a navigation,
use [`preload()`](#preloadlocale-route), which does both:

```javascript
// Fetch what a link needs without switching to it.
await i18n.loadTranslations('de', '/about', { activate: false });
```

**`{ preloaded }`** hands an activating call the token of a
[`preload()`](#preloadlocale-route) of the same locale and route. The call
shows what that preload fetched instead of fetching it again — a `cache: false`
loader included — at once when nothing else is left to fetch, otherwise
together with the rest, and evaluates no `cache` window, since the preload did;
it still fetches what the preload did not deliver. What the preload shared from
a `cache: false` fetch already in flight is shown, then fetched again behind
it, which the call does not wait for. A token serves one call:
the first activating call that reads it spends it. It is ignored — the call
loads as it would without one — when it comes from another instance, names
another locale or route, was spent already, predates a
[`loadConfig()`](#loadconfigconfig) or an
[`invalidate()`](#invalidatelocale-namespace), or is passed with
`{ activate: false }`.

**Errors:** anything that throws after the loaders — a custom `preprocess`, a
malformed payload — rejects the returned promise, even when the call had nothing
to fetch, and keeps none of what the load delivered, so the next trigger fetches
it again — a load that fetched part of itself again after an
[invalidation](#invalidatelocale-namespace) keeps the part that landed first.
`await` surfaces it (in SvelteKit, to the error page). The call is undone as a
loader's control flow undoes it, except that its route stands; when a loader's
control flow rejects the load too, that failure is only logged and the promise
rejects with the control flow, whose undo takes the route back too. A result you
discard is safe: the failure is reported through the logger and never becomes an
unhandled rejection, but it is then only visible in the log.

#### `preload(locale, route?)`

**Type:** `(locale: string, route?: string) => Promise<Loader.Preloaded | undefined>`

The request of a navigation that may never commit — what a router's `load`
runs ahead of it, a hover's included. `route` (without [`basePath`](#basepath))
defaults to the current route.

Like an activating call, it is a request: it evaluates the [`cache`](#cache)
window, ends the pass a [`hydrate()`](#hydrateenvelope) hand-off serves, and
runs a `cache: false` loader — unless a fetch of it for the same params and
route is already in flight, which it shares. Like `{ activate: false }`, it
shows nothing: it writes neither the requested locale nor the route, does not
count towards [`loading`](#loading), and replaces nothing that is shown: what
it fetched of a loader that delivered nothing yet fills its namespace, unless
anything shown names it, and the rest is kept aside for the call its token is
handed to.

It resolves to a token for the next activating call of that locale and route,
which takes it as `{ preloaded }` — on
[`loadTranslations()`](#loadtranslationslocale-route-options) or
[`setRoute()`](#setrouteroute-options) — and shows what the preload fetched
instead of fetching it again. What it shared from a `cache: false` fetch already
in flight predates the request, so that call shows it, then fetches the loader
again behind it while it still shows and the route still wants it, which the
call does not wait for. It resolves to `undefined` when the instance was
destroyed or nothing serves the locale. A loader's `redirect()` or `error()`
below 500, or the failure of a [`required`](#loaders) loader, rejects it, as it
would the navigation — unless it shares its load with an activating call, whose
outcome it then gets; a result nobody awaits never becomes an unhandled
rejection.

```javascript
// As the navigation is requested — a hover, say:
const preloaded = await i18n.preload('de', '/about');

// As it commits:
await i18n.loadTranslations('de', '/about', { preloaded });
```

[`sveltekit-i18n/kit`](#sveltekit) does this for every navigation after the
first.

#### `loadNamespace(namespace, locale?)`

**Type:** `(namespace: string, locale?: string) => Promise<void>`

Loads one namespace on demand — for what an interaction needs rather than a
route: a modal, a rarely opened panel, an editor. `locale` defaults to the
active locale.

```javascript
async function openEditor() {
  await i18n.loadNamespace('editor');

  editorOpen = true;
}
```

- It selects the loaders of that namespace **whatever their `routes` say**, for
  the locale and its [`fallbackLocale`](#fallbacklocale).
- It honours the load records: calling it on every interaction fetches once.
- What it loads stays loaded across routes, and reaches `snapshot()`.
- It is warm: the locale does not change and `loading` stays `false`, so track
  the returned promise for a spinner of the component's own.
- It tracks none of the state it reads, so an `$effect` that should load the
  namespace again after a locale switch passes the locale itself:
  `$effect(() => { i18n.loadNamespace('panel', i18n.locale); })`.

#### `setLocale(locale?)`

**Type:** `(locale?: string) => Promise<void>`

Requests a locale. If a route is already set the load starts immediately;
otherwise it fires when the route arrives. A locale nothing serves — no loader,
no `translations` entry, no [`defaultLocale`](#defaultlocale) match, or without
one no `fallbackLocale` match — resolves without changing anything. A loader's
`redirect()` or `error()` below 500, or the failure of a
[`required`](#loaders) loader, rejects the call and undoes it: the requested
locale and the route go back to what it replaced, unless a later call that has
not failed came in the meantime.

#### `setRoute(route, options?)`

**Type:** `(route: string, options?: { preloaded?: Loader.Preloaded | undefined }) => Promise<void>`

Updates the current route, without [`basePath`](#basepath), and loads
route-scoped translations for the requested locale, if one is known. Control
flow a loader throws and the failure of a `required` loader reject and undo it
as they do `setLocale()`.
`{ preloaded }` takes the token of a [`preload()`](#preloadlocale-route) of the
requested locale and this route, as
[`loadTranslations()`](#loadtranslationslocale-route-options) does.

#### `loadConfig(config)`

**Type:** `(config: Config) => Promise<void>`

(Re)configures the instance — the same config the constructor takes, parser
slot still absent and `parserOptions` still honored. The config **replaces**
the old one rather than merging into it, `parserOptions` included: a call that
names none rebuilds the parser at its defaults, so the instance silently loses
the `customModifiers`, `modifierDefaults` and `onReport` the constructor was
given. Restate them, or keep the whole config in one place and spread it. Safe
to call fire-and-forget: a failure is reported through the logger and the returned
promise marked handled, while an awaiting caller still receives the rejection.

`config.extensions` is a construction-time directive and is ignored here — a
reconfiguration cannot re-pipe an already-constructed surface. Neither can it
retype one: [`schema`](#typing-keys-and-payloads-with-schema) is read off the
config the **constructor** received.

### Synchronous methods

#### `addTranslations(translations?)`

**Type:** `(translations?: Record<string, any>) => void`

Seeds translations immediately, like [`config.translations`](#translations).
The payload is preprocessed per [`config.preprocess`](#preprocess) and merged
branch by branch, so a namespace that already holds data is added to rather
than replaced; a leaf declared twice takes the incoming value. It records
nothing: every loader of a namespace it names still runs and merges into it.
Locale keys are normalized before they are merged.

```javascript
i18n.addTranslations({
  en: { 'languages.en': 'English', 'languages.cs': 'Czech' },
  cs: { 'languages.en': 'Angličtina', 'languages.cs': 'Čeština' },
});
```

To hand a server's state over, use [`hydrate()`](#hydrateenvelope).

#### `invalidate(locale?, namespace?)`

**Type:** `(locale?: string, namespace?: string) => void`

Marks loaded translations stale — for one locale or all of them, and for one
namespace or all of them. The call starts **no** load and the displayed
translations stay in place; loaders run again on the next load trigger.

```javascript
// A CMS webhook told us the English content changed:
i18n.invalidate('en');

// Only the editor catalogue changed, in every language:
i18n.invalidate(undefined, 'editor');

// Nothing happens until the next load trigger:
await i18n.loadTranslations('en', location.pathname);
```

A loader already in flight for what was invalidated is severed: what it returns
or throws is discarded — it predates the invalidation — while the rest of its
load lands. An activating trigger still in flight fetches the severed part
again before it activates, so awaiting it still means its locale is loaded.
A `cache: false` loader is covered too, the window of a loader that states a
number as its `cache` ends, and a [`preload()`](#preloadlocale-route) token
issued before the call no longer serves.

#### `snapshot(options?)`

**Type:** `(options?: { records?: boolean }) => Record<string, any> | Snapshot.Envelope`

Serializes what the instance holds for the **active locale** and the
**[`fallbackLocale`](#fallbacklocale)** — the server half of the
[SSR hand-off](#server-side-rendering). Two forms:

- **`snapshot({ records: true })`** returns an envelope for
  [`hydrate()`](#hydrateenvelope): the data, the loaders that delivered it, the
  active locale and the route. This is the form to hand to a client.
- **`snapshot()`** returns the data alone, shaped like
  [`translations`](#translations--rawtranslations). Plain data cannot say which
  loader delivered what, so it leaves out every namespace fed by several
  loaders, every namespace of a loader whose `routes` capture params, and every
  namespace none of whose loaders delivered on this instance. Passed to
  `hydrate({ translations })` it keeps the loaders without route params of each
  namespace it names from running; passed to `addTranslations()` it only seeds.

Both leave out every other locale. The envelope is plain data, so SvelteKit
serializes it like any other load data. The data is **pre-preprocess**, so the
receiving instance applies its own `config.preprocess`, and freshness is not
transferred: a hydrated locale's [`cache`](#cache) window, and that of a
loader with a window of its own, starts when the client receives the data.

#### `hydrate(envelope?)`

**Type:** `(envelope?: Snapshot.Envelope) => void`

Restores what `snapshot({ records: true })` captured on another instance — the
client half of the hand-off:

- the **data** is displayed at once;
- a loader the **records** name does not run again for the same route params,
  while its siblings on other routes still run when their route matches;
- data no record names is displayed, but keeps no loader from running;
- the **active locale** and the **route** are restored, so `t()` renders the
  server's locale before any load has run.

It is applied on top of the config, so the config's own `translations` stay.
`hydrate(undefined)` does nothing. Call it before any load starts — with
`initLocale` set, the constructor starts one first, and `hydrate()` warns.
[`sveltekit-i18n/kit`](#sveltekit) calls both halves for you.

#### `destroy()`

**Type:** `() => void`

Detaches the instance from its loading lifecycle. Loads still in flight settle
with their data discarded, `loading` drops to `false`, and every further load or
mutation call is ignored with a warning. Reads keep working — `t`, `l`,
`locale`, `translations` and `snapshot()` still return the last state — so a
component that is tearing down renders instead of breaking.

Call it when a per-request or per-component instance goes out of scope:

```svelte
<script>
  import { I18n } from 'sveltekit-i18n';
  import { config } from '#lib/i18n.js';

  const i18n = new I18n(config);

  $effect(() => () => i18n.destroy());
</script>
```

A module-level singleton lives as long as the application and needs no call.
The method is idempotent.

**📖 Full instance reference:**
[base — Instance Properties and Methods](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#instance-properties-and-methods).

## Message format

Messages are written in the [Curly Message Format](https://curlymessage.dev).
A placeholder names a payload key and may carry a modifier, options and a
default: `{{key:modifier; optionKey:value; default:fallback;}}`.

```json
{
  "greeting": "Hello, {{name}}!",
  "welcome": "Welcome, {{name; default:Guest;}}!",
  "price": "Total: {{amount:number;}}",
  "updated": "Updated {{time:ago;}}",
  "items": "You have {{count}} {{count:plural; one:item; other:items;}}.",
  "stock": "{{count:gt; 0:In stock ({{count}}); default:Out of stock;}}"
}
```

```javascript
i18n.t('greeting', { name: 'Alice' })        // → "Hello, Alice!"
i18n.t('welcome', {})                        // → "Welcome, Guest!"
i18n.t('price', { amount: 1234.56 })         // → "Total: 1,234.56"
i18n.t('updated', { time: -3600000 })        // → "Updated 1 hour ago"
i18n.t('items', { count: 1 })                // → "You have 1 item."
i18n.t('stock', { count: 0 })                // → "Out of stock"
```

- **Comparisons.** `eq`, `ne`, `lt`, `lte`, `gt` and `gte` select among the
  options; the first option whose key satisfies the comparison wins, and none
  selected takes the fallback. A placeholder with options and no modifier
  compares with `eq`.
- **Plural selection.** `plural` and `ordinal` select the option named by the
  category the locale's plural rules put the number in (`zero`, `one`, `two`,
  `few`, `many`, `other`; each locale uses its own subset). A numeric key
  matches the value exactly and wins over a category. No option catches the
  categories a placeholder does not write, as ICU's `other` does: those take
  the fallback, so a message writes every category its locale uses. The full
  rules are in the
  [parser's README](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly#plural-selection).
- **Nesting.** An option's value may hold placeholders of its own, and only the
  selected option's are resolved — the branch the comparison passes over reads
  no payload entry.
- **Escaping.** A backslash cancels the structural meaning of `:`, `;`, `{`,
  `}`, whitespace and the backslash itself; before any other character it is
  plain text, so `\d+` and `C:\\temp` survive as typed.
- **A payload value is data.** It is never read back as syntax: its backslashes
  and its braces reach the output as they stand, and no placeholder is found in
  it.
- **Every value reaches the output as text.** A plain object or an array becomes
  JSON; anything else becomes what `String()` makes of it.

**📖 Complete syntax guide, payload wrappers and resolution limits:**
[parser-curly](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly#readme)
and the [format specification](https://curlymessage.dev).

## Exported types

```typescript
import type { Config, Cst, FormatParser, I18n, Modifier, Parser, Report } from 'sveltekit-i18n';
import type { BaseConfig, BaseI18n, BaseParser, Extension, Loader, Logger, Matcher, Schema, Snapshot, Translations } from 'sveltekit-i18n';
import type { Kit } from 'sveltekit-i18n/kit';
import type { DotNotation } from 'sveltekit-i18n/utils';
```

| Export | Origin | What it holds |
| --- | --- | --- |
| `I18n<Payload, Props, TranslationSchema, LocaleUnion>` | this package | the instance type, as `new I18n(config)` builds it before the config's extensions: `BaseI18n` with `loadConfig` taking this package's `Config`; bare, it reads no registered schema, as the core's bare type does, and holds an instance of the default payload only, where the core's bare type holds any; with TypeScript 5.4 or newer, a declaration emitted for an instance or the `/kit` wiring names it through this package, whichever entry the program imports, which an app depending on it alone (pnpm) can reach, also for an instance whose extensions type a member by its payload ahead of another extension, such as `[markdown({ onReport: null }), stores]` (extension-html 3.0.3 fails that shape on its `Layer` type, which 3.1.0 exports, [#413](https://github.com/sveltekit-i18n/lib/issues/413)) |
| `Config<Payload, Props>` | this package | the config above — the core's, minus `parser`, plus `parserOptions` |
| `Parser` | parser-curly | `Parser.Options`, `Parser.OnReport`, `Parser.OnSuspectValue`, `Parser.Suspect`, `Parser.Params`, `Parser.Payload` |
| `Modifier` | parser-curly | `Modifier.T`, `Modifier.Props`, `Modifier.Wrapper` |
| `Report` | parser-curly | what [`onReport`](#parseroptionsonreport) receives |
| `Cst` | parser-curly | the node types [`cst`](#cst) returns: `Cst.Message`, `Cst.Placeholder`, `Cst.Node`, … |
| `FormatParser` | parser-curly | the Curly Message Format's own `Parser` namespace, which the payload types above are spelled through; a declaration TypeScript emits for an instance names it through this package |
| `BaseConfig` | core, renamed | the core's `Config` namespace: `Config.T`, `Config.LocaleInput`, `Config.LocalesFromConfig`, … |
| `BaseI18n<ParserParams, ParserOutput, TranslationSchema, LocaleUnion>` | core, renamed | the core's instance type, whose `loadConfig` takes the core's config |
| `BaseParser` | core, renamed | the core's `Parser` namespace — the parser **contract**: `Parser.T`, `Parser.Parse`, `Parser.ExtractParams`, `Parser.ParamSpec`, `Parser.ExtractSelectors`, `Parser.Selector`, … |
| `Extension` | core | `Extension.T`, `Extension.Operator`, `Extension.Generic`, `Extension.Piped`, and `Extension.Documents`, `Extension.DocumentsFactory`, `Extension.DocumentsContext`: the [detector](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#document-detection) a rich-text extension ships for a schema generator |
| `Loader` | core | `Loader.LoaderModule`, `Loader.Route`, `Loader.Props`, `Loader.Params`, `Loader.Resolved`, `Loader.Match` (what [`matchLoaders()`](#matchloadersconfig-locale-route) returns), `Loader.Preloaded` (what [`preload()`](#preloadlocale-route) resolves to), `Loader.RequiredError` (what a [`required`](#loaders) loader's failure rejects with), … |
| `Matcher` | core | a value that decides by a string, a `RegExp` or a predicate: `Matcher<[route: string]>` is a loader route |
| `Logger` | core | `Logger.T`, `Logger.Level`, `Logger.FactoryProps` (what [`loggerFactory()`](#loggerfactoryoptions) takes), … |
| `Schema` | core | `Schema.Registered`, `Schema.FromConfig`, `Schema.FromInstance`, `Schema.Key`, `Schema.Params`, `Schema.Payload` |
| `Snapshot` | core | `Snapshot.Envelope` (what `snapshot({ records: true })` returns and `hydrate()` takes), `Snapshot.LoadRecord` |
| `Translations` | core | `Translations.T`, `Translations.SerializedTranslations`, … |
| `Kit` | core, from `sveltekit-i18n/kit` | `Kit.Options` (what `defineI18n` takes), `Kit.T` (what it returns), `Kit.Payload`, `Kit.Event`, `Kit.ParamValue` (a route param as SvelteKit 3 types it), `Kit.Pathnames` and `Kit.Domains` (what `translatePathnames()` and `localeDomains()` return), `Kit.LocaleOf` (the locale an instance takes), … |
| `DotNotation` | core, from `sveltekit-i18n/utils` | the types [`toDotNotation`](#todotnotationinput-preservearrays) is described with |

**Why `BaseConfig`, `BaseParser` and `BaseI18n`.** This package publishes a
`Config` of its own (the parser-less one), re-exports parser-curly's `Parser`
and types its own instance as `I18n`, so the core's types of those three names
cannot keep them. Everything else the core
exports keeps its name. The renames are the only difference between the core's
entry and this one — a consumer never needs to install the core to reach a type.

The parser factory is **not** re-exported: it is wired internally and there is
nothing to construct. The three parser values below are — none runs while a
message renders.

### `extractParamsFactory`

**Type:** `(options?: Parser.ExtractOptions) => BaseParser.ExtractParams`

The build-time half of the parser contract: it builds a function reporting what
a message expects of its payload, so a catalogue can be read for the
[`schema`](#typing-keys-and-payloads-with-schema) it implies rather than the
schema being written by hand.

```javascript
import { extractParamsFactory } from 'sveltekit-i18n';

const extractParams = extractParamsFactory();

extractParams('Hi {{name}}, you owe {{amount:number;}}.');
// → [{ name: 'name', kind: 'unknown', optional: false },
//    { name: 'amount', kind: 'number', optional: false }]
```

Pass it the same `parserOptions` the application passes the instance: a custom
modifier registered under a name the format defines changes what a message
naming it says about its value, so an extractor built without them reads the
catalogue differently from the parser that renders it. `onReport`,
`modifierDefaults`, `recognizeWrappers` and `onSuspectValue` reach nothing here
— extraction formats nothing, reports nothing and reads no payload.

It is a separate export rather than a member of the parser object on purpose: a
message scanner is of no use while rendering, and a bundle that never reaches it
drops it.

### `extractSelectorsFactory`

**Type:** `(options?: Parser.ExtractOptions) => BaseParser.ExtractSelectors`

The parser's half of a catalogue check: it builds a function reporting the
selectors a message states and the branches of each, so a checker can compare
them with the plural categories a locale has.

```javascript
import { extractSelectorsFactory } from 'sveltekit-i18n';

const extractSelectors = extractSelectorsFactory();

extractSelectors.kinds; // ['plural', 'ordinal', 'select']

extractSelectors('{{count:plural; one:message; other:messages; default:messages;}}');
// → [{ param: 'count', kind: 'plural', branches: ['one', 'other'] }]
```

A Czech message with these branches renders a `few` count through its
`default`, which is what a checker reports. `default` is not listed: it names
no category and also answers an absent value. Like `extractParamsFactory`, it
takes the instance's `parserOptions`, since a custom modifier replaces the
selection of its name, and is a separate export a bundle that never reaches it
drops. What each field says:
[base — Message selector extraction](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#message-selector-extraction).

### `cst`

**Type:** `(message: string) => Cst.Message`

The format's own describer: it reports a message as the parts it is written
from, so an editor, a linter or a syntax highlighter reads a message the way the
parser beside it does.

```javascript
import { cst } from 'sveltekit-i18n';

cst('Hello, {{name; default:Guest;}}!');
// → { type: 'message', start: 0, end: 32, nodes: [
//     { type: 'text', start: 0, end: 7 },
//     { type: 'placeholder', start: 7, end: 31, nodes: [/* ... */] },
//     { type: 'text', start: 31, end: 32 },
//   ] }
```

The tree is concrete: every node carries its `[start, end)` span in UTF-16 code
units, the leaves come in the order the message writes them, and concatenating
them spells the message back. It reads no options — a name is a name whether or
not a modifier answers to it — so nothing [`parserOptions`](#parser-options)
registers changes what it reports. The node types are the `Cst` namespace.

Like the extractor, it is a separate export because resolution never calls it.

## Utilities

Seven helpers are published on a subpath: three the instance uses internally,
for the cases where application code has to match the library's own behavior,
one that names what a load runs through the selection the instance itself
uses, two it never calls, for deciding which locale to ask it for and which direction
that locale is written in, and the factory of the logger it writes through:

```javascript
import { loggerFactory, matchLoaders, matchLocale, resolveLoaders, sanitizeLocales, textDirection, toDotNotation } from 'sveltekit-i18n/utils';
```

The subpath exports these seven plus the `DotNotation` type; the rest of the
internals stays private.

### `toDotNotation(input, preserveArrays?)`

**Type:** `<I>(input: I, preserveArrays?: boolean) => DotNotation.Output<I>`

The flattening behind [`preprocess`](#preprocess). A custom `preprocess`
function *replaces* the built-in flattening, so call this when you want to
transform the input and still end up with dot notation:

```javascript
import { toDotNotation } from 'sveltekit-i18n/utils';

const defaults = { common: { error: 'An error occurred' } };

const config = {
  preprocess: (input) => toDotNotation({ ...defaults, ...input }),
};

// i18n.t('common.error')
```

Pass `true` as the second argument to keep arrays intact — the
`'preserveArrays'` behavior.

### `sanitizeLocales(...locales)`

**Type:** `(...locales: any[]) => string[]`

Normalizes locales the way the instance does, so a value coming from a URL, a
cookie or an `Accept-Language` header can be compared against
[`locale`](#locale) and [`locales`](#locales):

```javascript
import { sanitizeLocales } from 'sveltekit-i18n/utils';

const [locale] = sanitizeLocales(page.params.lang); // 'en-us' -> 'en-US'

if (locale && locale !== i18n.locale) await i18n.setLocale(locale);
```

Falsy inputs are dropped, so the result can be shorter than the argument list. A
locale `Intl` does not recognize is lowercased and reported through the logger
instead of throwing.

This is the **default** normalization only. An instance configured with
[`config.sanitizeLocales`](#sanitizelocales) keys its locales its own way, so a
value compared against `locale` has to go through that same transform.

### `resolveLoaders(loaders, sanitizeLocales?)`

**Type:** `(loaders?: readonly Loader.LoaderModule[], sanitizeLocales?: BaseConfig.SanitizeLocales) => Loader.Resolved[]`

Normalizes `config.loaders` the way the instance does, for code that reads a
config from outside it — a build step, a test. Every result has a single
`locale` and a single `namespace`: a descriptor listing several expands into
one loader per pair, the deprecated `key` is read as the namespace, and each
locale is sanitized (the second argument takes the config option's value).

```javascript
import { resolveLoaders } from 'sveltekit-i18n/utils';

resolveLoaders(config.loaders, config.sanitizeLocales);
// [{ locale: 'en', namespace: 'common', loader, routes, id: '["en","common"]' }, ...]
```

### `matchLoaders(config, locale, route)`

**Type:** `(config: Pick<BaseConfig.T, 'loaders' | 'sanitizeLocales' | 'defaultLocale' | 'fallbackLocale' | 'translations'>, locale: string, route: string) => Loader.Match[]`

Names the loaders a load of `locale` on `route` runs, each with the params its
[`routes`](#loaders) yield there, for code that has to know before any
instance loads — a prefetch of the catalogues a URL needs, a build step that
lists what each page loads, a debug view:

```javascript
import { matchLoaders } from 'sveltekit-i18n/utils';

matchLoaders(config, 'cs', '/articles/first');
// [{ loader: { locale: 'cs', namespace: 'article', id, ... }, params: { slug: 'first' } }, ...]
```

It reads the config as an instance built from it does on its first load:
`locale` is sanitized, and one the config does not serve selects what
`defaultLocale` or, without it, `fallbackLocale` gives it; the loaders are those of the
selected locale and of its fallbacks, in `loaders` order, as
[`resolveLoaders()`](#resolveloadersloaders-sanitizelocales) returns them,
each with the params of its first matching route. `route` is the path without
[`basePath`](#basepath), as a loader receives it. It calls no loader and knows
nothing of what an instance has loaded already. The full rules are in
[base's reference](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#matchloadersconfig-locale-route).

### `matchLocale(requested, available)`

**Type:** `<const L extends string>(requested: string | readonly string[] | null | undefined, available: readonly L[]) => L | undefined`

Matches what a visitor asks for — an `Accept-Language` value, a single locale
or a list such as `navigator.languages` — against the configured set, and
returns the winner **as `available` spells it**, or `undefined`:

```javascript
import { matchLocale } from 'sveltekit-i18n/utils';

matchLocale('en-GB,en;q=0.9,cs;q=0.8', ['en', 'cs']); // 'en'
matchLocale('cs-CZ', ['en', 'cs']);                   // 'cs'
matchLocale('de-AT', ['en', 'cs']);                   // undefined
```

It is RFC 4647 *Lookup*: the requested range, then its shorter prefixes, with
`q` weights ordering the ranges. Only the requested locale is ever truncated —
`matchLocale('en-AU', ['en-US'])` is `undefined`. [`/kit`](#sveltekit)
negotiates through it.

### `textDirection(locale)`

**Type:** `(locale: string | undefined) => 'ltr' | 'rtl'`

The direction a locale is written in, ready for a `dir` attribute:

```svelte
<script>
  import { textDirection } from 'sveltekit-i18n/utils';
</script>

<div dir={textDirection(i18n.locale)}>
  <p>{i18n.t('content')}</p>
</div>
```

The script decides — the one the tag spells, or the likely one
`Intl.Locale#maximize()` adds — so `ar`, `he`, `fa` and `ckb` are `'rtl'`
without a list of languages. A locale whose direction matters spells its
script (`ku-Arab`), since engines ship different likely-script data. An
invalid tag, and `undefined`, are `'ltr'`. With [`/kit`](#sveltekit),
`<html dir>` needs none of this: `handle` fills `%dir%` and `use()` keeps the
attribute in sync.

### `loggerFactory(options?)`

**Type:** `(options?: Logger.FactoryProps) => Logger.T`

A logger built from [`log`](#log)'s options as the core builds its own: each
level prefixes its message, a level below `level` is skipped, and so is a
method the `logger` lacks or one that throws. The logger stands alone —
building one installs nothing, and the core keeps logging through what `log`
configured. The default
[report channel](#parseroptionsonreport) writes through one at `warn`; a
channel of your own builds one to write reports at another level:

```javascript
import { loggerFactory } from 'sveltekit-i18n/utils';

const log = { level: 'error' };
const logger = loggerFactory(log);

const config = {
  log,
  // A report is a defect of the catalogue here: keep it at `error`.
  parserOptions: {
    onReport: ({ code, id, message }) =>
      logger.error(`${message} (${code}${id === undefined ? '' : ` in ${id}`})`),
  },
};
```

The second argument of each level is reserved for a thrown value, so a report
goes into the message.

**📖 Full detail:**
[base — Utilities](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#utilities).

## TypeScript

The package is written in TypeScript and ships its declarations. What you get:

- ✅ Type definitions for every configuration slot
- ✅ Typed properties and methods, with `t`/`l` returning `string`
- ✅ Typed keys and payloads, from a [`schema`](#typing-keys-and-payloads-with-schema) registered once for the app, or stated per instance
- ✅ Locale completion, from the locales the config spells
- ✅ [`extractParamsFactory`](#extractparamsfactory), which reports what a message expects of its payload
- ✅ [`extractSelectorsFactory`](#extractselectorsfactory), which reports the branches a message's selectors state

This package ships the slot and the registry, not the generator. The schema is
hand-written for a small project, or generated from your translations by
[`@sveltekit-i18n/typegen`](#generating-the-schema-with-typegen).

### Typing keys and payloads with `schema`

A schema maps each translation key to the payload its message expects. It
types `t()` and `l()`: keys autocomplete, an unknown key is a type error, and
the payload argument is checked against the key's entry.

**Register it once for the app.** A global script registers the app's schema in
the global `SvelteKitI18n.Register` interface, and every instance whose config
states no `schema` is typed by it — `new I18n(config)` and
[`defineI18n(config)`](#sveltekit) alike, with nothing to wire. typegen
[writes this file](#generating-the-schema-with-typegen); by hand, it is:

```typescript
// src/i18n-schema.d.ts — a global script: no top-level import or export
interface TranslationSchema {
  'common.greeting': { name: string };  // payload required
  'common.about': never;                // message takes no parameters
  'home.title': { title?: string };     // nothing required — payload optional
}

declare namespace SvelteKitI18n {
  interface Register {
    schema: TranslationSchema;
  }
}
```

```typescript
import { I18n } from 'sveltekit-i18n';

export const i18n = new I18n(config); // typed by TranslationSchema

i18n.t('common.greeting', { name: 'Alice' }); // ok
i18n.t('common.about');                       // ok

i18n.t('common.headline');                    // Error: unknown key
i18n.t('common.greeting');                    // Error: missing payload
i18n.t('common.greeting', { name: 42 });      // Error: wrong payload shape
i18n.t('common.about', { title: 'About' });   // Error: takes no payload
```

**Or state it per instance.** `config.schema` types that instance, and it wins
over the registry. **Only the type is read** — nothing reads this value at
runtime, so the slot may hold an empty value:

```typescript
export const i18n = new I18n({
  ...config,
  schema: {} as TranslationSchema,
});
```

Payload rules:

- `never`, `undefined`, `void` or `null` — the message takes no parameters, so
  passing one is an error.
- A payload with no **required** property — the argument may be omitted.
- `any` — the slot stays unchecked: anything passes, nothing is demanded.
- A union of keys (`t(condition ? 'a' : 'b', …)`) takes the **intersection** of
  their payloads.

The payload occupies the first parser slot only, so the trailing `props`
argument survives unchanged — a schema narrows what a key expects, never what
formatting options a call may pass.

**Precedence.** The `schema` the config states decides; only an absent one
reads the registry:

| The config's `schema` | Keys and payloads are typed by |
|---|---|
| absent, or typed `any` (a plain `Config` annotation) | the registry — plain strings when nothing is registered |
| a closed schema (`{} as X`) | `X`: a stated schema always wins |
| a schema whose keys are not a closed set (`{}`, `Record<string, …>`) | nothing — keys are plain strings |

**`schema: {}` opts out.** An open index signature, or a schema with no keys at
all, would reject every key or demand a payload for keys it knows nothing
about — so it types nothing: keys stay plain strings, and since the slot is
stated, the registry stays out too. An instance with a catalogue of its own — a
second instance in the app, a test, a Storybook story — states its closed
schema, or `schema: {}`. A registration with no keys, what typegen writes
before its first run, types nothing either. It is the config's **type** that is
read: `schema: {}` opts out where the constructor infers that type from the
value, while a config type passed as the first type argument decides on its own
— see [One payload type for every message](#one-payload-type-for-every-message).

**⚠️ The registry covers the whole program, so a library never registers.**
Only the app's schema file fills `SvelteKitI18n.Register`. A library's own
instances state their schema, or `schema: {}`, which also keeps an app's
registry away from a workspace library compiled inside the app's program. Two
registrations whose `schema` differs are a type error (TS2717) with
`skipLibCheck: false`, and silent with SvelteKit's default
`skipLibCheck: true`, where the first one wins.

**⚠️ The registry needs `sveltekit-i18n` 3.1** or newer. An older core ignores
the registration without a diagnostic; there, state the schema per instance.

**⚠️ Construction time only.** The type is read off the config the constructor
receives, and the registry with it: a later
[`loadConfig()`](#loadconfigconfig) cannot retype an existing instance, and an
[extension](#extensions) typed by a fixed return type erases the instance's
type parameters altogether. With [`/kit`](#sveltekit), the config handed to
`defineI18n()` — or the registry, when it states no schema — types `get()`,
`use()` and `data.i18n`.

### Generating the schema with typegen

[`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen) is a
Vite plugin, installed on its own. It evaluates the config module as your
app's server would, runs the loaders, and writes the schema — keys from the
reference locale's catalogue, payloads from the parser's extractor — on
`vite build` and while `vite dev` runs:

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

`config` names the module that exports the config (as `config`, unless
`configExport` says otherwise); `extractParams: { from: 'sveltekit-i18n' }`
reads this package's re-exported
[`extractParamsFactory`](#extractparamsfactory). Its `options` reach the
extractor as JSON, so only data arrives: a custom modifier is a function and
never does, and what it changes about a message's payload — a built-in modifier
you override, say — goes unreported. See
[`extractParams`](https://github.com/sveltekit-i18n/typegen#extractparams) in
typegen's README.

The output, `src/i18n-schema.d.ts`, is a global script: it declares a global
`TranslationSchema` and imports nothing. It also
[registers](#typing-keys-and-payloads-with-schema) that schema in
`SvelteKitI18n.Register`, so every instance whose config states no `schema` is
typed by it, with nothing to wire. The cast is then an explicit per-instance
choice, and still what a 3.0 core needs:

```typescript
const i18n = new I18n({ ...config, schema: {} as TranslationSchema });
```

It is reproducible from your translations, so leave it out of Git. The
plugin's options, diagnostics and limits are in
[its README](https://github.com/sveltekit-i18n/typegen#readme); the
[multi-page example](https://github.com/sveltekit-i18n/lib/tree/master/examples/multi-page#checks)
fails its build on a missing key, a differing payload or a missing plural
branch.

From typegen 3.1 the file also registers the keys nested by segment
([`tree`](https://github.com/sveltekit-i18n/typegen#what-it-writes)), which the
core never reads:
[`extension-typed-access`](#keys-as-members-of-t) types its member keys from
them instead of grouping the keys itself on every compile.

### One payload type for every message

Where every message shares one payload shape and the app registers no schema,
state it through the constructor's type arguments:

```typescript
import { I18n, type Config } from 'sveltekit-i18n';

type Payload = { applicationName: string };

const config: Config<Payload> = { loaders: [/* … */] };

export const i18n = new I18n<Config<Payload>, Payload>(config);

i18n.t('common.welcome', { applicationName: 'My app' }); // ok
i18n.t('common.welcome', { aplicationName: 'My app' });  // Error: typo caught
```

**⚠️ With a registered schema, the registry types this instance instead.**
`Config<Payload>` leaves the schema slot typed `any`, which reads the
[registry](#typing-keys-and-payloads-with-schema), and `schema: {}` in the value
changes nothing, since the type argument decides — nor does
`Config<Payload> & { schema: {} }`, whose slot stays `any`. State the opt-out in
that argument, replacing the slot:

```typescript
type AppConfig = Omit<Config<Payload>, 'schema'> & { schema?: {} };

export const i18n = new I18n<AppConfig, Payload>(config); // plain keys, `Payload` checked
```

**⚠️ Annotating the config variable does not type the payload.**
`const config: Config<Payload> = …` types the config object; the payload reaches
`t` only through the constructor's type arguments, which is why both appear
above. A second argument types the props custom modifiers take:
`Config<Payload, Props>` and `new I18n<Config<Payload, Props>, Payload, Props>(config)`.

A custom modifier types its own props through `Modifier.T<OwnProps>`:

```typescript
import type { Modifier } from 'sveltekit-i18n';

const truncate: Modifier.T<{ maxLength?: number }> = ({ value, props }) => {
  const maxLength = props.maxLength ?? 50;

  return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
};
```

### Locale completion

The constructor reads the locales the config **names** — each loader's `locale`,
`initLocale`, `fallbackLocale` and the keys of `translations` — and completes
them on the instance. `defaultLocale` feeds none, neither the locales it
selects nor the keys of its map: it selects only among the locales the loaders
and `translations` serve. A `fallbackLocale` map feeds none either.

```typescript
const i18n = new I18n({
  initLocale: 'en',
  fallbackLocale: 'de',
  translations: { cs: { greeting: 'Ahoj' } },
  loaders: [{ locale: 'sk', namespace: 'common', loader: async () => ({}) }],
});

i18n.locale;  // 'en' | 'de' | 'cs' | 'sk' | (string & {}) | undefined
```

The union narrows the **inputs** — `setLocale()`, `loadTranslations()`,
`loadNamespace()`, `preload()`, `invalidate()`, the first argument of `l()` and
assignment to `locale` — and the **reads** `locale` and `locales`. The
translation tables are not narrowed: they stay plain `string`-keyed records.

**The union stays open.** It is a completion hint, never a constraint: a locale
can arrive from a URL, a cookie or an `Accept-Language` header, and
[`sanitizeLocales`](#sanitizelocales) may map an arbitrary input onto a known
one. So `await i18n.setLocale('EN')` compiles and lands on `'en'`, and a
narrowed instance stays assignable to and from a plain one.

**The literals survive** when the config reaches the constructor as a literal —
inline, `as const`, or `as const satisfies Config`. They are **lost** when the
config variable is annotated (`const config: Config = { initLocale: 'en', … }`),
since the annotation, not the literal, is the type the constructor sees, and
when it is assigned separately without `as const`.

**⚠️ One dynamic source degrades the whole union to `string`** — a config that
builds its loaders from a runtime array completes nothing, even where it also
names a literal. A half-known set would complete some locales while silently
hiding the rest.

**📖 Full detail:**
[base — TypeScript](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#typescript).

## Extensions

`config.extensions` pipes the constructed instance through adapter functions,
left to right. Each receives the surface produced so far and returns the surface
handed on, so `new I18n(config)` evaluates to the **last** extension's output.
The pipe runs once, inside the constructor; `loadConfig()` ignores the property.

The `$t` store form v2 had is an extension now:

```javascript
import { I18n } from 'sveltekit-i18n';
import stores from '@sveltekit-i18n/extension-stores';

export const { t, locale, loading } = new I18n({ ...config, extensions: [stores] });
```

Writing your own is just a function:

```javascript
const withGreeting = (i18n) => Object.assign(i18n, {
  greet: (name) => i18n.t('common.greeting', { name }),
});

export const i18n = new I18n({ ...config, extensions: [withGreeting] });

i18n.greet('World');
```

In TypeScript the expression's type folds through the `extensions` tuple, so
the additions an extension declares arrive at the call site without an
annotation there. One caveat: an extension whose input is spelled as the bare
instance type erases what the config narrowed — the
[`schema`](#typing-keys-and-payloads-with-schema) and the locale union are gone
from the result, and making the function generic does not help. (The bare
instance type is [`I18n`](#exported-types), which this package exports beside
the class of that name.) Declare the dependency as an
`Extension.Operator` instead:

```typescript
import { I18n, type Extension } from 'sveltekit-i18n';

interface WithGreeting extends Extension.Operator {
  readonly output: this['input'] & { greet: (name: string) => string };
}

const withGreeting: Extension.Generic<WithGreeting> = (i18n) => Object.assign(i18n, {
  greet: (name: string) => i18n.t('common.greeting', { name }),
});

export const i18n = new I18n({ ...config, extensions: [withGreeting] });
// schema and locale completion intact, plus `greet`
```

This package prepends an extension of its own — the one that keeps the parser
across a `loadConfig()` — before the consumer's pipe. It returns its input and
contributes nothing to the piped type, so the only thing it changes is that
`loadConfig` still takes this package's parser-less config after every extension
in the pipe.

Official extensions live in the
[extensions](https://github.com/sveltekit-i18n/extensions) repository, each
installed on its own:
[`extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores)
(the `$t` form above), [`extension-typed-access`](#keys-as-members-of-t),
[`extension-html`](#markup-in-a-message),
[`extension-markdown`](#markdown-in-a-message) and the
[rich-text formats](#rich-text-documents): `extension-slate`,
`extension-portable-text`, `extension-prosemirror` and `extension-contentful`.

### Keys as members of `t`

[`@sveltekit-i18n/extension-typed-access`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access)
reads a key as a path of members on `t`, typed from the
[schema](#typing-keys-and-payloads-with-schema):

```javascript
import { defineI18n } from 'sveltekit-i18n/kit';
import typedAccess from '@sveltekit-i18n/extension-typed-access';

export const { handle, load, use, get } = defineI18n({ ...config, extensions: [typedAccess] });
```

```svelte
<h1>{i18n.t.home.title()}</h1>
<p>{i18n.t.cart.summary.itemCount({ count: 3 })}</p>
```

Each segment completes and each leaf takes the payload its key takes, while
every call goes through the instance's own `t`, so a key resolves, falls back
and fails soft as the string form does. Keys known only at runtime keep the
string form, and so does a first-level namespace named like a member every
function has (`name`, `length`, `call`, …) — see the extension's
[reserved names](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access#the-tree).
The levels [typegen](#generating-the-schema-with-typegen) 3.1 or newer
registers spare the checker grouping the keys itself.

### Markup in a message

[`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html)
adds a `T` component that renders the markup a message carries as elements and
Svelte components — from an allowlist, with URLs gated by scheme and the
payload escaped, without `{@html}`:

```javascript
import { defineI18n } from 'sveltekit-i18n/kit';
import html from '@sveltekit-i18n/extension-html';

export const { handle, load, use, get } = defineI18n({
  ...config,
  extensions: [html({ onReport: console.warn })],
});
```

```json
{ "intro": "Hi <b>{{name}}</b>, read <a href=\"/docs\">the docs</a>." }
```

```svelte
<i18n.T key="intro" params={{ name }} />
```

`t()` still returns the message with its markup as text, which is what an
attribute or a `<title>` needs. `onReport` is required: `null` discards the
reports, and [Extension reports](#extension-reports) sends them to the
instance's logger. The component map, the allowed attributes and the parsers
that pass markup through — `parser-curly` among them — are in
[its README](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html#readme).

### Markdown in a message

[`@sveltekit-i18n/extension-markdown`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown)
adds the same `T` component for the Markdown a message carries — CommonMark's
inline syntax: emphasis, code spans, links, images and hard line breaks —
rendered as elements and Svelte components from a closed set of nodes, with
the payload inert, without `{@html}`:

```javascript
import { defineI18n } from 'sveltekit-i18n/kit';
import markdown from '@sveltekit-i18n/extension-markdown';

export const { handle, load, use, get } = defineI18n({
  ...config,
  extensions: [markdown({ onReport: console.warn })],
});
```

```json
{ "intro": "Hi **{{name}}**, read [the docs](/docs)." }
```

```svelte
<i18n.T key="intro" params={{ name }} />
```

`t()` still returns the message with its Markdown as text. Block syntax and
raw HTML are text too, and `image` and `paragraph` render only where the
`components` option or a usage maps them
(`components={{ paragraph: 'p' }}`). `extension-markdown` composes with
`extension-html` into one `T` from 3.1: see [Pipe order](#pipe-order). With
`parser-curly`, whose escape takes a backslash before whitespace, a backslash
break is written `line\\` (`line\\\\` in a JSON catalogue). `onReport` is
required, as `extension-html`'s is: `null` discards the reports, and
[Extension reports](#extension-reports) sends them to the instance's logger.
The component map and what each parser asks of a message are in
[its README](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown#readme).

### Rich-text documents

A headless CMS delivers a rich-text field as a document, a tree of blocks and
marks, rather than as a string. Put the field into the translations as it
arrives, one locale per loader run, and the extension of its format adds a
`T` that renders it as elements and Svelte components: each text node goes
through the parser, the node types and marks map to the app's own components,
and URLs are gated by scheme, no `{@html}`.

| Format | Extension | Delivered by |
|--------|-----------|--------------|
| Slate | [`@sveltekit-i18n/extension-slate`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-slate) | Strapi's Blocks field |
| Portable Text | [`@sveltekit-i18n/extension-portable-text`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-portable-text) | Sanity |
| ProseMirror JSON | [`@sveltekit-i18n/extension-prosemirror`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-prosemirror) | Tiptap, Storyblok |
| Contentful Rich Text | [`@sveltekit-i18n/extension-contentful`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-contentful) | Contentful |

```javascript
import slate from '@sveltekit-i18n/extension-slate';

extensions: [html({ onReport: console.warn }), slate({ onReport: console.warn })],
```

```svelte
<i18n.T key="about.body" />
```

`t()` and `l()` do not change. Each one exports `documentsFactory`, the
detector [`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen)
3.2 types those keys by: a document is a key of `<T>`, and its text leaves
stay keys of the schema. The vocabulary, the component map and the limits are
in each package's README.

### Extension reports

An extension's reports — `extension-html`'s and `extension-markdown`'s alike —
do not reach the instance's logger on their own: the extension is built before
the instance, which hands it no logger. To send them
where the parser's reports go, build a logger from the same
[`log`](#log) options with [`loggerFactory()`](#loggerfactoryoptions):

```javascript
import { loggerFactory } from 'sveltekit-i18n/utils';

const log = loggerFactory(config.log);

extensions: [html({ onReport: (report) => log.warn(JSON.stringify(report)) })],
```

`markdown()` takes the same `onReport`.

### Pipe order

`extension-stores` returns no instance, so it goes last: `[typedAccess, stores]`
hands out `$t.home.title()`, and `[html({ onReport: console.warn }), stores]` puts `T`
at `instance.T`. Put the other way round, either throws at construction.
`extension-html` goes after `extension-typed-access`, and adds `T` beside the
member keys.

The formats compose into one `T`. It asks the format applied last first
whether it takes a message — by its key, exactly or by a `RegExp`, or by a
predicate of the key and the message (`match`) — and renders every message no
other one takes with the format applied first:
`[typedAccess, html(…), markdown({ …, match: [/^docs\./] }), stores]` renders
the `docs.` keys as Markdown and the rest as markup. The rich-text formats go
anywhere among them, and without `match` each takes the keys whose value is a
document of its own shape: `[html(…), slate(…), portableText(…), stores]`. A
format without `match` takes every message, so it goes first.
`extension-html` and `extension-markdown` compose from 3.1; with an earlier
one, construction throws.

## SvelteKit

`sveltekit-i18n/kit` wires an app to its config in four exports: the server
builds an instance per request and hands its state to the browser, and the
browser keeps one instance per tab, following every navigation. What the
server loaded is not fetched again in the browser, and no visitor sees another
visitor's locale. It is the core's `defineI18n`, with the parser filled in for
every instance it builds. Three more serve each page at a pathname of its
locale: see [Translated pathnames](#translated-pathnames). One more links a
locale served at a domain of its own: see [Domains](#domains).

### Setup

```javascript
// src/lib/i18n.js
import { defineI18n } from 'sveltekit-i18n/kit';

/** @satisfies {import('sveltekit-i18n').Config} */
export const config = {
  fallbackLocale: 'en',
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

```javascript
// src/hooks.server.js
export { handle } from '#lib/i18n.js';
```

```javascript
// src/routes/+layout.server.js and src/routes/+layout.js — the same line in both
export { load } from '#lib/i18n.js';
```

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { use } from '#lib/i18n.js';

  let { data, children } = $props();

  use(() => data);
</script>

{@render children()}
```

```svelte
<!-- any component -->
<script>
  import { get } from '#lib/i18n.js';

  const i18n = get();
</script>

<p>{i18n.t('common.greeting')}</p>
```

```html
<!-- src/app.html -->
<html lang="%lang%" dir="%dir%">
```

- **`handle`** replaces `%lang%` in the `<html>` start tag with the negotiated
  locale (an empty string when the config serves no locale) and `%dir%` with
  its [direction](#textdirectionlocale), `ltr` without a locale. Anything else
  the locale belongs in, an `og:locale` meta for one, goes in `<svelte:head>`
  from `i18n.locale`.
- **`load`** is one function for both layout files. The server branch
  negotiates, loads the locale for the route into a fresh instance and returns
  its [`snapshot({ records: true })`](#snapshotoptions) on a page render, and
  only the negotiated locale and the route on a client navigation. On a page
  render, the universal branch takes over the instance the server branch
  loaded in the same request; in the browser, or when a loader has
  `cache: false`, it builds the instance and [hydrates](#hydrateenvelope) it.
  On each later client navigation, it [preloads](#preloadlocale-route) the
  target locale for the route, so the navigation shows at its commit what that
  request fetched. Either way it returns the instance as `data.i18n`, next to
  the other fields of the server's data.
- **`use(() => data)`** belongs in the root layout's script, called once with a
  getter of `data`. It provides the instance to every component below,
  switches the locale and follows the route as each navigation commits, keeps
  `document.documentElement.lang` and `dir` in sync, and returns the instance.
  Without the data of `load`, it throws.
- **`get()`** returns the instance `use()` provided, in any component below the
  root layout — `+error.svelte` included; anywhere else, it throws.

With [`extensions`](#extensions), `data.i18n`, `use()` and `get()` hand out what
they make of the instance. A [`schema`](#typing-keys-and-payloads-with-schema)
in the config types all three. `defaultLocale` is a negotiation candidate,
and so is the deprecated `initLocale`, which is not loaded on construction
here.

A re-export (`export { load } from '#lib/i18n.js'`) makes SvelteKit's static
analysis of page options give up on that file and, in the root layout, on
every route below it. Nothing changes at runtime; the build loses what it
derives from `ssr` or `csr` set to `false` on a page. An app that relies on
that keeps the analysis with
`import { load as i18nLoad } from '#lib/i18n.js'; export const load = i18nLoad;`.

### Which locale

Each pass negotiates against the locales the config serves — the loaders'
locales and the keys of `translations` — and takes the first candidate that
matches, [`en-GB` falling back to `en`](#matchlocalerequested-available):

1. the locale of a [translated pathname](#translated-pathnames), when the
   URL's pathname belongs to one;
2. `preferredLocale(event)`, the visitor's choice: a cookie, a route param, a
   profile in `locals`;
3. the `Accept-Language` header; in an app without a server `load`, the
   browser's `navigator.languages`. In this step and the one before, the keys
   of a [`defaultLocale`](#defaultlocale) map are matched beside the locales
   served, each standing for the first locale served listed for it that the
   visitor did not refuse (`q=0`), so the range the visitor prefers most
   decides;
4. `defaultLocale`, and nothing else of this step where the config states it:
   the locale itself, or what a map lists under `'*'`, served as spelled;
   otherwise `initLocale`;
5. `fallbackLocale`, or what its map lists under `'*'`, in a config without
   `defaultLocale`;
6. the first locale the config serves: the loaders' locales in the order the
   config lists them, then the keys of `translations`.

On a host [`domains`](#domains) lists, the pass negotiates against the
locales of that host instead, takes the same first three candidates, reading
no `defaultLocale` map, and falls back to the host's first locale in place of
4–6.

The defaults (4–6), and the host's first locale in their place, pass over a
locale the visitor refused (`q=0`), in the header or in what
`preferredLocale` returns, while they did not refuse every locale the pass
negotiates against: with `en` and `cs` served and `defaultLocale: 'cs'`,
`fr, cs;q=0` gets `en`. A locale refused in one of the two keeps the other's
`*` and its `defaultLocale` keys from it, while a range the other names still
selects it. A visitor who refused them all gets the default a visitor who
refused none does, so a config that serves at least one locale always settles
on one; only a config that serves none renders the page with no active locale.
Set `defaultLocale` to choose the locale a visitor gets when nothing they
prefer is served, rather than leaving it to the order of the loaders. A `*`
range in the header is a preference of its own: it takes the first locale
served that no refusal keeps it from, before `defaultLocale` is tried.
[base — Which locale](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#which-locale)
has the cases in full.

`preferredLocale` runs on every navigation and every preload, and in an app
without a server `load` in the universal one, whose event has no `cookies`
(hence `cookies?.`). With a server `load` it runs in the browser only on a
root error page SvelteKit renders without the server's data, such as an
unknown URL a static host answers with its fallback page, and there too the
event has no `cookies`. A navigation to a prerendered page takes the locale
its translated pathname or `preferredLocale` gave that page at build time, and
otherwise keeps the tab's. It must only read the event. A value no configured locale
matches is skipped, and one that throws is logged once and skipped.

The server's answer rules. `i18n.setLocale('cs')` in the browser switches the
tab, and the switch stands across navigations until the server answers
differently. To make it outlive the session, persist it where
`preferredLocale` reads it:

```javascript
document.cookie = `lang=${locale}; path=/; max-age=31536000; samesite=lax`;
await i18n.setLocale(locale);
```

A locale in the URL is a route param:

```javascript
export const { handle, load, use, get } = defineI18n(config, {
  preferredLocale: (event) => event.params.lang,
});
```

Loader `routes` then see the locale segment (`/cs/about`), since they match
the URL's pathname, [as SvelteKit routes it](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#routes-optional).

Under SvelteKit 3, a param matcher may parse a param, which then reaches
`preferredLocale` parsed — a number, say — while the event's default type
reads every param as a string. Annotate the event as
`Kit.Event<Partial<Record<string, Kit.ParamValue>>>`
(`import type { Kit } from 'sveltekit-i18n/kit'`) to see that, and return a
string: a number is no locale, so it is skipped.

### Translated pathnames

`pathnames` serves each page at a pathname of its own per locale —
`/cs/o-nas` for `/about` — from one route tree, with no `[lang]` segment in
it. It takes what `translatePathnames(table)` returns, where, per canonical
pathname, the table lists the pathname each locale serves it at:

```javascript
// src/lib/i18n.js
import { defineI18n, translatePathnames } from 'sveltekit-i18n/kit';

export const { handle, load, use, get, reroute, delocalize, localizePath, localizeHref } = defineI18n(config, {
  preferredLocale: (event) => event.cookies?.get('lang'),
  pathnames: translatePathnames({
    '/about': { en: '/about', cs: '/cs/o-nas' },
    '/products/[id]': { en: '/products/[id]', cs: '/cs/produkty/[id]' },
    '/[...rest]': { en: '/[...rest]', cs: '/cs/[...rest]' },
  }),
});
```

```javascript
// src/hooks.js — the universal hooks, which run on the server and in the browser
export { reroute } from '#lib/i18n.js';
```

- **`reroute`** serves a translated pathname from the route of its canonical
  one: `/cs/produkty/42` renders `src/routes/products/[id]`. It serves a page
  only at the pathname `localizePath` gives it, so `/cs/about` reaches
  `handle` as it is, and SvelteKit answers it with a 404 unless a route of
  the app's own matches it or a `handle` redirects it to `/cs/o-nas`.
- **A pathname whose pattern belongs to one locale gives that locale**,
  before `preferredLocale` (see [Which locale](#which-locale)). With the
  catch-all above, every unprefixed pathname is English and every `/cs/…`
  pathname Czech.
- **Loaders match the canonical pathname**: their
  [`routes`](#loaders) are written once, for `/products/[id]`. `page.url` and
  `event.url` keep the pathname the visitor requested.
- **`localizePath(path, locale)`** translates a canonical path to `locale`
  (`localizePath('/products/42', 'cs')` is `/cs/produkty/42`), and
  **`delocalize(url)`** gives the canonical path of a URL and the locale its
  pathname belongs to. Both leave out `basePath`.
- **`localizeHref(path, locale)`** is the href of `path` in `locale`,
  `basePath` included, so a link takes it as it is, never through
  `resolve()`: from SvelteKit 3.2, `resolve()` throws on a path that reads as
  a URL, and a visitor's `/a:b` is one. A locale switcher navigates to each
  locale's pathname of the page shown, and the navigation switches the
  locale:

```svelte
<script lang="ts">
  import { page } from '$app/state';
  import { delocalize, get, localizeHref } from '#lib/i18n.js';

  const i18n = get();
</script>

{#each i18n.locales as locale (locale)}
  <a href={localizeHref(delocalize(page.url).path, locale)} hreflang={locale}>{locale}</a>
{/each}
```

The patterns take SvelteKit's route syntax, limited to static segments,
`[param]` and a trailing `[...rest]`; the table is checked at first use, and an
entry it cannot read is logged and skipped. An app that imports no
`translatePathnames` ships none of the matcher. The redirect of a pathname
`reroute` leaves as it is, `hreflang` alternates, prerendering every
translated pathname and the rest of the rules are in
[base — Translated pathnames](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#translated-pathnames);
the [translated-paths example](../examples/translated-paths) runs all of it.

### Domains

`domains` serves a locale at a domain of its own — `example.cz` in Czech,
`example.com` in English and German. It takes what `localeDomains(map)`
returns, where, per origin, the map lists the locale or the locales its host
serves, its own first:

```javascript
// src/lib/i18n.js
import { defineI18n, localeDomains } from 'sveltekit-i18n/kit';

export const { handle, load, use, get, delocalize, localizeHref } = defineI18n(config, {
  domains: localeDomains({
    'https://example.com': ['en', 'de'],
    'https://example.cz': 'cs',
  }),
});
```

- **A host the map lists negotiates among its own locales**, and falls back to
  its first, so `example.cz` renders Czech whatever the visitor's header or
  cookie names. A host it does not list — a dev server, a preview, the origin
  SvelteKit prerenders at — negotiates among every locale served.
- **`localizeHref(path, locale, from?)`** is the href of `path` in `locale`,
  `basePath` included, with the origin the map spells for `locale` when
  another host serves it. Given the URL of the page it links from, it adds
  the origin only where the link leaves that page's host, and none from a
  host the map does not list, so a dev server never links to production.
  `delocalize(url)` gives the first locale of the URL's host as `domain`.

It combines with `pathnames`, which tells apart the locales a host shares. A
link to another host is a full page load, so switch the locale there by a
link, never by `goto()` or `setLocale()`. The redirect of a locale to its
host, `hreflang` alternates, prerendering, caching and trying the domains in
development are in
[base — Domains](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#domains);
the [locale-domains example](../examples/locale-domains) runs the redirect,
the alternates and the development hosts.

### What `data.i18n` is

In `+layout.svelte`, `+page.svelte`, `page.data` and a universal `parent()`,
`data.i18n` is the instance. In a server `parent()` it is what the server
branch returned: plain data, of which only `.locale` is meant to be read.
`use()` finds its data under a registry-wide symbol, not under `i18n`, so a
layout that renames or overwrites `data.i18n` does not break it.

### Combining with your own code

```javascript
// src/hooks.server.js
import { sequence } from '@sveltejs/kit/hooks';
import { handle as i18nHandle } from '#lib/i18n.js';

export const handle = sequence(i18nHandle, auth);
```

```javascript
// src/routes/+layout.server.js
import { load as i18nLoad } from '#lib/i18n.js';

export const load = async (event) => ({ ...(await i18nLoad(event)), user: event.locals.user });
```

In TypeScript, type a wrapper with SvelteKit's `$types` (`LayoutServerLoad`,
`LayoutLoad`). The `Kit` event types carry only what the wiring reads: no
`locals` a server wrapper can count on, no `parent` or `fetch`, and a `data`
that leaves the server's fields untyped.

Keep the spread: the universal branch returns the server's data along with the
instance, and a wrapper that picks fields drops the rest. A server wrapper must
call the i18n `load` before it returns — it reads `url`, which is what makes
SvelteKit run the layout again on the next navigation.

Pass `data.i18n` on as the object it is: a wrapper that copies it costs the
page render a second instance.

### Pitfalls

- **Translate in markup, not in `load`.** A string built in `load` is built
  once, in the locale of that pass; `i18n.t()` in the template follows a
  switch.
- **An app without a server `load` renders its SSR pass with no request
  headers**, so the server and the browser can negotiate differently. Put the
  locale in the URL, or add the server `load`.
- **A prerendered page has no visitor.** It renders the locale of its
  [translated pathname](#translated-pathnames), or the one `preferredLocale`
  finds in the URL, or else the default (`defaultLocale`, or without it
  `initLocale` and `fallbackLocale`, then the first locale served). A client
  navigation to one takes the locale its pathname or `preferredLocale` gave at
  build time, and otherwise keeps the tab's, so a cookie-first
  `preferredLocale` that falls back to the URL follows the URL there. A query
  string (`?lang=`) does not reach a prerendered page and the build's hostname
  is not the visitor's, so a locale read from either is not supported on one.
- **A navigation to a prerendered page shows the build's messages.** With a
  server `load`, the page's data file carries its tables, and a loader whose
  data never expires, the default, is read from there instead of run. State a
  [`cache`](#loaders) on a loader that has to show newer data. When a loader runs
  all the same:
  [base — A navigation to a prerendered page](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#a-navigation-to-a-prerendered-page).
- **A negotiated response varies by visitor**, and `/kit` sets no `Vary`
  header. Before caching such a response in a shared cache, add `Vary` for what
  it depends on (`Accept-Language`, `Cookie`), or cache only pages whose locale
  is in the URL.
- **Each preload loads the target locale's translations** for the link's route,
  with [`preload()`](#preloadlocale-route), and the navigation that commits it
  shows what that load fetched. Turn
  preloading off where that costs too much:
  `data-sveltekit-preload-data="false"`.
- **A loader can still run at commit** — what the preload did not deliver,
  such as a loader that failed soft or one an
  [invalidation](#invalidatelocale-namespace) covered in between, and a
  `cache: false` loader whose fetch the preload only shared, which the commit
  shows and then refreshes. A `redirect()` or an `error()` thrown there is not
  followed, since SvelteKit follows control flow thrown in `load` only, and
  the failure of a [`required`](#loaders) loader renders no error page: the
  tab stays on its locale, and the next navigation with the same answer
  switches again.
- **Under a base path**, set [`basePath`](#basepath).
- **The hash router is not supported**: loaders match the URL's pathname, and
  the route lives in `url.hash`.
- **In the root layout, a loader's `error()` renders the static
  `src/error.html`**, not your `+error.svelte`; see
  [base — `loader`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#loader-required)
  for where SvelteKit follows a loader's control flow.

**📖 Full detail:**
[base — SvelteKit](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#sveltekit).

## Server-Side Rendering

A module that creates an instance is evaluated **once per process** on the
server, not once per request. A module-level instance is therefore shared by
every visitor being rendered concurrently: two requests for different locales
overwrite each other's `locale` and translation tables, and one visitor's
language ends up in another visitor's HTML.

[`sveltekit-i18n/kit`](#sveltekit) builds one instance per request and hands its
state to the client. The recipe below is the same wiring by hand, for an app
that needs something the wiring does not do.

### 1. Export the config, not the instance

```javascript
// src/lib/i18n.js

export const DEFAULT_LOCALE = 'en';

/** @type {import('sveltekit-i18n').Config} */
export const config = {
  loaders: [
    {
      locale: ['en', 'cs'],
      namespace: 'common',
      loader: async ({ locale, namespace }) => (await import(`./translations/${locale}/${namespace}.json`)).default,
    },
  ],
};
```

### 2. Load on the server, per request

```javascript
// src/routes/+layout.server.js
import { I18n } from 'sveltekit-i18n';
import { DEFAULT_LOCALE, config } from '#lib/i18n.js';

export const load = async ({ url, locals }) => {
  const i18n = new I18n(config);

  await i18n.loadTranslations(locals.locale ?? DEFAULT_LOCALE, url.pathname);

  return { i18n: i18n.snapshot({ records: true }) };
};
```

`locals.locale` is whatever your `handle` hook resolved from the cookie, the URL
or the `Accept-Language` header — [`matchLocale()`](#matchlocalerequested-available)
matches such a value against the configured locales.
`DEFAULT_LOCALE` stands in when it resolved none.

### 3. Build the instance the application renders with

```javascript
// src/routes/+layout.js
import { I18n } from 'sveltekit-i18n';
import { DEFAULT_LOCALE, config } from '#lib/i18n.js';

// Assigned in the browser only — on the server this module-level binding
// would be the shared state we are avoiding.
let client;

export const load = async ({ data, url }) => {
  // `data` is null when no route matched: the error page renders through this
  // load too, and on a static host that is every unknown URL.
  if (client) {
    // A later pass may be a preload, which shows nothing: the layout hands
    // its token to the call that commits the navigation.
    const locale = data?.i18n?.locale ?? client.locale;
    const preloaded = await client.preload(locale, url.pathname);

    return { i18n: client, commit: { locale, route: url.pathname, preloaded } };
  }

  const i18n = new I18n(config);

  i18n.hydrate(data?.i18n);

  if (!import.meta.env.SSR) client = i18n;

  await i18n.loadTranslations(data?.i18n?.locale ?? DEFAULT_LOCALE, url.pathname);

  return { i18n };
};
```

This `load` runs on the server for the SSR pass and again in the browser on
hydration, and each of those passes builds the instance. Both start from the
server's state: the loaders that delivered on the server do not run a second
time, and the locale is active before the first render. Only what the server
did not load — the few namespaces the snapshot cannot hand over, and a loader
that failed on the server — is fetched. With `ssr = false` this `load` does not
run on the server — the server `load` of step 2 still does — and the first pass
in the browser builds the instance from that snapshot.

Every later pass runs in the browser and reuses the instance, so its cache
survives — but it may be a preload. SvelteKit runs `load` for a preload too,
and the `app.html` that `sv create` scaffolds preloads a link's page as the
pointer hovers it, a page the visitor may never open. So only the pass that
builds the instance activates, since no preload runs before it, and a later
pass calls [`preload()`](#preloadlocale-route) instead: it fetches what the
target needs without switching the locale or the route, and returns its token
for the commit ([step 4](#4-pass-it-down-and-commit-each-navigation)).

The hand-off is applied once, on the path that builds the instance, and
**on top of** the config, so the config's own `translations` stay — the
language names a switcher renders in each language, typically. Leave
`initLocale` out of a config used this way: it starts a load inside the
constructor, before `hydrate()` can be called. `DEFAULT_LOCALE` takes its place
for a pass the server sent nothing for — the error page on a static host. It is
a constant rather than `fallbackLocale`, which would load its translations
alongside every other locale's.

### 4. Pass it down, and commit each navigation

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { setContext, untrack } from 'svelte';

  let { data, children } = $props();

  // Read once: in the browser, every later pass returns the instance the
  // first one built.
  setContext('i18n', untrack(() => data.i18n));

  // The effect runs as a navigation commits; never for a preload.
  $effect.pre(() => {
    const { i18n, commit } = data;

    if (commit) i18n.loadTranslations(commit.locale, commit.route, { preloaded: commit.preloaded });
  });
</script>

{@render children()}
```

The effect switches to the locale and the route of the navigation that
commits, and [`{ preloaded }`](#loadtranslationslocale-route-options) shows what
the preload fetched instead of fetching it again, at once when nothing else is
left to fetch. `$effect.pre` makes the call before the page updates, so
the page then renders with it. The pass that built the instance returns no
`commit`: it activated already. What the call still fetches — a loader that
failed soft during the preload, say — cannot redirect: SvelteKit follows a
`redirect()` or an `error()` thrown in `load` only, so one a loader throws
during the call, or the failure of a [`required`](#loaders) loader, rejects it,
and the call is [undone](#loaders) and logged.

The server's locale wins on every navigation and whenever the layout's `load`
runs again — `invalidateAll()`, `refreshAll()` (SvelteKit 2.27 and later) and
the refresh `use:enhance` makes after a successful form action — so persist a
client switch where your `handle` reads it (a cookie, say). A page shown without a navigation —
`preloadData()` and a shallow `goto()` (`pushState()` on SvelteKit 2), shallow
routing — is never committed: an app that needs its translations calls
`loadTranslations()` with the `commit` from `result.data` and, once the
shallow page closes, calls it again with the active locale and the route of
the page beneath.

```svelte
<!-- any component -->
<script>
  import { getContext } from 'svelte';

  const i18n = getContext('i18n');
</script>

<p>{i18n.t('common.greeting')}</p>
```

The instance is reactive, so components re-render on a locale change without any
subscription.

### When a singleton is enough

The shared-state problem exists only on the server. A module-level instance is
safe when the server renders nothing visitor-specific — the application is
client-only (`export const ssr = false`), or every request renders the same
locale, no loader's `routes` capture params (concurrent requests would compete
for whose params are shown), and no loader throws a `redirect()` or an
`error()` that depends on the visitor, nor does a `required` one fail for some
visitors only. Then
`export const i18n = new I18n(config)`, imported wherever it is needed, is all
you need. In the browser, load it as steps 3 and 4 do: the first pass calls
`loadTranslations()`, and every later one [`preload()`](#preloadlocale-route)
in `load`, with the commit in the layout's `$effect.pre`, so a hovered link
does not switch it. The instance exists before the first pass, so `+layout.js`
tells that pass apart by a module-level flag of its own (`let started = false`),
which that pass sets in the browser only, as step 3 sets `client`. On the
server no effect runs, so every pass calls `loadTranslations()`. An instance
with a shorter life than the application should be released with
[`destroy()`](#destroy).

**📖 Full detail:**
[base — Server-Side Rendering](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#server-side-rendering).

## Testing components that translate

A real instance is cheap and synchronous. Inline translations need no loader, so
there is nothing to await and nothing to mock:

```javascript
import { I18n } from 'sveltekit-i18n';

const i18n = new I18n({
  defaultLocale: 'en',
  translations: {
    en: { 'common.greeting': 'Hello, {{name}}!' },
  },
});

i18n.loadTranslations('en');

i18n.t('common.greeting', { name: 'Alice' }); // → "Hello, Alice!"
```

`config.translations` is applied during construction and no loader matches, so
`loadTranslations('en')` has nothing to fetch and the locale is active before
it returns. Pass the instance to a
component that takes it as a prop. One that reads it with `get()` from your
`#lib/i18n.js` finds it where `use()` put it, which a test renders without —
mock your module's `get` to return it:

```javascript
vi.mock('#lib/i18n.js', async () => {
  const { I18n } = await import('sveltekit-i18n');
  const i18n = new I18n({ defaultLocale: 'en', translations: { en: { 'common.greeting': 'Hello, {{name}}!' } } });

  i18n.loadTranslations('en');

  return { get: () => i18n };
});
```

Where a stub is genuinely wanted, `t` is a plain function on a plain object:

```javascript
const i18n = { t: (key) => key, locale: 'en' };
```

Building per test is the point: a per-test instance carries no state from the
previous case, so there is no reset-between-cases dance. Where a test does need
a load, await the method that started it rather than a timer:

```javascript
await i18n.loadTranslations('cs', '/about');
```

## Migrating from v2

v3 replaces the store surface with one reactive instance. The mechanical part of
a migration:

| v2 | v3 |
| --- | --- |
| `$t('key')`, `$locale`, `$loading` in a template | `i18n.t('key')`, `i18n.locale`, `i18n.loading` |
| `t.get('key')` in a `.js` file | `i18n.t('key')` — no `.get()` dual |
| `export const { t, locale } = new i18n(config)` | `export const i18n = new I18n(config)`; destructure through `$derived(i18n)` inside a component |
| `locale.set('cs')`, `locale.subscribe(…)` | `await i18n.setLocale('cs')`, or `i18n.locale = 'cs'` fire-and-forget |
| `await loading.toPromise()` | `await i18n.loadTranslations(locale, route)` — the load method returns the promise of the matching load |
| `getTranslationProps()` on the server | [`sveltekit-i18n/kit`](#sveltekit), or `i18n.snapshot({ records: true })` on a per-request instance, applied on the client with `hydrate()` |
| `parserOptions` for `@sveltekit-i18n/parser-default` | `parserOptions` for `parser-curly`, built in; per-call props are keyed by modifier name (`{ number: { … } }`) |
| Stores anywhere (`import { get } from 'svelte/store'`) | plain reads; add [`@sveltekit-i18n/extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores) to `config.extensions` for the `$t` form |
| `new i18n<Parser.Params<Payload>>(config)` | `new I18n<Config<Payload>, Payload>(config)` ([with a registered schema](#one-payload-type-for-every-message), the opt-out form), or `config.schema` for per-key payloads |
| `class MyI18n extends i18n {}` | an entry in [`config.extensions`](#extensions) — the exported `I18n` is a facade, there is nothing to subclass |

Also worth knowing:

- **One install.** `@sveltekit-i18n/parser-default` is gone. If it sat beside
  this package, drop it: `parser-curly` replaces it and comes with this package,
  so do not add `@sveltekit-i18n/base` or `@sveltekit-i18n/parser-curly` either.
  If you built on `@sveltekit-i18n/base` directly, you are not migrating to this
  package — keep base and swap `parser-default` for
  [`parser-curly`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly),
  [`parser-icu`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-icu),
  [`parser-mf2`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-mf2),
  [`parser-i18next`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-i18next)
  or [`parser-fluent`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-fluent),
  passed as `config.parser`.
- **Per-request instances on the server.** A module-level singleton leaks one
  visitor's locale into another's page — [`sveltekit-i18n/kit`](#sveltekit)
  builds them for you.
- **A loader names its `namespace`.** v2's `key` still works in v3, deprecated
  since 3.1.
- **ESM only, Svelte 5+, on Node 22+ (22.12+ for `parser-mf2` and
  `parser-fluent`), Bun 1.2+ or Deno 2+.** There is no CJS
  entry, and the core's rune
  modules are compiled by your bundler.
- **Parser reports go to the logger `log` configures**, at `warn`, unless
  `parserOptions.onReport` names another channel or `null`.

## Upgrading from 3.7

A 3.7 config loads in 3.8 as it is, but for a loader that already carried a
`required` property. 3.8 runs on `@sveltekit-i18n/base` 3.7. What to check:

- **A loader's `required` takes effect.** 3.7 ignored the property; `true`
  now makes the loader reject the load it fails, and a value that is not a
  boolean is reported and ignored.
- **A navigation to a prerendered page reads that page's tables.** With
  `defineI18n()` and a server `load`, 3.7 read the locale alone from the page's
  data file and ran the loaders again. 3.8 takes from the file what a loader
  whose data never expires would fetch, under the conditions
  [base — A navigation to a prerendered page](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#a-navigation-to-a-prerendered-page)
  lists. Such a loader therefore shows the messages of the build where 3.7
  showed those its source held at the navigation. To run it in the browser
  again, state a [`cache`](#loaders) on it: a number of milliseconds, or
  `false`.

New:

- **[`required`](#loaders) on a loader**: whatever it throws
  rejects the load: a `redirect()` or an `error()` below 500 as it is, as from
  any loader, and anything else as an error naming the loader's locale and
  namespace and carrying what it threw as its `cause`
  (`Loader.RequiredError`). A loader that does not state it fails soft as
  before, and `resolveLoaders()` carries the field over.
- **[`extractSelectorsFactory`](#extractselectorsfactory)**: reports the selectors a
  message states and their branches, so a catalogue checker can tell whether
  a locale's plural lacks a category. It is
  [`@sveltekit-i18n/parser-curly`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly) 3.4's, re-exported here.
- **Under `exactOptionalPropertyTypes`, `parserOptions` takes an `onReport`
  that may be `undefined`** (3.8.1), as a channel stated for development only
  is, and with it a whole `Parser.Options`. The extractors take the same
  options (`@sveltekit-i18n/parser-curly` 3.4.1). In 3.8.0 `parserOptions`
  rejected both, and so did the extractors on `@curly-message/parser` 4.2.1.
  A type of your own that `Config['parserOptions']` is assigned to under that
  compiler option has to admit `undefined` for `onReport` too.
- **The core is `@sveltekit-i18n/base` 3.7.1** (3.8.1). An npm install of
  3.8.0 beside an extension can hold two copies of the core, 3.7.0 and 3.7.1,
  and an extended instance then loses its types, `T` among them. 3.8.1 pins
  3.7.1, so one copy serves both.
- **Companion releases**: [`parser-icu`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-icu) 3.2.0,
  [`parser-mf2`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-mf2) 3.2.0 and
  [`parser-fluent`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-fluent) 3.1.0 each export an
  `extractSelectorsFactory` of their own. They need
  `@sveltekit-i18n/base` 3.7, so an app that installs one beside this package
  moves both together.
  [`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen) 3.3
  checks through such an extractor that every locale states the plural branches
  it needs, grades each diagnostic in its `diagnostics` option, and generates or
  checks the types from the command line.
  [`@sveltekit-i18n/sv`](https://github.com/sveltekit-i18n/sv) 1.4 adds a script
  that checks the translations to a project it sets up with typegen.

The core's notes:
[base — Upgrading from 3.6](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-36).

---

## Upgrading from 3.6

A 3.6 config loads in 3.7 as it is. 3.7 runs on `@sveltekit-i18n/base` 3.6.
What to check:

- **A stated [`initLocale`](#initlocale) is reported.** A config that states it logs a
  deprecation at `warn` through the logger `log` configures, once per
  config: a copy of it, a `loadConfig()` of it and the instances
  `sveltekit-i18n/kit` builds from it per request count as one config, so
  the wiring reports it once per process on the server and at most once per
  page load in the browser. It behaves as it did; state `defaultLocale`
  instead to silence it, as the [3.5 notes](#upgrading-from-35) describe.
- **A [loader](#loaders)'s `cache` takes a number.** 3.6 accepted `false` alone, and
  reported and ignored a number; 3.7 reads it as the loader's own freshness
  window. `Loader.LoaderModule['cache']` and what `resolveLoaders()` returns
  are typed `number | false`, so code that narrowed the property to `false`
  by `cache !== undefined` has to compare with `false`.
- **The config's [`cache`](#cache) takes `false`.** `Config`'s `cache` is typed
  `number | false`. JavaScript that passed `false` got `0` in 3.6, a window
  that is always stale; 3.7 reads it as no caching by the core, which is not
  `0`.
- **Under the built-in `preprocess` modes, a key that changes its shape leaves
  nothing behind in `translations`.** A shorter list over a longer one, or a
  string over a branch, merged from a loader's first delivery,
  `addTranslations()` or `hydrate()`, left the old keys in `translations`
  for `t()` to find; they now go, as they did when the namespace was rebuilt.
  For such a merge, a custom `preprocess` is handed the locale's whole table,
  and its output replaces the locale's table
  ([base — Custom Function](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#custom-function)).
- **A [`preload()`](#preloadlocale-route) nobody commits shows nothing.** What a preload fetched for
  a namespace the page already shows — a `cache: false` loader's data, an
  expired window's — replaced it at once in 3.6, so under
  `sveltekit-i18n/kit` a hovered link could change the page. 3.7 keeps it for
  the call the preload's token is handed to, which `sveltekit-i18n/kit`'s
  commit is. Code that relied on a preload to refresh what is shown calls an
  activating trigger instead.
- **Within the same route params, the last request wins.** Of two requests
  that asked a loader for the same params through different routes, the
  delivery that landed last showed; now the request asked last wins, and an
  earlier delivery that lands after it is dropped.
- **Translations that contain themselves throw a `TypeError`**
  (`Cannot walk translations that contain themselves.`) where 3.6 overflowed
  the call stack. A tree of any depth without such a cycle no longer
  overflows it. From a loader, the load fails as data that cannot be applied
  does.

3.7 brings in `@sveltekit-i18n/base` 3.6:

- **A number as a loader's `cache`**: a freshness window of that loader's
  own, in place of the config's `cache`, whatever that is. `cache: 0` is such
  a window, stale at every activating trigger, and not `cache: false`: see
  [base — A window per loader](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#a-window-per-loader).
- **`false` as the config's `cache`**: every loader that states no `cache` of
  its own runs as a `cache: false` loader, one that states a number keeps its
  window. How it differs from `cache: 0`:
  [base — No caching by the core](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#no-caching-by-the-core).
- **[Guarantees](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#guarantees)**:
  what a locale switch, a navigation and a preload promise, scenario by
  scenario, each backed by a test.
- **[Translating in a fixed locale](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#translating-in-a-fixed-locale)**:
  [`l()`](#llocale-key-payload-props) after a warm load, for text that keeps its language whatever the page
  shows.
- **Examples**: [accessible-rich-text](https://github.com/sveltekit-i18n/lib/tree/master/examples/accessible-rich-text)
  shows the accessibility patterns of a message that carries markup;
  [slate](https://github.com/sveltekit-i18n/lib/tree/master/examples/slate),
  [portable-text](https://github.com/sveltekit-i18n/lib/tree/master/examples/portable-text),
  [prosemirror](https://github.com/sveltekit-i18n/lib/tree/master/examples/prosemirror) and
  [contentful](https://github.com/sveltekit-i18n/lib/tree/master/examples/contentful)
  render a rich-text document of each format through its extension; and
  [multi-page](https://github.com/sveltekit-i18n/lib/tree/master/examples/multi-page) adds Welsh, with all six of its plural
  categories, and a loader with a `cache` window of its own.
- **[Choose your message format](./GETTING_STARTED.md#choose-your-message-format)**:
  `sveltekit-i18n` with Curly, or `@sveltekit-i18n/base` with one of the other
  parsers as an equal path, with a Quick Start for MessageFormat 2.

Released beside it:

- [`@sveltekit-i18n/sv`](https://github.com/sveltekit-i18n/sv) 1.3 also offers
  the Slate, Portable Text, ProseMirror and Contentful extensions.
- [`@sveltekit-i18n/extension-typed-access`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access)
  3.0.3 documents a scoped node (`i18n.t.auth`).

The core's notes:
[base — Upgrading from 3.5](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-35).

---

## Upgrading from 3.5

A 3.5 config loads in 3.6 as it is. What to check:

- **[`initLocale`](#initlocale) is deprecated: state
  [`defaultLocale`](#defaultlocale) instead.** It is more than a rename. A
  config that states `defaultLocale` selects by it alone, in place of
  [`fallbackLocale`](#fallbacklocale): a [`setLocale()`](#setlocalelocale) of
  a locale nothing serves activates a served `defaultLocale`, whatever
  `fallbackLocale` says, and [`sveltekit-i18n/kit`](#sveltekit) follows a
  `defaultLocale` nothing serves with the first locale served, where it
  followed `initLocale` with `fallbackLocale`. With `new I18n(config)`, where
  `initLocale` also starts a load in the constructor, add that load yourself:
  `i18n.loadTranslations(locale)`, or the `loadTranslations(locale, route)`
  your `load` calls. It is removed in the next major.
- **`I18n` is a type as well as the class.** It is the instance type, as
  `new I18n(config)` builds it before the config's extensions:
  `const i18n: I18n = new I18n(config)` holds for a config whose extensions
  keep the instance, and `(i18n: I18n) => i18n.loadConfig(config)` takes the
  config this package accepts. Its parameters are those of `Config` (the
  payload and the modifiers' props) and then the schema and the locales.
  Like the core's bare type, the bare `I18n` reads no registered schema (its
  schema is `never`, so any key passes); unlike it, it holds an instance of
  the default payload only. Spell the parameters,
  `I18n<Parser.PayloadDefault, Modifier.DefaultProps, TranslationSchema>`,
  where you need them. With TypeScript 5.4 or newer, the declarations
  TypeScript emits for an instance, the `/kit` wiring or a `/utils` helper a
  module exports now name `sveltekit-i18n` rather than the packages beneath
  it, which an app on pnpm can reach, whichever of its entries the program
  imports, also for an instance whose extensions type a member
  by its payload ahead of another extension, such as
  `[markdown({ onReport: null }), stores]`: those name the format's types
  through `FormatParser`, which this package now re-exports from
  parser-curly 3.3.3. extension-html 3.0.3 fails the same shape on its own
  `Layer` type; 3.1.0 exports it, so update extension-html to 3.1.0
  ([#413](https://github.com/sveltekit-i18n/lib/issues/413)). A
  module that imports `I18n` and declares a type of the same name, such as
  `type I18n = InstanceType<typeof I18n>`, now fails with TS2440: rename that
  type, or, where it reads no registered schema and no custom payload,
  delete it. The core's own instance type is `BaseI18n`.
- **A default respects a refusal.** Under [`sveltekit-i18n/kit`](#sveltekit),
  `defaultLocale`, `initLocale`, `fallbackLocale` and the first locale served,
  and on a host `domains` lists the host's first locale, are passed over for a
  visitor who refused them (`Accept-Language: en;q=0`, or the same in what
  `preferredLocale` returns) while the visitor did not refuse every locale the
  pass negotiates against: 3.5 answered with the default whatever the visitor
  refused. A refusal in one of the two also keeps the other's `*` and its
  `defaultLocale` keys from the locale. See [Which locale](#which-locale).
- **`Loader.Route` takes a function.** A loader route may now be a predicate,
  so code that reads the routes of a loader off its types and calls `test` on
  every route that is neither a string nor a `RegExp` no longer compiles: it
  has to handle a function first.
- **The `debug` lines of a missing key read differently.** With a
  `fallbackLocale` that is a locale they no longer name it (`Trying its
  fallback.`); with a map they name the locales it lists. A custom logger that
  matches on the text has to follow.
- **A `fallbackLocale` map needs `@sveltekit-i18n/typegen` 3.2.** 3.1 reads
  the map as a locale, so without an `initLocale` it generates no keys: set
  the plugin's `referenceLocale`, or update typegen to 3.2.
- **`@sveltekit-i18n/typegen` 3.1 reads no `defaultLocale`.** An app that
  moves its `initLocale` there and stays on typegen 3.1 derives the schema
  from its `fallbackLocale`, else from the first locale the config names,
  which may be another one: set `referenceLocale`, or update typegen to 3.2.

3.6 brings in `@sveltekit-i18n/base` 3.5:

- [`defaultLocale`](#defaultlocale), the locale used when the requested one is
  served by nothing, the same with `sveltekit-i18n/kit` and without it. It
  loads nothing. It takes a locale, or a map that selects per requested
  locale (`{ sk: 'cs', '*': 'en' }`).
- [`fallbackLocale`](#fallbacklocale) takes a map that names the fallbacks per
  locale, one locale or an ordered list (`{ sk: ['cs', 'en'], '*': 'en' }`).
  A load then loads the active locale with its own list alone.
  `BaseConfig.FallbackLocale` is a locale or such a map now, so code that
  reads a config's `fallbackLocale` as a string has to tell the two apart.
- [`matchLoaders()`](#matchloadersconfig-locale-route) from
  `sveltekit-i18n/utils`: the loaders a load of a locale on a route runs and
  the params their routes yield, with the `Loader.Match` type it returns.
- [`Matcher`](#exported-types), the type of a value that decides by a string,
  a `RegExp` or a predicate, which `Loader.Route` is built from.
- A predicate in a loader's `routes`, given the route path:
  `routes: [(route) => route.startsWith('/docs')]`.
- [`fallbackLocales(locale?)`](#fallbacklocaleslocale) on the instance: the
  locales a key missing from a locale is read in, for code that reads the
  tables itself.
- `Extension.Documents`, `Extension.DocumentsFactory` and
  `Extension.DocumentsContext`, the types of the
  [detector](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#document-detection) a rich-text extension ships for a
  schema generator.

Deprecated:

- `Loader.RouteMatcher`, the object with a `test` method in `routes`:
  pass a predicate instead. It is removed in the next major.

Released beside it:

- [`@sveltekit-i18n/extension-slate`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-slate) 3.0 is new: a
  `T` component that renders the Slate rich-text documents a catalogue holds,
  Strapi's Blocks field included, with the detector that tells typegen which
  keys hold one.
- [`@sveltekit-i18n/extension-portable-text`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-portable-text),
  [`@sveltekit-i18n/extension-prosemirror`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-prosemirror) and
  [`@sveltekit-i18n/extension-contentful`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-contentful) 3.0 are
  new: the same for Portable Text (Sanity), ProseMirror and Tiptap JSON
  (Storyblok), and Contentful's rich text.
- [`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html) and
  [`@sveltekit-i18n/extension-markdown`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown) 3.1 share
  one `T`: an instance takes both, and the rich-text extensions beside them,
  and `match` says which messages a format renders.
- [`@sveltekit-i18n/extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores) 3.3 passes
  `fallbackLocales` through.
- [`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen) 3.2
  reads a `fallbackLocale` map and `defaultLocale`, and registers the keys a
  detector says hold a document as `SvelteKitI18n.Register['documents']`.

The new extensions and `extension-html` and `extension-markdown` 3.1 need
base 3.5, which this release carries: on `sveltekit-i18n` 3.5, npm refuses
to install them beside its pinned core.

The core's notes:
[base — Upgrading from 3.4](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-34).

---

## Upgrading from 3.4

A 3.4 config loads in 3.5 as it is. Until its options state `pathnames` or
`domains`, [`sveltekit-i18n/kit`](#sveltekit) behaves as it did but for the
spelling of the route it hands the loaders. What to check:

- **Under [`sveltekit-i18n/kit`](#sveltekit), loader `routes` see the pathname
  as SvelteKit routes it.** 3.4 handed them `url.pathname` as the request
  spelled it; 3.5 hands them the pathname SvelteKit routes on, spelled as the
  URL standard spells a path: `/a%62out` is `/about`, `/caf%c3%a9` is
  `/caf%C3%A9` and `/a%7Cb` is `/a|b`. A pattern that spells a pathname any
  other way no longer matches it: see base's
  [`routes`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#routes-optional).
- **Parser reports reach the logger.** 3.4 discarded them unless
  [`parserOptions.onReport`](#parseroptionsonreport) named a channel; 3.5
  writes each to the logger [`log`](#log) configures, at `warn`, as one line.
  `onReport: null` keeps them silent.
- **A [`loadConfig()`](#loadconfigconfig) whose config names no
  `parserOptions` sends reports to the logger.** As in 3.4, it builds the
  parser without the options passed before, `onReport: null` included, while
  the [`log`](#log) options carry over unless it names its own, so reports the
  instance discarded until then reach the logger. Pass the `parserOptions`
  with each `loadConfig()` to keep them.
- **[`loadConfig()`](#loadconfigconfig) without a config keeps the config.**
  3.4 replaced it with a config of the parser alone, so the loaders and the
  locales were gone; 3.5 logs the call and keeps the config the instance has.
  So does `loadConfig(null)`, where 3.4 threw a `TypeError` before it returned
  a promise.
- **`new I18n(null)` builds an instance**, as an absent config does. 3.4
  threw a `TypeError`.
- **[`parserOptions`](#parser-options) are read once, when the parser is
  built** — at construction and at each [`loadConfig()`](#loadconfigconfig)
  that names them. An entry changed in place afterwards, in
  `modifierDefaults` or `customModifiers`, no longer takes effect: pass the
  new options to `loadConfig()` instead.
- **parser-curly 3.3 resolves through `@curly-message/parser` 4.** A custom
  modifier's config read outside that modifier's call answers at most 32 such
  reads at once, the 33rd the empty string; a payload entry that refuses to
  list its keys takes its placeholder's fallback chain; and a placeholder that
  would carry a text past 268 435 440 UTF-16 code units resolves to the empty
  string and reports `output-limit`. It also adds about 3.4 kB, minified and
  gzipped, to a browser bundle.
- **parser-curly 3.3.1 keeps at most 22 MiB of what it read off messages**
  (3.5.1), counted in bytes — room for some 10 000 typical messages — where
  3.3.0 kept at most 1 024 messages and 131 072 characters of them. It adds
  about 0.76 kB, minified and gzipped, to a browser bundle.

3.5 brings in `@sveltekit-i18n/base` 3.4:

- [`pathnames`](#translated-pathnames) in the options of `defineI18n()`, which
  takes what the new `translatePathnames()` of `sveltekit-i18n/kit` returns,
  and `reroute`, `delocalize` and `localizePath` among what it returns — each
  page served at a pathname of its locale, from one route tree.
- [`domains`](#domains) in the options of `defineI18n()`, which takes what the
  new `localeDomains()` of `sveltekit-i18n/kit` returns, and `localizeHref`
  among what it returns — a locale served at a domain of its own.
- The locale `delocalize`, `localizePath` and `localizeHref` take and give,
  and the one `domains` takes, are typed by the locales the config names,
  whatever its [`extensions`](#extensions) make of the instance: `Kit.T` and
  `Kit.Options` take it as a type parameter, and `Kit.LocaleOf` reads the
  locale off an instance.
- `Kit.Pathnames` and `Kit.Domains`, the types of what `translatePathnames()`
  and `localeDomains()` return.
- [`loggerFactory()`](#loggerfactoryoptions) from `sveltekit-i18n/utils`: the
  logger `log` describes, for a report channel of your own.
- **Companion releases.**
  [`extension-markdown`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown)
  3.0 is new: a `T` component that renders the Markdown a message carries —
  `**strong**`, `[links](/docs)`, `` `code` `` — as elements and Svelte
  components, without `{@html}`. An instance takes it or `extension-html`,
  not both.
  [`extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html)
  3.0.3 throws at construction where another extension added the instance's
  `T`, renders a tag a layer unmaps with `null` without reporting it, reads an
  `undefined` entry of the component map as none, so a lower layer's entry
  applies, and checks a URL's scheme in linear time.
  [`parser-fluent`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-fluent)
  3.0 is new: [Fluent](https://projectfluent.org), Mozilla's localization
  system, for an app built on `@sveltekit-i18n/base`.
  [`@sveltekit-i18n/sv`](https://github.com/sveltekit-i18n/sv) 1.0 is new: a
  [Svelte CLI](https://svelte.dev/docs/cli) add-on,
  `npx sv add "@sveltekit-i18n"`, that sets sveltekit-i18n up in a SvelteKit 3
  project — the dependencies, the translations, the `sveltekit-i18n/kit`
  wiring and, if you want them, typed keys and a demo page. Its 1.1 release
  adds `fluent` to its formats, `markdown` to its extensions and `translated`
  routing, which sets up translated pathnames.

The core's notes:
[base — Upgrading from 3.3](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-33),
and the parser's in
[parser-curly's changelog](https://github.com/sveltekit-i18n/parsers/blob/master/parser-curly/CHANGELOG.md#330).

---

## Upgrading from 3.3

A 3.3 config loads in 3.4 as it is. What changes, which 3.4 brings in with
`@sveltekit-i18n/base` 3.3 and `@sveltekit-i18n/parser-curly` 3.2.1:

- **A [`sveltekit-i18n/kit`](#sveltekit) navigation shows its data at
  commit.** In 3.3, every navigation after the first loaded its target warm,
  and the commit then judged the [`cache`](#cache) window and ran a
  `cache: false` loader again, so with such a loader or an elapsed window the
  page showed the previous page's text, or raw keys, until that fetch landed.
  In 3.4 `load` [preloads](#preloadlocale-route) the target, and the commit
  shows what the preload fetched: a `cache: false` loader the preload ran does
  not run again, and one whose fetch the preload only shared is refreshed
  behind what it shows. A preload is a request, a hover's included, so it ends
  the pass a [`hydrate()`](#hydrateenvelope) hand-off held a `cache: false`
  loader back for. On a first page without a snapshot (no server `load`,
  `ssr = false`), the first commit takes the load of `load` as its own, so such
  a loader runs once there too — unless the instance is `loading`, something
  landed in it or invalidated what the page loads in between, or its
  [snapshot](#snapshotoptions) cannot record every loader the page selects:
  one failed soft, has no `id`, or feeds a namespace that holds a literal
  `__proto__` key or that the snapshot leaves out.
- **A hand-wired app should stop activating a preload.** SvelteKit runs the
  universal `load` for a preload too, and the `app.html` that `sv create`
  scaffolds preloads a link's page on hover. The 3.3 docs'
  [SSR recipe](#server-side-rendering) called `loadTranslations()` on every
  pass of that `load`, so hovering a link switched the instance to the route
  of a page the visitor may never open, and to the locale the server answered
  for it. The recipe now activates only on the pass that builds the instance;
  every later pass calls [`preload()`](#preloadlocale-route) and returns its
  token, which the root layout hands to `loadTranslations()` as the navigation
  commits ([step 3](#3-build-the-instance-the-application-renders-with) and
  [step 4](#4-pass-it-down-and-commit-each-navigation)). An app wired from the
  earlier recipe, or a [singleton](#when-a-singleton-is-enough) whose `load`
  calls `loadTranslations()`, should make the same change; [`/kit`](#sveltekit)
  needs none. An instance piped through
  [`extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores) carries `preload()`
  from extension-stores 3.2.
- **A page render builds one instance.** In 3.3, the universal `load` of a
  page render hydrated the server `load`'s snapshot into a second instance, so
  every table was preprocessed twice per request. In 3.4 it takes over the
  instance the server `load` loaded, unless a loader has `cache: false`. A
  wrapper that copies `data.i18n` builds the second instance as before; see
  [Combining with your own code](#combining-with-your-own-code).
- **A call whose data cannot be applied is undone.** In 3.3, when a custom
  [`preprocess`](#preprocess) threw on what a call's load brought, the call
  rejected but the locale it asked for stayed requested, and a call with
  nothing left to fetch threw synchronously. In 3.4 such a call is undone as
  one whose loader threw SvelteKit's control flow, except that its route
  stands, and it never throws synchronously: it returns the rejected promise.
- **Schema-typed calls check fast.** A `t` or `l` call on a key of the schema
  costs the checker about a hundred instantiations at any schema size. A key
  outside it, or a union of many keys, no longer costs time about cubic in the
  keys, so it no longer stalls an editor or `svelte-check` for minutes, nor
  fails as too complex (TS2859). A function typed with `Schema.Key` and
  `Schema.Params`, as a wrapper spells `t` or `l`, and the instance's `t` or
  `l` are now assignable both ways. Which calls typecheck is otherwise
  unchanged.
- **Large catalogues load in linear time:** a locale of 16,000 keys loads in
  milliseconds instead of tens of seconds. On Node and Deno, a table of up to
  about a thousand keys takes longer to list and serialize, and each instance
  holding it retains two to four times the memory; see base's
  [upgrade notes](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-32).
- **A custom [`preprocess`](#preprocess) is called fewer times on a
  re-delivery**: once per rebuilt locale, with the whole table.
- **A namespace holding `NaN` travels in the
  [snapshot](#snapshotoptions)** with its record. In 3.3 the snapshot took it
  for one that had lost a `__proto__` key, warned and left it out.
- **The formatting modifiers keep their `Intl` objects**, which makes them
  several times faster. A `date` placeholder whose layers name no `timeZone`
  goes on showing the zone the host had when its formatter was built; see
  [`modifierDefaults`](#parseroptionsmodifierdefaults).
- **[`sveltekit-i18n/kit`](#sveltekit) takes the params a SvelteKit 3
  matcher parsed** (3.4.1). Up to 3.4.0, `handle` and `load` typed every param
  as a string, so under SvelteKit 3 one matcher that parses a param made
  `handle: Handle = handle`, `sequence(handle)` and a typed wrapper calling
  `load` fail to compile. They now take events of any params, so a member an
  app implements against `Kit.T` reads its event's params as `any` unless it
  annotates the event with the params SvelteKit 3 parses (for `handle`,
  `Kit.RequestEvent<Partial<Record<string, Kit.ParamValue>>>`, since
  `Kit.RequestEvent` alone still reads every param as a string); for
  `preferredLocale`, see [Which locale](#which-locale). A copy of the core
  inside the app root and outside its `node_modules` (a vendored one) no
  longer fails a SvelteKit 3 build as a server-only import.
- **New:** [`preload(locale, route?)`](#preloadlocale-route),
  [`{ preloaded }`](#loadtranslationslocale-route-options) on
  `loadTranslations()` and [`setRoute()`](#setrouteroute-options), and the
  token's type, `Loader.Preloaded`; in 3.4.1, `Kit.ParamValue` and a params
  type parameter on `Kit.Event` and the event types built on it.
- **Companion releases.**
  [`extension-typed-access`](#keys-as-members-of-t) 3.0.0 is new: keys as
  members of `t`, `t.home.title()`. [`extension-html`](#markup-in-a-message)
  3.0 is new: a `T` component that renders the markup a message carries,
  without `{@html}`. [`extension-stores`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores)
  3.2.0 passes `preload()` through and, in a component mounted after the
  stores start following the instance, re-renders a `$t(...)` once per change
  instead of twice. [`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen)
  3.1.0 also registers the keys nested by segment
  ([`tree`](https://github.com/sveltekit-i18n/typegen#what-it-writes)), which
  typed access reads instead of grouping them on every compile, and accepts
  SvelteKit 3.
  [`parser-icu`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-icu) and
  [`parser-mf2`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-mf2) 3.1.0 take a
  `cacheLimit` option; `parser-icu` moves to `intl-messageformat` 12, and its
  `extractParamsFactory` reads a message with the parser that compiles it. It and
  [`parser-i18next`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-i18next) 3.0.4 keep
  their `Intl` formatters, so a date that names no `timeZone` keeps the zone
  the host had when its formatter was built. `extension-html` 3.0.2 renders
  every attribute but `title` without the bidi controls MF2 isolates a
  placeholder with and `Intl` marks a number with, so a link built from one
  keeps its URL.

The core's notes:
[base — Upgrading from 3.2](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-32),
and the parser's in
[parser-curly's changelog](https://github.com/sveltekit-i18n/parsers/blob/master/parser-curly/CHANGELOG.md#321).

## Upgrading from 3.2

A 3.2 config loads in 3.3 as it is. One behaviour of
[`sveltekit-i18n/kit`](#sveltekit) changes, which 3.3 brings in with
`@sveltekit-i18n/base` 3.2:

- **A pass always has a locale when the config serves one.** In 3.2, when
  neither `preferredLocale`, what the visitor's browser asks for, `initLocale`
  nor `fallbackLocale` named a locale the config serves, the pass had none:
  nothing loaded, every `t()` returned `''` and `%lang%` was empty. In 3.3
  negotiation ends with the first locale the config serves — the loaders'
  locales in config order, then the `translations` keys (see
  [Which locale](#which-locale)). Set `initLocale` to choose the locale such a
  visitor gets, rather than leave it to the order of the loaders. Only a config
  that serves no locale still renders without one.

The core's notes:
[base — Upgrading from 3.1](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-31).

## Upgrading from 3.1

A 3.1 config loads in 3.2 as it is. What changes, which 3.2 brings in with
`@sveltekit-i18n/parser-curly` 3.2 and `@sveltekit-i18n/base` 3.1.2:

- **`plural` and `ordinal` join the built-in modifiers.** They select an option
  by the category the locale's plural rules put a number in:
  `{{count:plural; one:item; other:items;}}` (see
  [Message format](#message-format)). A custom modifier registered under
  either name in [`customModifiers`](#parseroptionscustommodifiers) still
  replaces the built-in one.
- **[`extractParamsFactory`](#extractparamsfactory) reports a parameter a
  plural selection reads as `'number'`**, and lists a selection's numeric keys
  in `values`, never its categories, so a schema generated from a catalogue
  that uses them types the count as a number.
- **A seed stays over what a loader delivered before it.** Data added with
  [`addTranslations()`](#addtranslationstranslations),
  [`config.translations`](#translations) or a plain
  [`hydrate()`](#hydrateenvelope) masks what it covers in the deliveries the
  instance already holds, until that loader delivers again. In 3.1, a sibling
  loader delivering again rebuilt the namespace and put the seed back under
  the earlier delivery.

The parser's notes are in
[parser-curly's changelog](https://github.com/sveltekit-i18n/parsers/blob/master/parser-curly/CHANGELOG.md#320).

## Upgrading from 3.0

A 3.0 config loads in 3.1 as it is. What changes:

- **Messages follow version 3 of the Curly Message Format**, which 3.1 brings
  in with `@sveltekit-i18n/parser-curly` 3.1. A payload value is data and is
  never read as syntax, so a catalogue that composed messages through its
  payload (a value holding `{{count}}`), or that doubled backslashes in values,
  renders differently. Set
  [`parserOptions.onSuspectValue`](#parseroptionsonsuspectvalue) while
  migrating: it announces every value version 1 would have read as syntax.
- **`pass-limit` is gone from `Report['code']`**, replaced by `read-limit` and
  `nesting-limit`, so an [`onReport`](#parseroptionsonreport) handler that
  names it stops compiling.
- **Seeds no longer count as loaded.** Data passed to `config.translations` or
  `addTranslations()` records nothing, so the loaders of its namespaces still
  run. A client that applied the server's `snapshot()` with
  `addTranslations()` fetches everything again after hydration — move to
  [`sveltekit-i18n/kit`](#sveltekit), or to
  [`snapshot({ records: true })`](#snapshotoptions) with
  [`hydrate()`](#hydrateenvelope).
- **Each loader is recorded on its own**, so a namespace may be split into
  route-scoped loaders, and **named capture groups in a route `RegExp` are
  route params** — turn a group you only use for grouping into `(?:...)`.
- **SvelteKit's `redirect()` and `error()` below 500**, thrown from a loader,
  reject the load, and the call is undone. Any other throw still fails soft.
- **A loader that returns nothing counts as loaded**; throw to have it retried.
- **The loader `key` is deprecated** in favour of `namespace`, and logs a
  warning once per loader descriptor.
- **New:** [`sveltekit-i18n/kit`](#sveltekit), [`basePath`](#basepath),
  loaders listing several locales and namespaces, route params and
  `cache: false` on a loader ([`loaders`](#loaders)),
  [`loadTranslations(…, { activate: false })`](#loadtranslationslocale-route-options),
  [`loadNamespace()`](#loadnamespacenamespace-locale),
  [`invalidate(locale?, namespace?)`](#invalidatelocale-namespace),
  [`matchLocale()`, `textDirection()` and `resolveLoaders()`](#utilities).

The whole list, with every behaviour change and type change:
[base — Upgrading from 3.0](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#upgrading-from-30),
and the format's move in
[parser-curly's changelog](https://github.com/sveltekit-i18n/parsers/blob/master/parser-curly/CHANGELOG.md#310).

## See Also

### Documentation

- **[Getting Started](./GETTING_STARTED.md)** – Step-by-step tutorial
- **[Architecture Overview](./ARCHITECTURE.md)** – How everything works
- **[Best Practices](./BEST_PRACTICES.md)** – Recommended patterns
- **[Troubleshooting](./TROUBLESHOOTING.md)** – Common issues and solutions
- **[Documentation Index](./INDEX.md)** – Everything in one place

### Related Packages

- **[@sveltekit-i18n/base](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md)** – The core, and the canonical reference for every shared member
- **[@sveltekit-i18n/parser-curly](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly)** – The message parser wired here
- **[Curly Message Format](https://curlymessage.dev)** – The format specification
- **[@sveltekit-i18n/parser-icu](https://github.com/sveltekit-i18n/parsers/tree/master/parser-icu)** – [ICU message format](https://unicode-org.github.io/icu/userguide/format_parse/messages/), for an application built on the core directly
- **[@sveltekit-i18n/parser-mf2](https://github.com/sveltekit-i18n/parsers/tree/master/parser-mf2)** – [Unicode MessageFormat 2](https://unicode.org/reports/tr35/tr35-messageFormat.html), likewise
- **[@sveltekit-i18n/parser-i18next](https://github.com/sveltekit-i18n/parsers/tree/master/parser-i18next)** – The [i18next](https://www.i18next.com) syntax, likewise
- **[@sveltekit-i18n/parser-fluent](https://github.com/sveltekit-i18n/parsers/tree/master/parser-fluent)** – [Fluent](https://projectfluent.org), Mozilla's localization system, likewise
- **[@sveltekit-i18n/extension-stores](https://github.com/sveltekit-i18n/extensions/tree/master/extension-stores)** – The Svelte store surface, as an extension
- **[@sveltekit-i18n/extension-typed-access](https://github.com/sveltekit-i18n/extensions/tree/master/extension-typed-access)** – Keys as members of `t`, typed from the schema
- **[@sveltekit-i18n/extension-html](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html)** – Markup in a message, rendered as elements and Svelte components
- **[@sveltekit-i18n/extension-markdown](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown)** – Markdown in a message, rendered as elements and Svelte components
- **[@sveltekit-i18n/extension-slate](https://github.com/sveltekit-i18n/extensions/tree/master/extension-slate)** – The Slate rich-text documents a catalogue holds, such as Strapi's Blocks fields, rendered the same way
- **[@sveltekit-i18n/extension-portable-text](https://github.com/sveltekit-i18n/extensions/tree/master/extension-portable-text)** – The Portable Text documents Sanity delivers, rendered the same way
- **[@sveltekit-i18n/extension-prosemirror](https://github.com/sveltekit-i18n/extensions/tree/master/extension-prosemirror)** – The ProseMirror documents Tiptap returns and Storyblok delivers, rendered the same way
- **[@sveltekit-i18n/extension-contentful](https://github.com/sveltekit-i18n/extensions/tree/master/extension-contentful)** – The Rich Text documents Contentful delivers, rendered the same way
- **[@sveltekit-i18n/typegen](https://github.com/sveltekit-i18n/typegen)** – Generates the `schema` type from your translations
- **[@sveltekit-i18n/sv](https://github.com/sveltekit-i18n/sv)** – The Svelte CLI add-on that sets sveltekit-i18n up in a SvelteKit project

### Examples

- **[All Examples](../examples)** – Complete list with live demos
