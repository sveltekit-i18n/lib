import { describe, expect, it } from 'vitest';
import i18n from '../../src';
import { defineI18n, localeDomains, translatePathnames } from '../../src/kit';

import type { I18n as CoreI18n } from '@sveltekit-i18n/base';
import type { BaseI18n, Config, Extension, I18n, Loader, Modifier, Parser, Schema } from '../../src';
import type { Kit } from '../../src/kit';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const TRANSLATIONS = { en: { greeting: 'Hi {{name}}!' }, cs: { greeting: 'Ahoj {{name}}!' } };

// The assertion in this suite IS the compilation: `pnpm test` runs
// `tsc --noEmit` over it first, so a closure that stops typechecking — or a
// `@ts-expect-error` that stops being an error — fails the run. The closures
// are never invoked.
const compiles = (check: () => unknown) => expect(check).toBeInstanceOf(Function);

describe('config typing', () => {
  it('needs no parser', () => {
    compiles(() => new i18n({ initLocale: 'en', translations: TRANSLATIONS }));
  });

  it('takes parser options without stating a report channel', () => {
    compiles(() => new i18n({ parserOptions: { modifierDefaults: { number: { maximumFractionDigits: 2 } } } }));
  });

  it('takes a report channel where the app wants one', () => {
    compiles(() => new i18n({ parserOptions: { onReport: (report) => [report.code, report.message] } }));
  });

  it('types the locales of the URL helpers and the domains by the config, through any extension', () => {
    // A fixed return type erases the instance's locales; the wiring's stay.
    const erase: Extension.T<unknown, { erased: true }> = () => ({ erased: true });

    compiles(() => {
      const { localizePath, localizeHref, delocalize, get } = defineI18n({ translations: TRANSLATIONS, extensions: [erase] }, {
        pathnames: translatePathnames({ '/about': { en: '/about', cs: '/cs/o-nas' } }),
        domains: localeDomains({ 'https://example.cz': 'cs', 'https://example.com': 'en' }),
      });

      type Locale = 'en' | 'cs' | (string & {});

      const erased: true = get().erased;
      const locale: Locale | undefined = delocalize(new URL('https://example.com/cs/o-nas')).locale;
      const typed: [Equal<Parameters<typeof localizePath>[1], Locale | null | undefined>, Equal<Parameters<typeof localizeHref>[1], Locale | null | undefined>] = [true, true];

      return [erased, locale, typed, localizePath, localizeHref];
    });
  });

  it('takes a `required` loader, a boolean alone, and types the error it rejects with', () => {
    const loader = () => Promise.resolve({ greeting: 'Hi!' });

    compiles(() => new i18n({ loaders: [{ locale: 'en', namespace: 'common', required: true, loader }] }));
    // @ts-expect-error `required` is a boolean.
    compiles(() => new i18n({ loaders: [{ locale: 'en', namespace: 'common', required: 'yes', loader }] }));
    compiles((): unknown => {
      const error = {} as Loader.RequiredError;

      return [
        error.name satisfies 'RequiredLoaderError',
        error.locale satisfies string,
        error.namespace satisfies string,
      ];
    });
  });

  it('takes options annotated with or without the config\'s locales', () => {
    compiles(() => {
      const open: Kit.Options = { domains: localeDomains({ 'https://example.cz': 'cs' }) };
      const closed: Kit.Options<'en' | 'cs'> = { domains: localeDomains({ 'https://example.cz': 'cs' }) };

      defineI18n({ translations: TRANSLATIONS }, open);

      return defineI18n({ translations: TRANSLATIONS }, closed);
    });
  });

  it('rejects the core parser slot, which this package fills', () => {
    compiles(() => new i18n({
      // @ts-expect-error - the parser is this package's to supply
      parser: { parse: (value: unknown) => value },
    }));
  });
});

// One payload type for every message is stated through the type arguments;
// per-key payloads come from `config.schema` below.
describe('payload typing', () => {
  type Payload = { name: string };

  const config: Config<Payload> = { initLocale: 'en', translations: TRANSLATIONS };

  it('accepts the keys the stated payload names', () => {
    compiles(() => new i18n<Config<Payload>, Payload>(config).t('greeting', { name: 'Jarda' }));
  });

  it('rejects a typo against the stated payload', () => {
    // @ts-expect-error - `nmae` is not a key of the stated payload
    compiles(() => new i18n<Config<Payload>, Payload>(config).t('greeting', { nmae: 'Jarda' }));
  });
});

describe('schema typing', () => {
  it('narrows keys and payloads', () => {
    compiles(() => {
      const instance = new i18n({
        initLocale: 'en',
        translations: TRANSLATIONS,
        schema: {} as { greeting: { name: string } },
      });

      instance.t('greeting', { name: 'Jarda' });

      // @ts-expect-error - the schema does not carry this key
      instance.t('nosuch');

      // @ts-expect-error - the schema requires `name`
      return instance.t('greeting', {});
    });
  });

  // A helper typed against the instance rather than the config: the schema
  // reads back off this package's instance as it does off the core's.
  it('reads the schema back off an instance', () => {
    compiles(() => {
      const instance = new i18n({ schema: {} as { greeting: { name: string } } });

      const schema: Schema.FromInstance<typeof instance> = { greeting: { name: 'Jarda' } };

      // @ts-expect-error - the schema carries no such key
      const wrong: Schema.FromInstance<typeof instance> = { nosuch: {} };

      return [instance, schema, wrong];
    });
  });
});

describe('locale typing', () => {
  it('completes the locales the config spells without closing the set', () => {
    compiles(async () => {
      const instance = new i18n({ initLocale: 'en', translations: TRANSLATIONS });

      await instance.setLocale('cs');
      // A locale can arrive from a URL or an `Accept-Language` header, so the
      // union is a completion hint rather than a constraint.
      await instance.setLocale('de');

      return instance.locale;
    });
  });
});

describe('the instance type', () => {
  it('is what the constructor builds', () => {
    const build = () => new i18n({ translations: TRANSLATIONS });
    const same: Equal<ReturnType<typeof build>, I18n<Parser.PayloadDefault, Modifier.DefaultProps, never, 'en' | 'cs'>> = true;

    compiles(() => [build, same]);
  });

  it('holds an instance, the config\'s narrowing included, and stays a core instance', () => {
    compiles(() => {
      const instance: I18n = new i18n({ translations: TRANSLATIONS });
      const narrowed: I18n<Parser.PayloadDefault, Modifier.DefaultProps, never, 'en' | 'cs'> = new i18n({ translations: TRANSLATIONS });
      const core: BaseI18n = instance;

      return [narrowed, core];
    });
  });

  it('names the core\'s instance type `BaseI18n`', () => {
    const same: [Equal<BaseI18n, CoreI18n>, Equal<BaseI18n<never, string, { a: never }, 'en'>, CoreI18n<never, string, { a: never }, 'en'>>] = [true, true];

    compiles(() => same);
  });

  it('takes the parser-less config in `loadConfig`', () => {
    const reconfigure = (instance: I18n) => [
      instance.loadConfig({ initLocale: 'en', translations: TRANSLATIONS }),
      instance.loadConfig({ translations: TRANSLATIONS, parserOptions: { onReport: null } }),
    ];

    compiles(() => reconfigure);
  });
});

describe('the retyped `loadConfig`', () => {
  it('takes the parser-less config', () => {
    compiles(() => new i18n().loadConfig({ initLocale: 'en', translations: TRANSLATIONS, parserOptions: {} }));
  });

  it('is still visible through the extension pipe', () => {
    interface WithMark extends Extension.Operator {
      readonly output: this['input'] & { marked: true };
    }

    const withMark: Extension.Generic<WithMark> = (instance) => Object.assign(instance, { marked: true as const });

    compiles(async () => {
      const instance = new i18n({ extensions: [withMark] });

      await instance.loadConfig({ initLocale: 'en', translations: TRANSLATIONS, parserOptions: {} });

      return instance.marked;
    });
  });
});

describe('/kit typing', () => {
  it('hands out this package\'s instance, typed by the config', () => {
    compiles(() => {
      const { get } = defineI18n({ schema: {} as { greeting: { name: string } } });

      get().t('greeting', { name: 'Jarda' });

      // @ts-expect-error - the schema does not carry this key
      return get().t('nosuch');
    });
  });

  it('rejects the core parser slot, which this package fills', () => {
    compiles(() => defineI18n({
      // @ts-expect-error - the parser is this package's to supply
      parser: { parse: (value: unknown) => value },
    }));
  });
});
