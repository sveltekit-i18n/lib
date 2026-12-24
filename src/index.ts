import { I18n as Base } from '@sveltekit-i18n/base';

import type { I18n as BaseI18n } from '@sveltekit-i18n/base';

import { withCurlyParser, withParser } from './curly';

import type { Cst, Modifier, Parser, Report } from '@sveltekit-i18n/parser-curly';
import type { Piped } from './curly';
import type { Config } from './types';

export type { Config, Cst, Modifier, Parser, Report };

// The parser contract's build-time halves, which no render reaches:
// `extractParamsFactory` reports the parameters a message names, for a schema
// generator reading a catalogue; `extractSelectorsFactory` the selectors it
// states and their branches, for a checker comparing them with the plural
// categories of a locale; `cst` describes a message's syntax, for an editor
// drawing or checking one. Named exports rather than members of the parser
// object, so a bundle that reaches none of them drops them all.
export { cst, extractParamsFactory, extractSelectorsFactory } from '@sveltekit-i18n/parser-curly';

// The format's own `Parser` namespace, through which a declaration TypeScript
// emits for an instance names the payload types the parser spells as its own.
export type { FormatParser } from '@sveltekit-i18n/parser-curly';

// Everything the core exports, so nothing this package builds on has to be
// installed beside it. `Config` and `Parser` already name this package's own
// types, so the core's namespaces of those names carry a `Base` prefix.
export type { Config as BaseConfig, Parser as BaseParser, Extension, Loader, Logger, Matcher, Schema, Snapshot, Translations } from '@sveltekit-i18n/base';

interface I18nConstructor {
  new <const C extends Config<P, M>, P = Parser.PayloadDefault, M = Modifier.DefaultProps>(
    config?: C,
  ): Piped<C, P, M>;
}

class I18nCurlyParser {
  constructor(config?: Config<any, any>) {
    return new Base({
      ...withParser(config),
      extensions: [withCurlyParser(config?.log), ...(config?.extensions ?? [])],
    });
  }
}

const I18n = I18nCurlyParser as unknown as I18nConstructor;

/**
 * The instance type, as `new I18n(config)` builds it: the core's, with
 * `loadConfig` also taking the parser-less config this package accepts. Its
 * parameters follow `Config`: the payload every message takes and the
 * modifiers' props, then the schema and the locales. An intersection, not an
 * `Omit` rewrite: the core's type carries private fields, so only an
 * intersection stays assignable to it and keeps `Extension.Operator`
 * extensions resolving against it.
 */
type I18n<P = Parser.PayloadDefault, M = Modifier.DefaultProps, TranslationSchema = never, LocaleUnion extends string = string> =
  BaseI18n<Parser.Params<P, M>, string, TranslationSchema, LocaleUnion>
  & { loadConfig: (config: Config<P, M>) => Promise<void> };

// Re-exported, never aliased: a declaration emitted for an instance whose
// extensions spell the core's type names it through this package.
export type { I18n as BaseI18n } from '@sveltekit-i18n/base';
export { I18n };
export default I18n;
