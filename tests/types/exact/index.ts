import I18n from 'sveltekit-i18n';
import { defineI18n } from 'sveltekit-i18n/kit';

import type { Config, Modifier, Parser } from 'sveltekit-i18n';

declare const parserOptions: Parser.Options;
declare const onReport: Parser.OnReport | undefined;

// The parser's own options are options of this package.
new I18n({ parserOptions });
defineI18n({ parserOptions });

// A channel that may be left out, as an app states one for development only.
new I18n({ parserOptions: { onReport } });
defineI18n({ parserOptions: { onReport } });

type Props = Modifier.DefaultProps & { shout?: { upper: boolean } };
declare const customOptions: Parser.Options<string, Props>;

export const config: Config<Parser.PayloadDefault, Props> = { parserOptions: customOptions };

// @ts-expect-error A channel is a function, `null` or `undefined`.
new I18n({ parserOptions: { onReport: 'warn' } });
