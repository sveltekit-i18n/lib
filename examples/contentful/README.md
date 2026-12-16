# Contentful

A rich-text document a catalogue holds, rendered as elements. [Contentful](https://www.contentful.com) delivers a rich-text field as a
[Rich Text](https://www.contentful.com/developers/docs/concepts/rich-text/)
document: a tree of nodes down to text nodes.
One extension,
[`@sveltekit-i18n/extension-contentful`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-contentful),
sits in the config handed to `defineI18n()` and adds the `T` component to the
instance `use()` and `get()` hand out: `<i18n.T key="home.document.article" />`
renders the document under that key. Svelte creates every element, from a map
the app controls — there is no `{@html}`.

One page, on `@sveltejs/adapter-node`, because the locale is negotiated per
request: the `lang` cookie the language switcher writes, then
`Accept-Language`, then `defaultLocale`.

[Run this example in StackBlitz](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/contentful?startScript=dev&file=src/lib/translations/index.ts) — Node and the dev server boot inside
the browser tab, with nothing installed locally.

## What to look at

| File | Why |
|---|---|
| [`src/lib/translations/index.ts`](./src/lib/translations/index.ts) | `extensions: [contentful({ onReport })]` and `fallbackLocale` in the **config**, and `defineI18n(config, { preferredLocale })` — `handle`, `load`, `use` and `get`, never a module-level instance |
| [`src/routes/+page.svelte`](./src/routes/+page.svelte) | `<i18n.T>` with a payload and with `components={{ hyperlink: Link }}`, each inside a `div`, and `i18n.t()` where text is needed |
| [`src/lib/Link.svelte`](./src/lib/Link.svelte) | the component a `hyperlink` renders as: its `data.uri` arrives as the `href` prop, its text as `children` |
| [`src/lib/translations/home/en.json`](./src/lib/translations/home/en.json) | the messages and the documents, as the CMS would deliver them |
| [`vite.config.ts`](./vite.config.ts) | `@sveltekit-i18n/typegen` with `documents`, which writes `src/i18n-schema.d.ts` on `vite dev` and `vite build` |

## A document and its text

A document is an object whose `nodeType` is `document`, its nodes nested by
their own `content` down to text nodes whose `value` is a string. Only that text is a message: each piece of it goes through the
instance's parser, so `{{name}}` in the heading is interpolated, and the
payload of `<T>` reaches all of it. What the payload holds renders as text, so
the `<b>Ann</b>` the input starts with renders as those characters.

The fields that give the document its structure — `nodeType`, `data`, `marks`, a hyperlink's `uri` — never reach
the parser.

## Typed keys

`typegen({ documents: [{ from: '@sveltekit-i18n/extension-contentful' }] })` asks
the detector the extension exports which values are documents, and registers
their keys beside the schema: `<i18n.T key params />` takes a document's key,
with the payload of its text, so `params={{ name }}` is required on the
article. `t()` does not take a document's key, which is a type error: a
document is no message. The extension has to be among the app's own
`dependencies` or `devDependencies` for typegen to load its detector.

## Where blocks may stand

A document holds blocks — headings, paragraphs, lists — so the page renders
each inside a `<div>`, never inside a `<p>`, which the browser would close
before the first block, and the page the server renders would not hydrate.

## A document the locale lacks

German holds no document under `home.fallback.document`, so `T` renders the
one `fallbackLocale` holds, whole: a document is never mixed with the text of
another locale. typegen reports the missing key and that it renders from
`'en'`.

## What never renders

A link's `href` renders only with no scheme or with `http:`, `https:`,
`mailto:` or `tel:`, and a reference to an entry, an asset or a resource has no default, and
renders through the app's own component alone, which receives the node's
`data`; with none, its text renders without it. The document with a
`javascript:` link and an `entry-hyperlink` renders the link's text without
its address and the reference's text alone. Each is reported to `onReport` — in the
server's log on a server render, and in the browser's console as the page
hydrates and on every render after. A report is made each time the document
renders, so a channel that counts should deduplicate.

## With other extensions

`contentful(…)` goes before an extension whose output is no instance: with
`[contentful(…), stores]`, `T` is at `instance.T`. Beside `extension-html`,
`extension-markdown` or another rich-text extension at a version that composes
with it, it adds its format to the same `T`, which renders each key that holds
one of its documents as one and every other key with the other formats; at a
version that does not compose, the instance throws as it is built.

## Run it

```bash
npm install
npm run dev -- --open
```
