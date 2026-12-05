[![npm version](https://badge.fury.io/js/@sveltekit-i18n%2Fparser-curly.svg)](https://badge.fury.io/js/@sveltekit-i18n%2Fparser-curly) [![Tests](https://github.com/sveltekit-i18n/parsers/actions/workflows/tests-parser-curly.yml/badge.svg)](https://github.com/sveltekit-i18n/parsers/actions/workflows/tests-parser-curly.yml)

# @sveltekit-i18n/parser-curly

The [Curly Message Format](https://curlymessage.dev) for [@sveltekit-i18n/base](https://github.com/sveltekit-i18n/base): placeholders, defaults, modifiers, comparisons and plural selection written in double curly braces. Every message is resolved by [`@curly-message/parser`](https://github.com/curly-message/parsers), the format's reference implementation and this package's only dependency; the package itself unpacks the base library's calling convention and requires the diagnostics channel to be stated. This README is a practical guide to the syntax — the full grammar and the resolution rules are in the specification.

## Installation

```bash
npm install @sveltekit-i18n/parser-curly
# bun add @sveltekit-i18n/parser-curly
# deno add npm:@sveltekit-i18n/parser-curly
```

This parser is included by default in [sveltekit-i18n](https://github.com/sveltekit-i18n/lib).

**Requirements:** Node.js 22, Bun 1.2 or Deno 2, or newer. Version 3 is ESM-only and expects [`@sveltekit-i18n/base`](https://github.com/sveltekit-i18n/base) v3 as a peer dependency. The examples use base 3.1's loader spelling — `namespace`, and one descriptor listing several locales; on base 3.0 write `key` and one descriptor per locale, whose loader names its own file, since 3.0 passes it no `namespace`: `{ locale: 'en', key: 'common', loader: async () => (await import('./en/common.json')).default }`.

## Usage

### With @sveltekit-i18n/base

```javascript
import { I18n } from '@sveltekit-i18n/base';
import parser from '@sveltekit-i18n/parser-curly';

export const config = {
  parser: parser({
    // Where diagnostics go; `null` discards them.
    onReport: console.warn,
  }),
  loaders: [
    {
      locale: ['en', 'cs'],
      namespace: 'common',
      loader: async ({ locale, namespace }) => (await import(`./${locale}/${namespace}.json`)).default,
    },
  ],
};

export const i18n = new I18n(config);
```

### With sveltekit-i18n

```javascript
import { I18n } from 'sveltekit-i18n';

export const config = {
  // parser-curly is already included
  loaders: [/* ... */],
};

export const i18n = new I18n(config);
```

### In a SvelteKit app

A SvelteKit app wires its config through the `/kit` subpath, new in 3.1, rather than through an instance of its own: `defineI18n(config, { preferredLocale })` returns `handle` for `hooks.server.js`, one `load` for both root layout files, `use()` for the root layout and `get()` for every component below it. The server builds an instance per request, so no visitor sees another visitor's locale. `sveltekit-i18n` users import it from `sveltekit-i18n/kit`, which fills the parser in; a base app imports it from `@sveltekit-i18n/base/kit` and hands it the config above. The core's [SvelteKit guide](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#sveltekit) walks through the setup.

However the instance is built, `i18n.t(key, payload?, props?)` takes the values the placeholders name and the per-call formatting options; the examples below use it.

## Syntax

A placeholder names a payload key and may carry a modifier, options and a default: `{{key:modifier; optionKey:value; default:fallback;}}`. Whitespace around the key, the modifier name, the option keys and the option values is not significant, so `{{value}}`, `{{ value }}` and `{{ value; }}` are the same placeholder.

### Placeholders

```json
{
  "greeting": "Hello, {{name}}!",
  "message": "You have {{count}} new messages."
}
```

```javascript
i18n.t('greeting', { name: 'Alice' })
// → "Hello, Alice!"

i18n.t('message', { count: 5 })
// → "You have 5 new messages."
```

Every value reaches the output as text: a plain object or an array becomes JSON, anything else becomes what `String()` makes of it.

```javascript
i18n.t('greeting', { name: { first: 'Ann' } })
// → "Hello, {"first":"Ann"}!"

i18n.t('greeting', { name: ['Ann', 'Bob'] })
// → "Hello, ["Ann","Bob"]!"
```

### Default Values

```json
{
  "welcome": "Welcome, {{name; default:Guest;}}!"
}
```

```javascript
i18n.t('welcome', { name: 'Bob' })
// → "Welcome, Bob!"

i18n.t('welcome', {})
// → "Welcome, Guest!"

i18n.t('welcome', { default: 'Anonymous' })
// → "Welcome, Anonymous!"
```

`default` is a reserved payload key: the fallback for every placeholder in the message whose value is absent, and `{{default}}` reads it. A placeholder with no value takes the first of these that yields text — the entry's own `default` (see [Payload](#payload)), the payload's `default`, the inline `default:`, the empty string — so the payload's `default` outranks the inline one. Only an absent value falls back: `0`, `false` and the empty string are values. The chain belongs to the placeholder, not to the message: a key naming no message is nothing to resolve and yields the empty string, and what a missing translation renders as is [`fallbackValue`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#fallbackvalue), which base answers before this parser is called.

### Modifiers

A modifier follows the key after a colon. The formatting modifiers delegate to `Intl` and read their options from the props argument, keyed by the modifier's name — `{ date: { dateStyle: 'full' } }`:

| Modifier | Reads the value as | Options |
| --- | --- | --- |
| `number` | a number | `Intl.NumberFormat` options; at most two fraction digits unless a layer names `maximumFractionDigits`, or a `minimumFractionDigits` above two widens that default |
| `date` | milliseconds since the epoch, or text `Date` parses | `Intl.DateTimeFormat` options |
| `ago` | a signed millisecond delta from now, negative for the past | `Intl.RelativeTimeFormat` options, plus `format`: a unit from `second` to `year`, or `auto` |
| `currency` | a number, multiplied by `ratio` (default `1`) | `Intl.NumberFormat` options in the currency style; `currency` names the code |

```json
{
  "price": "Total: {{amount:number;}}",
  "published": "Published: {{date:date;}}",
  "time": "Time: {{timestamp:date;}}",
  "updated": "Updated {{time:ago;}}",
  "posted": "Posted {{timestamp:ago;}}",
  "cost": "Cost: {{amount:currency;}}"
}
```

```javascript
i18n.t('price', { amount: 1234.56 })
// → "Total: 1,234.56" (locale-dependent)

i18n.t('price', { amount: 1234.56 }, { number: { maximumFractionDigits: 1 } })
// → "Total: 1,234.6"

i18n.t('published', { date: new Date(2024, 0, 1) }, { date: { dateStyle: 'full' } })
// → "Published: Monday, January 1, 2024"

i18n.t('time', { timestamp: new Date(2024, 0, 1, 10, 30) }, { date: { timeStyle: 'short' } })
// → "Time: 10:30 AM"

i18n.t('updated', { time: -3600000 })
// → "Updated 1 hour ago"

i18n.t('posted', { timestamp: -86400000 })
// → "Posted yesterday"

i18n.t('posted', { timestamp: -172800000 }, { ago: { format: 'hour' } })
// → "Posted 48 hours ago"

i18n.t('cost', { amount: 99.99 }, { currency: { currency: 'USD' } })
// → "Cost: $99.99"

i18n.t('cost', { amount: 1999 }, { currency: { currency: 'USD', ratio: 0.01 } })
// → "Cost: $19.99"
```

A value the modifier cannot read — text that is not a number, an empty string, a `Date` object under `number` — takes the fallback and is reported as `failed-modifier`; so does a `currency` placeholder with no currency code or an `ago` whose `format` names no unit. Nothing raises. A `Date` object does work under `date`, to the second, because it reaches the modifier as its `toString` text; pass a timestamp or an ISO string where a placeholder wants one. With no locale — none passed, or the empty string — a formatting modifier or a [plural selection](#plural-selection) resolves to the empty string rather than to the fallback and reports `missing-locale`.

The formatting modifiers keep an `Intl` object the host's own constructor built, and a later request that spells the same locale and options the same way reuses it. A kept object shows what the host showed when it was built: wherever no layer — `modifierDefaults`, the call's props, a wrapper's props — names a `timeZone`, a host that changes its zone while running goes on showing a kept request's dates in the old zone, while a request first built after the change shows the new one. Naming a `timeZone` in any layer, `modifierDefaults` included, avoids that. Which requests are kept, and for how long, is set out in [the reference implementation's README](https://github.com/curly-message/parsers/blob/js-v4.0.0/js/README.md?plain=1#L81-L95).

### Comparisons

`eq`, `ne`, `lt`, `lte`, `gt` and `gte` select among the options: the first option whose key satisfies the comparison against the value is the result, and none selected takes the fallback. `eq` and `ne` compare as text, case-insensitively; `lt` and `gt` compare numerically, considering the options in ascending or descending key order; `lte` and `gte` try equality first. A placeholder with options and no modifier compares with `eq`.

```json
{
  "status": "{{state; active:Online; inactive:Offline; default:Unknown;}}",
  "stock": "{{count:gt; 0:In stock ({{count}}); default:Out of stock;}}",
  "age": "{{age:gte; 18:Adult; default:Minor;}}",
  "temp": "{{degrees:lt; 0:Freezing; default:Above freezing;}}",
  "health": "{{state:ne; ok:Problem; default:Fine;}}"
}
```

```javascript
i18n.t('status', { state: 'active' })   // → "Online"
i18n.t('status', { state: 'pending' })  // → "Unknown"
i18n.t('stock', { count: 5 })           // → "In stock (5)"
i18n.t('stock', { count: 0 })           // → "Out of stock"
i18n.t('age', { age: 25 })              // → "Adult"
i18n.t('temp', { degrees: -5 })         // → "Freezing"
i18n.t('health', { state: 'error' })    // → "Problem"
i18n.t('health', {})                    // → "Fine"
```

An absent value never reaches a comparison — it takes the fallback under every modifier, `ne` included. An option written as `key` alone stands for its own key; `key:` declares the empty string. An option value runs to the next unescaped semicolon, so `link:http://example.com` keeps its colons. A comparison or a plural selection with no options (`{{v:eq; default:D}}`) takes the fallback and reports `missing-options`; a placeholder naming a modifier nobody registered takes the fallback and reports `unknown-modifier` — it is never run as `eq`.

### Plural Selection

`plural` and `ordinal` select an option by the category the locale's plural rules put a number in — `Intl.PluralRules`, cardinal and ordinal. The categories are CLDR's `zero`, `one`, `two`, `few`, `many` and `other`, and each locale uses its own subset: in Russian 1, 21 and 101 are `one`, which a comparison cannot express.

```json
{
  "items": "You have {{count}} {{count:plural; one:item; other:items;}}.",
  "inbox": "{{count:plural; 0:No messages; one:{{count}} message; other:{{count}} messages;}}",
  "files": "{{count}} {{count:plural; one:файл; few:файла; many:файлов; other:файла;}}",
  "place": "{{n}}{{n:ordinal; one:st; two:nd; few:rd; other:th;}}"
}
```

```javascript
i18n.t('items', { count: 1 })   // → "You have 1 item."
i18n.t('items', { count: 5 })   // → "You have 5 items."
i18n.t('inbox', { count: 0 })   // → "No messages"
i18n.t('inbox', { count: 21 })  // → "21 messages"
i18n.t('files', { count: 21 })  // → "21 файл" (in ru)
i18n.t('files', { count: 5 })   // → "5 файлов" (in ru)
i18n.t('place', { n: 22 })      // → "22nd"
```

A numeric key matches the value exactly and wins over a category, as `0:` does above. A category the placeholder writes no option for takes the fallback — no option catches it as ICU's `other` does — so a message writes every category its locale uses. How `default` and the rest of the fallback chain answer, which props each modifier reads, and why `plural` follows the digits `number` shows are set out in [the reference implementation's README](https://github.com/curly-message/parsers/tree/js-v4.0.0/js#plural-selection).

### Nested Placeholders

```json
{
  "notification": "You have {{count:gt; 0:{{count}} new {{count; 1:message; default:messages;}}!; default:no messages.;}}"
}
```

```javascript
i18n.t('notification', { count: 1 })
// → "You have 1 new message!"

i18n.t('notification', { count: 5 })
// → "You have 5 new messages!"

i18n.t('notification', { count: 0 })
// → "You have no messages."
```

An option value is the one position where a placeholder holds another, and only the selected option's is resolved: over `{ count: 0 }` the comparison selects nothing, so no payload entry is read for the inner placeholders and no report they would have made is made. What a placeholder resolves to is nested in nothing — a value is data, so no payload reaches a branch the message did not select for it. How deep a message writes placeholders inside one another is what the [limits](#limits) bound.

### Escaping

A backslash cancels the structural meaning of the character after it: `:`, `;`, `{`, `}`, whitespace and the backslash itself. Before any other character the backslash is text, so a regular expression or a Windows path survives as typed. In a JSON catalogue each backslash is written twice (`"\\{\\{"`).

| Message | Result |
| --- | --- |
| `Braces are written \{\{ like this \}\}` | `Braces are written {{ like this }}` |
| `Ratio\: 3\:1\;` | `Ratio: 3:1;` |
| `Hello, {{first\ name}}!` | reads the payload key `first name` |
| `{{count; 1:one\ ; default:none}}` | keeps the trailing space the trimming would take |
| `C:\\temp` | `C:\temp` |
| `\d+` | `\d+` |
| `\{{v}}` | `{{v}}`, text whatever the payload carries |

Escape sequences are removed from the message and from nothing else: a payload value is data, so its backslashes and its braces reach the output as they stand and a value holding `\d+` renders `\d+`. A placeholder is written on one line — `{{` and `}}` with a line terminator between them are text — and `{{}}` is a placeholder naming no key, which resolves to the fallback.

Markup is text to the format: `Read <a href="/docs">the docs</a>` reaches the output as written, which is what [`@sveltekit-i18n/extension-html`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-html#parsers) renders as elements. Inside an option value a `;` still ends the option, an entity's included: write `&amp\;` there (`"&amp\\;"` in JSON). Markdown is text as well, for [`@sveltekit-i18n/extension-markdown`](https://github.com/sveltekit-i18n/extensions/tree/master/extension-markdown#parsers) to render, but for a backslash before whitespace or a backslash, which is an escape here: write a backslash break as `\\` before the line ending (`"line\\\\\nnext"` in JSON).

## Payload

A payload entry may be a wrapper instead of the value: a plain object owning at least one of `value`, `default` and `props` and nothing else. Its `default` is tried before the payload's, and its `props` are the topmost formatting layer.

```javascript
i18n.t('price', { amount: { value: 1234.56, props: { number: { maximumFractionDigits: 1 } } } })
// → "Total: 1,234.6"

i18n.t('greeting', { name: { default: 'stranger' } })
// → "Hello, stranger!"
```

An entry owning any other key is data, wrapper-shaped or not: `{ value: 1, unit: 'kg' }` becomes JSON. Every entry is read as an own enumerable property — nothing on a prototype resolves.

A value is data throughout: no escape sequence is removed from it and no placeholder is found in it, so it reaches the output as it was passed. Where the payload carries data the caller did not write, pass `recognizeWrappers: false` — an entry of that shape would otherwise reconfigure every modifier its placeholder reaches without spelling any syntax at all.

## Options

```javascript
import parser from '@sveltekit-i18n/parser-curly';

const config = {
  parser: parser({
    // The bottom formatting layer, keyed by modifier name. The props a call
    // passes and a wrapper's own props layer over it, property by property.
    modifierDefaults: {
      number: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      date: { dateStyle: 'medium' },
      ago: { numeric: 'auto' },
      currency: { currency: 'USD' },
    },
    // Modifiers by name, over the built-in ones.
    customModifiers: {},
    // Where diagnostics go. Required: a function, or `null` to state that
    // reports go nowhere.
    onReport: (report) => { /* ... */ },
    // Whether a wrapper-shaped payload entry configures its value. On unless
    // stated; `false` where the payload carries data the caller did not write.
    recognizeWrappers: true,
    // A migration aid: where a value holding what version 1 of the format read
    // as syntax is announced. Nothing is looked for while this is unset.
    onSuspectValue: null,
  }),
};
```

The formatting layers compose per property, so a layer overrides only what it names:

```
modifierDefaults  { number: { maximumFractionDigits: 4, useGrouping: false } }
call props        { number: { useGrouping: true } }
wrapper props     { number: { maximumFractionDigits: 1 } }
effective         { maximumFractionDigits: 1, useGrouping: true }  →  "1,234.6"
```

`parser()` reads these options once, when it is called, and the parser it returns resolves with what it read then. An entry assigned, deleted or replaced afterwards changes nothing, and neither does a modifier added to `customModifiers`, replaced in it or removed from it, or a default changed inside `modifierDefaults`; a getter among them runs when the parser is built, and never again. A parser configured otherwise is a new `parser()`. An entry of the options that refuses to be read is absent, and every call reports it as `unserializable-value`; a default that refuses is absent too, and is reported by each placeholder that reads its name. [The reference implementation's README](https://github.com/curly-message/parsers/blob/js-v4.0.0/js/README.md?plain=1#L180-L207) sets out what is read and when.

### Custom Modifiers

A modifier is a function of `{ value, options, defaultValue, props, locale }`: the value as text, the options as `[{ key, value }]` in source order, the fallback chain behind `defaultValue` (resolved when read), the props composed under the modifier's own name (an empty object where nothing is configured) and the locale. What it returns becomes text. A modifier that returns nothing leaves the placeholder to its fallback, and so does one that throws, which is reported as `failed-modifier`. An absent value takes the fallback before any modifier runs. A modifier registered under a built-in name replaces it.

```javascript
const config = {
  parser: parser({
    customModifiers: {
      // Absolute value equality
      eqAbs: ({ value, options, defaultValue }) =>
        options.find(({ key }) => Math.abs(+key) === Math.abs(+value))?.value ?? defaultValue,

      // Uppercase transform
      upper: ({ value }) => value.toUpperCase(),

      // Truncate text; `props` is what the call passes under `truncate`
      truncate: ({ value, props }) => {
        const maxLength = props.maxLength ?? 50;

        return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
      },
    },
  }),
};
```

```json
{
  "score": "{{value:eqAbs; 10:Perfect score!; default:Not quite.;}}",
  "title": "{{text:upper;}}",
  "description": "{{text:truncate;}}"
}
```

```javascript
i18n.t('score', { value: -10 })
// → "Perfect score!"

i18n.t('title', { text: 'hello world' })
// → "HELLO WORLD"

i18n.t('description', { text: 'This text is far too long to display' }, { truncate: { maxLength: 20 } })
// → "This text is far too..."
```

### Reports

The format prescribes no diagnostics channel, and neither does this package: `@curly-message/parser` writes nowhere by itself, and `parser()` adds no writer of its own. `onReport` is therefore a required option — a function, or `null` to state that reports go nowhere — so that silence is a decision, never an omission. A host with a logger routes reports to it:

```javascript
parser({ onReport: (report) => logger.warn(report.message, report) })
```

A `Report` carries:

| Field | Meaning |
| --- | --- |
| `code` | `unknown-modifier`, `failed-modifier`, `missing-options`, `unserializable-value`, `missing-locale`, `output-limit`, `read-limit` or `nesting-limit` |
| `origin` | who fixes it: `message` (the message as written), `payload` (what the call passed) or `limit` (a bound this parser set) |
| `message` | a self-contained English sentence carrying nothing from the payload |
| `id` | the message's id, where the call passed one; base passes the translation key |
| `limit` | the limit reached, for the three limit reports |
| `text` | the excerpt: the placeholder that named the trouble, or the message as it was passed where the read that refused is of the call's own structure — message text throughout and never a payload value, cut to 120 code units and escaped as the body of a JSON string is, U+2028 and U+2029 included, so it can be written anywhere |

A report never raises: the placeholder takes its fallback (the empty string for `missing-locale`) and the rest of the message resolves.

## Limits

Three budgets bound a resolution. **Output** is what the output carries: 100 000 UTF-16 code units, and a placeholder whose result would carry it past that resolves to the empty string and reports `output-limit`, leaving the next placeholder to resolve. **Read** is what the payload is read for: 100 000 code units as well, spent by every character a placeholder takes from the payload whether or not any of it reaches the output, reported as `read-limit`. **Nesting** is how deep a message writes placeholders inside one another: the outermost is level 1, and one deeper than 8 levels is not resolved at all, taking its fallback chain and reporting `nesting-limit`. A fourth bound holds the conversion that feeds them — 100 000 nodes per value, and at most 536 870 888 code units written by one serialization, past which the value is read as missing and reported as `unserializable-value`. A message's own text is the caller's and always reaches the output; what these bound is what the payload and the nesting add to it.

A text is held to 268 435 440 UTF-16 code units on every runtime, the longest string a 32-bit V8 holds. A placeholder whose result would carry the output past that beside the message's own text resolves to the empty string and reports `output-limit` naming 268 435 440, and `eq`, `ne`, `lte` and `gte` treat a key or a value whose lower case would be longer as equal to nothing. `parse` throws nothing past it: a custom modifier that reads such a value gets a `RangeError`, which its placeholder reports as `failed-modifier` unless the modifier catches it. [The reference implementation's README](https://github.com/curly-message/parsers/blob/js-v4.0.0/js/README.md?plain=1#L333-L372) sets out the rest.

A custom modifier that keeps its config, and code that reads an option's `value` or the `defaultValue` from it anywhere but beneath that modifier's own call, are bounded as well: at most 32 such reads produce their text at once, and the 33rd answers the empty string and reports nothing. Once `parse` has returned, a kept config answers what a read during the call produced, or the empty string, and resolves nothing; a modifier that wants an option later copies it while it is called. [The reference implementation's README](https://github.com/curly-message/parsers/blob/js-v4.0.0/js/README.md?plain=1#L387-L428) sets out which reads count.

A parser keeps what it read off a message once it has resolved the text twice — at most 1 024 messages and 131 072 characters of them, none longer than 8 192 — so a message resolved again from the third time on is not read again while it stays among them. A parser resolving more messages than that in turn keeps none of them long enough, reads each on every call and pays a little more per call than it did before it kept any. Plain text, holding neither `{{` nor a backslash, is never read. The payload, the props and the locale are read on every call, the options once, when the parser is built (see [Options](#options)), and each call reports as the first one did.

The specification's conformance set, `@curly-message/conformance`, runs against this package's public API in its tests, at every level the format defines (Core, Intl, Extensions), and the tree cases against `cst`.

## TypeScript

```typescript
import { I18n } from '@sveltekit-i18n/base';
import parser from '@sveltekit-i18n/parser-curly';
import type { Config, Modifier, Report } from '@sveltekit-i18n/parser-curly';

type Payload = { applicationName: string };
type Props = { truncate?: { maxLength?: number } };

const truncate: Modifier.T<{ maxLength?: number }> = ({ value, props }) =>
  value.length > (props.maxLength ?? 50) ? `${value.slice(0, props.maxLength ?? 50)}...` : value;

const config: Config<Payload, Props> = {
  parser: parser({
    customModifiers: { truncate },
    onReport: (report: Report) => { console.warn(report.message); },
  }),
  loaders: [/* ... */],
};

const i18n = new I18n(config);

i18n.t('common.welcome', { applicationName: 'My app' }, { truncate: { maxLength: 20 } })
// → ok

i18n.t('common.welcome', { aplicationName: 'My app' })
// → type error: typo caught
```

`Config<Payload, Props>` types the payload and the props `i18n.t` accepts; left bare, `Config` accepts any payload key and the built-in modifiers' props. A custom modifier types its own props through `Modifier.T<OwnProps>`. The factory's type arguments check the parser options the same way: with `Props` spelled as the second, `parser<Payload, Props>({ ... })`, a `modifierDefaults` entry for a custom modifier is checked; a modifier written inline reads typed `props` once the modifier names are spelled as the third argument too, `parser<Payload, Props, 'truncate'>({ ... })`. `Parser` holds the option and parameter types (`Parser.Options`, `Parser.OnReport`, `Parser.Params`, `Parser.Payload`) and the migration aid's (`Parser.OnSuspectValue`, `Parser.Suspect`, `Parser.SuspectKind`), `Modifier` the modifier and wrapper types (`Modifier.T`, `Modifier.Wrapper`, `Modifier.Props`), `Cst` the [tree](#describing-a-message) node types, and `Report` is the report.

`onSuspectValue` receives a `Parser.Suspect` for every value a placeholder read that version 1 of the format would have read as syntax: `found`, the `Parser.SuspectKind`s the value holds (`placeholder` where it holds `{{`, `escape` where it holds a backslash); `placeholder`, the placeholder that read it, as the message spells it; `id`, the message's id, where the call passed one; and `text`, the value. Both are truncated and escaped the way a report's `text` is. Unlike a report's `text`, that is payload text, so a host writing it somewhere writes what its payload holds.

## Extracting Parameters

What a message expects of its payload is fixed when the message is written, so a catalogue can be read for its parameters instead of them being discovered at render time. `extractParamsFactory` is the build-time half of the base parser contract, a named export beside the default one: a message scanner is of no use while rendering, so the package declares `sideEffects: false` and a bundle that never reaches it drops it.

```typescript
import { extractParamsFactory } from '@sveltekit-i18n/parser-curly';

const extractParams = extractParamsFactory();

extractParams('You have {{count:number;}} {{count; 1:message; default:messages;}}.');
// → [{ name: 'count', kind: 'number', values: ['1'], optional: true }]
```

Each parameter is reported once, in the order the message first names it, and says what every placeholder naming it says together. `name` is the payload key, already unescaped and arbitrary text rather than an identifier, so whatever writes it down quotes it. `kind` is what the modifiers narrow the value to; every value reaches a modifier as text, so a modifier reading it as text narrows nothing and the parameter accepts `unknown`.

| Modifier | `kind` |
| --- | --- |
| none, `eq`, `ne` | `'unknown'` |
| `lt`, `gt` | `'number'` |
| `lte`, `gte` | `['number', 'string']` — the equality leg selects on text before the numeric one is reached |
| `number`, `currency` | `'number'` |
| `ago` | `'number'` — a signed millisecond delta relative to now, not a point in time |
| `date` | `['date', 'string']` — milliseconds since the epoch, and failing that text the host reads as a date |
| `plural`, `ordinal` | `'number'` — `ordinal` takes an integer, which the kinds have no word for |

A parameter several placeholders name accepts what all of them say together, and `unknown` is the top of that lattice rather than a member of it: it is what a parameter accepts while nothing has narrowed it, and it drops out the moment something does. So `{{count}}` alone reports `unknown`, and the example above — where a second placeholder formats the same key with `number` — reports `'number'` rather than `['unknown', 'number']`.

`values` lists the option keys of an `eq` selection, which is the one comparison whose keys are values of the parameter: `ne`'s are what the value must differ from, and an inequality's are thresholds it is ordered against. A plural selection lists its keys that are numbers — of `ordinal`'s, the integers — which are values the parameter takes; its categories (`one`, `few`, …) are not. It is a hint and never a closed set — a value none of them matches takes the fallback chain rather than failing.

`optional` reports what the message says rather than what resolution tolerates. Every placeholder renders without its value, an absent one taking the fallback chain, so a placeholder declaring an inline `default` is the message saying the value may be missing, and one declaring none is the message saying it is expected.

Build the extractor from the same options `parser()` is built from: a custom modifier registered under a name the format defines changes what a message naming it says about its value. `onReport` is not required here, and neither it nor `modifierDefaults`, `recognizeWrappers` or `onSuspectValue` reaches anything — extraction formats nothing, reports nothing and reads no payload.

Only the text of a message is scanned. A translation leaf that is not text names no parameters rather than throwing, and a placeholder a payload value carries is not one the message itself names — a value is data, so nothing reads it as source. A placeholder the message writes inside another is named beside the one holding it, in the order the message writes them.

This is what types `t` and `l` by key and payload: [`@sveltekit-i18n/typegen`](https://github.com/sveltekit-i18n/typegen), a Vite plugin, runs the config the module it is pointed at exports as `config`, reads every message through the extractor and writes the schema, which it registers for every config that states no [`schema`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#schema) of its own, so on base 3.1 there is nothing to wire ([an older core](https://github.com/sveltekit-i18n/typegen#3-nothing-to-wire-on-a-31-core) takes a cast). `sveltekit-i18n` re-exports this extractor, so its users name that package; a base app names this one:

```javascript
// vite.config.js, with sveltekit-i18n
typegen({ config: 'src/lib/i18n.js', extractParams: { from: 'sveltekit-i18n' } })

// vite.config.js, with @sveltekit-i18n/base
typegen({ config: 'src/lib/i18n.js', extractParams: { from: '@sveltekit-i18n/parser-curly' } })
```

The plugin hands `extractParams.options` to the factory as JSON, so no function reaches the extractor. `customModifiers` — the one option extraction reads — cannot be passed that way, and a custom modifier registered under a built-in name that changes the `kind` a parameter is reported with is not reflected: the schema types the parameter by the built-in modifier.

## Describing a Message

`cst` describes a message as the parts it is written from: where its placeholders are, what each is made of, and where every escape sequence falls. It is the format's own describer, a named export for the same reason `extractParamsFactory` is one — resolution never calls it, so a bundle that never reaches it drops it.

```typescript
import { cst } from '@sveltekit-i18n/parser-curly';

cst('Hello, {{name; default:Guest;}}!');
// → { type: 'message', start: 0, end: 32, nodes: [
//     { type: 'text', start: 0, end: 7 },
//     { type: 'placeholder', start: 7, end: 31, nodes: [/* ... */] },
//     { type: 'text', start: 31, end: 32 },
//   ] }
```

The tree is concrete: every node carries its `[start, end)` span in UTF-16 code units, the leaves come in the order the message writes them, and concatenating them spells the message back — which is what an editor, a linter or a syntax highlighter needs. The placeholders are the ones resolution finds, because the same scan finds them: one written in an option value is described there, and a construct the grammar derives nothing from is text. A name — a key, a modifier name, an option key — carries `name`, the span unescaped, beside `nodes`, how the message spells it; an escape carries `cancels`, which of its two readings the backslash takes.

It reads no options: a name is a name whether or not a modifier answers to it, so nothing a host registers changes the text. The node types are the `Cst` namespace (`Cst.Message`, `Cst.Placeholder`, `Cst.Node`, ...).

## Comparison with Other Parsers

### vs. ICU Message Format

**parser-curly:**
```json
{
  "items": "You have {{count}} {{count:plural; one:item; other:items;}}."
}
```

**ICU:**
```json
{
  "items": "You have {count} {count, plural, one {item} other {items}}."
}
```

- `parser-curly` has simpler syntax
- both select plural forms by the locale's CLDR categories; ICU's `other` catches every category a message does not write, while in `parser-curly` such a category takes the fallback, so a message for a locale writes the categories it uses
- ICU also has `offset` and the `#` shorthand
- `parser-curly` has one dependency, the format's reference implementation, and no others
- ICU is an industry standard

Choose `parser-curly` for simplicity, ICU for standards compliance.

## More Resources

- [sveltekit-i18n.github.io](https://sveltekit-i18n.github.io) – The documentation site, with a live playground
- [All Parsers](https://github.com/sveltekit-i18n/parsers) – Parser overview
- [Curly Message Format](https://curlymessage.dev) – The specification
- [Examples](https://github.com/sveltekit-i18n/lib/tree/master/examples) – Working examples
- [Changelog](https://github.com/sveltekit-i18n/parsers/blob/master/parser-curly/CHANGELOG.md) – Version history

## Issues

If you're facing issues with this parser, create a ticket [here](https://github.com/sveltekit-i18n/lib/issues).

## Sponsor

You can support the maintenance of this package through
[GitHub Sponsors](https://github.com/sponsors/sveltekit-i18n).

## License

MIT
