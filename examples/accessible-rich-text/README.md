# Accessible rich text

The accessibility patterns of a message that carries markup, through
[`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html).
A message names its parts by tags of its own — `<terms>`, `<product>`,
`<hidden>` — and the app maps each tag where it renders: to a native element
with props of its own, or to a Svelte component. Translators control the
sentence; the app controls the elements, the destinations and the attributes.
Svelte creates every element — there is no `{@html}`.

Two pages, on `@sveltejs/adapter-node`, because the locale is negotiated per
request: the `lang` cookie the language switcher writes, then
`Accept-Language`, then `defaultLocale`.

[Run this example in StackBlitz](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/accessible-rich-text?startScript=dev&file=src/lib/translations/index.ts) — Node and the dev server boot inside
the browser tab, with nothing installed locally.

## What to look at

| File | Why |
|---|---|
| [`src/routes/+page.svelte`](./src/routes/+page.svelte) | the component map of each usage: what every tag a message names renders as |
| [`src/lib/translations/home/en.json`](./src/lib/translations/home/en.json) | the messages, with the [Czech](./src/lib/translations/home/cs.json) and [German](./src/lib/translations/home/de.json) ones beside it |
| [`src/lib/ExternalLink.svelte`](./src/lib/ExternalLink.svelte) | a Svelte component a tag renders as, which says in hidden text that the link opens a new tab |
| [`src/routes/+layout.svelte`](./src/routes/+layout.svelte) | the `visually-hidden` class, and a translated `aria-label` on the language switcher |
| [`src/lib/translations/index.ts`](./src/lib/translations/index.ts) | `extensions: [html({ onReport, components: { a: null } })]` in the **config** handed to `defineI18n()` |

## A link where the sentence puts it

```json
"text": "By continuing, you accept the <terms>terms of use</terms> and the <privacy>privacy policy</privacy>."
```

The message carries no address. Each locale puts the links where the
sentence reads best — Czech opens the sentence with the first link, German
names the privacy policy first — and wraps its own words.
The page maps both tags to links to its `/legal` page:

```ts
const links = {
  terms: { component: 'a', props: { href: '/legal#terms' } },
  privacy: { component: 'a', props: { href: '/legal#privacy' } },
};
```

```svelte
<i18n.T key="home.links.text" components={links} />
```

On a tag the extension does not know, a translation may set only `lang`,
`dir`, `title` and `translate`; an `href`, a `class` or an `onclick` there is
dropped and reported to `onReport`.

`<a>` itself is one of the tags the extension maps by default, with the
`href` a translation writes on it. The app owns every destination, so the
config unmaps it:

```ts
html({ onReport, components: { a: null } })
```

A translation's own `<a href="…">` then renders as its text — unmapped with
`null`, so without a report — while the page's entries that render as `'a'`
still link, since an entry is looked up by the tag the message names, never
by the element it renders. A translator cannot send a link somewhere else.

## A name in another language

`<product>Focus Mode</product>` stands in a Czech and in a German sentence.
The app maps the tag to a `span` with `lang="en"`, so a screen reader
pronounces the name as English, and `translate="no"`, so a page translator
leaves it alone:

```ts
const product = { component: 'span', props: { lang: 'en', translate: 'no' } };
```

A translator could write `lang` on a tag too, as the extension allows it on
every tag; the mapping makes it the same for every message and every locale.

## An accessible name and hidden text

- **Visually hidden text.** The rating message is
  `<stars>{{stars}}</stars> <hidden>Rated {{rating}} out of 5</hidden>`, and
  the page draws `stars` (`★★★★☆`) from the same score it passes as
  `rating`, so the two cannot disagree. The app maps `stars` to a `span` with
  `aria-hidden="true"` and `hidden` to a `span` with the `visually-hidden`
  class, so a screen reader reads the sentence and the eye sees the stars.
  The sentence is the translator's, the payload included.
- **A translated `aria-label`.** "Read more" says nothing on its own, so the
  link gets an accessible name of its own: a second message, which the app
  sets with `t()`, since an attribute is text. It starts with the words the
  link shows, so a voice command that says them still finds it:

  ```ts
  const more = $derived({
    more: { component: 'a', props: { href: '/legal#keyboard', 'aria-label': i18n.t('home.names.moreLabel') } },
  });
  ```

  `t()` returns the message with its markup as text, which is what an
  attribute needs. `<T>` is for the places where markup should render.

## A component inside a message

`<guide>WCAG quick reference</guide>` renders as
[`ExternalLink`](./src/lib/ExternalLink.svelte), with the address the app
gives it in `props`, the translated words as `children` and any `lang`,
`dir`, `title` or `translate` the translation set on the tag as the rest of
its props, which it passes to its `<a>`. It opens the link
in a new tab, marks the arrow `aria-hidden`, and says "(opens in a new tab)"
in the active locale, in text only a screen reader reads.

## Who decides what

| | Translators | The app |
|---|---|---|
| the words and their order | yes | |
| which words a tag wraps | yes | |
| what a tag renders as | | yes — the component map |
| where a link goes | | yes — `props.href`, with `a: null` in the config |
| `aria-*`, `class` and other attributes | | yes — `props` |
| `lang`, `dir`, `title`, `translate` | yes | yes — `props` win |

A tag no layer of the map names renders its text alone, and is reported;
`a`, which the config unmaps with `null`, renders its text without a report.

## Run it

```bash
npm install
npm run dev -- --open
```
