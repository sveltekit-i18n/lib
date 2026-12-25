# Multi-page

Several routes, no locale in the URL. `sveltekit-i18n/kit` negotiates the
locale per request: the `lang` cookie the language switcher writes, then
`Accept-Language`, then `defaultLocale`.

Runs on `@sveltejs/adapter-node`, because that negotiation needs a server.

[Run this example in StackBlitz](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/multi-page?startScript=dev&file=src/lib/translations/index.ts) — Node and the dev server boot inside
the browser tab, with nothing installed locally.

## What to look at

| File | Why |
|---|---|
| [`src/lib/translations/index.ts`](./src/lib/translations/index.ts) | exports the **config** (`as const satisfies Config`) and `defineI18n(config, { preferredLocale })` — `handle`, `load`, `use` and `get`, never a module-level instance |
| [`src/hooks.server.ts`](./src/hooks.server.ts) | `export { handle }` fills `%lang%` and `%dir%` |
| [`src/routes/+layout.server.ts`](./src/routes/+layout.server.ts) and [`+layout.ts`](./src/routes/+layout.ts) | the same `export { load }`: one instance per request, handed to the browser as `snapshot({ records: true })` and applied with `hydrate()`, so no loader runs twice |
| [`src/routes/+layout.svelte`](./src/routes/+layout.svelte) | `use(() => data)`, and a switcher that writes the cookie and calls `setLocale()` |
| [`src/routes/+error.svelte`](./src/routes/+error.svelte) | `get()` — the error page has no `load` of its own |
| [`src/routes/about/+page.svelte`](./src/routes/about/+page.svelte) | `fallbackLocales()` and `matchLoaders()` from `sveltekit-i18n/utils`, read out in the page's panel |
| [`vite.config.ts`](./vite.config.ts) | `@sveltekit-i18n/typegen`, which writes `src/i18n-schema.d.ts` on `vite dev` and `vite build`, and its [checks](#checks) of the catalogues |

## Route-scoped loading

`home` and `about` each have their own loader and their own `routes`. Open
`/about` and the `about` loader runs; come back and nothing runs, because a
loader runs once per freshness window and route params. `about` states
`cache: 60_000`, a freshness window of its own: come back to `/about` more
than a minute after it loaded and it runs again, while `home`, under the
config's window, which never ends, does not. `about` matches its
routes with a predicate, `(route) => route === '/about' ||
route.startsWith('/about/')`, so a page added under `/about/` loads it too.
The `/about` panel lists what a load of the active locale on that route runs,
through `matchLoaders(config, locale, route)` from `sveltekit-i18n/utils`,
which reads the config alone and calls no loader, each with the window it
states of its own.

The strings the shell itself needs — navigation, language names, the error page
— are inline in `config.translations`. They have to be: the error page renders
when no route matched, so nothing that sits behind a loader is guaranteed to be
there.

## Fallbacks

Slovak is the fifth locale, and it is translated in part: the `about` lead is
missing from its catalogue. `fallbackLocale: 'en'` reads a key the active
locale lacks in English, and a load of Slovak loads English with it, so the
English lead is there on the first render. The `/about` panel shows the list
`i18n.fallbackLocales()` returns for the active locale: `en` for every locale
but English, which is no fallback of itself. `defaultLocale` still decides
which locale a visitor gets; `fallbackLocale` only supplies missing keys. The
key is missing on purpose, so the [checks](#checks) leave it out.

## Right to left

Arabic is the fourth locale, and it is written right to left. `handle` fills
`dir="%dir%"` in [`src/app.html`](./src/app.html) from the negotiated locale,
so the server-rendered page arrives as `dir="rtl"`, and `use()` sets
`document.documentElement.dir` again whenever the locale changes in the
browser. The direction comes from the locale itself (`textDirection` from
`sveltekit-i18n/utils`), not from a list in the config. What is left to the app
is its CSS: [`src/app.css`](./src/app.css) spells horizontal spacing as logical
properties (`margin-inline-end`), which follow the direction, and isolates
`code` as left to right, so a path such as `/about` keeps its slash in front.
Inside a message, a Latin term that begins or ends in punctuation is wrapped in
U+200E (the left-to-right mark) for the same reason.

Arabic also has six plural forms, and `few` and `many` are chosen by the last
two digits of the number (`103` takes the same form as `3`). The format's
`plural` modifier asks `Intl.PluralRules` for the category, so each message
names the forms its locale uses:
`{{count:plural; zero:…; one:…; two:…; few:…; many:…; other:…;}}`.

## Welsh plurals

Welsh is the sixth locale and holds all six CLDR plural categories:
`zero` (0), `one` (1), `two` (2), `few` (3), `many` (6) and `other` (4, 5,
7 and up). Its catalogue holds only the counter on the home page, and every
other key reads in English, its fallback. The counter renders
[CLDR's own Welsh example](https://cldr.unicode.org/index/cldr-spec/plural-rules),
two plurals of one count in one message: `ci` and `cath`, each mutated after
the numeral by the category of the count, so the pair tells every category
apart — `1 ci, 1 gath`, `2 gi, 2 gath`, `3 chi, 3 cath`, `4 ci, 4 cath` and
`6 chi, 6 chath`. The dogs are an exact number first: `0` writes
`Dim cŵn` ("no dogs"), and `default` holds the plural of every other count,
nested in it. The cats have no override, so a count of 0 reads
`Dim cŵn, 0 cathod`, the cats in `zero`. Step the counter from 0 to 7 to see
each. The categories are CLDR's, so counts above 10 follow CLDR, not the
mutation rules of spoken Welsh compound numerals.

Chrome's `Intl.Collator` lacks Welsh, so the core logs
`[i18n]: 'cy' locale is non-standard.` in the browser console. It is harmless:
plural selection uses `Intl.PluralRules`, which supports `cy`
([lib#158](https://github.com/sveltekit-i18n/lib/issues/158)).

```text
{{count:plural; 0:Dim cŵn; default:{{count:plural; one:{{count}} ci; …;}};}}, {{count:plural; zero:{{count}} cathod; …;}}
```

## Typed keys

The typegen plugin declares `TranslationSchema` from the config's own loaders
and registers it in `SvelteKitI18n.Register`, so the instance needs no cast: a
key that is not in the English catalogue, or a payload its message does not
take, is a type error in every component. The config is
`as const satisfies Config`: `satisfies` checks it, and `as const` keeps its
locales literal, so `setLocale()` and `locale` complete `en`, `cs`, `de`, `ar`,
`sk` and `cy`.
The generated file is reproducible, so it is in `.gitignore`; run
`npm run check:i18n`, `vite dev` or `vite build` once before `npm run check`,
which otherwise sees plain string keys and misses those errors. An editor
already open when the file first appears may keep showing plain strings until
you restart its Svelte and TypeScript language servers.

## Checks

The same plugin compares every catalogue with the English one. In
[`vite.config.ts`](./vite.config.ts), `diagnostics.checks` makes four of its
checks an `error`, so `vite build` fails, while `vite dev` only logs it, on:

- `key-missing`: a key the locale lacks,
- `locale-unchecked`: a locale whose loader failed, so it was not compared,
- `param-mismatch`: a message whose payload differs from the English one,
- `plural-missing`: a plural without a branch for a category its language has.
  It reads the selectors through `extractSelectors`, which `sveltekit-i18n`
  exports from 3.8. Czech and Slovak state `many` for it, the category of
  fractions.

Every other check stays a warning. `diagnostics.ignore` leaves out what is
missing on purpose: `sk:about.lead`, and all of Welsh (`cy:*`), whose plurals
no check then reads either. Delete a key of `home/cs.json`, or its `few`
branch, and the build names it.

`npm run check:i18n` runs `sveltekit-i18n-typegen generate --strict`: it writes
the types and runs the checks without a build, with every warning read as an
error. In CI, run it before `npm run check`.

## Run it

```bash
npm install
npm run dev -- --open
```
