import { defineI18n } from 'sveltekit-i18n/kit';

import type { BaseI18n, Extension } from 'sveltekit-i18n';

type Augment<I> = I & { T: (props: { key: string; params?: Parameters<Extract<I, BaseI18n>['t']>[1] }) => string };
type Copied<I> = { T: I extends { T: infer T } ? T : never };

interface WithT extends Extension.Operator {
  output: Augment<this['input']>;
}

interface Copy extends Extension.Operator {
  output: Copied<this['input']>;
}

const withT = ((i: BaseI18n) => i) as unknown as Extension.Generic<WithT>;
const copy = ((i: BaseI18n) => i) as unknown as Extension.Generic<Copy>;

export const { handle, load, use, get } = defineI18n({ translations: { en: { a: 'b' } }, extensions: [withT, copy] });
