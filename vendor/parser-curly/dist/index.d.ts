import { Parser as Parser$2, Config as Config$1 } from '@sveltekit-i18n/base';
import { Modifier, Parser as Parser$1 } from '@curly-message/parser';
export { Cst, Modifier, Report, cst } from '@curly-message/parser';

declare namespace Parser {
    /**
     * The options `parser()` takes, handed on to `@curly-message/parser`:
     * `customModifiers`, `modifierDefaults`, `onReport`, `recognizeWrappers` and
     * `onSuspectValue`. `onReport` is required, `null` included: this package
     * writes to no channel of its own, so where a report goes is stated by
     * whoever builds the parser.
     */
    type Options<Key extends string = Modifier.Key, Props = Modifier.DefaultProps> = Omit<Parser$1.Options<Key, Props>, 'onReport'> & {
        onReport: OnReport | null | undefined;
    };
    type OnReport = Parser$1.OnReport;
    /**
     * What a value holds that version 1 of the format would have read as syntax:
     * `placeholder` where it holds `{{`, `escape` where it holds a backslash.
     */
    type SuspectKind = Parser$1.SuspectKind;
    /**
     * A value a placeholder read that version 1 of the format would have read as
     * syntax. It is not a report — the placeholder resolved to exactly the text
     * the payload holds — but a migration aid for a catalogue that composed
     * messages through its payload.
     */
    type Suspect = Parser$1.Suspect;
    type OnSuspectValue = Parser$1.OnSuspectValue;
    type PayloadDefault = Parser$1.PayloadDefault;
    type Payload<T = any, Props = Modifier.DefaultProps> = Parser$1.Payload<T, Props>;
    /**
     * The rest parameters of `t(key, payload?, props?)`: the values the message's
     * placeholders name, then the per-call formatting options keyed by modifier
     * name.
     */
    type Params<P = PayloadDefault, M = Modifier.DefaultProps> = [payload?: Payload<P, M>, props?: Modifier.Props<M>];
    type T<P extends Parser$2.Params = Params> = Parser$2.T<P, string>;
    type Factory = <Payload = {}, Props = {}, Key extends string = Modifier.Key>(options: Options<Key, Props>) => T<Params<Payload & PayloadDefault, Props & Modifier.DefaultProps>>;
    /**
     * The options `extractParamsFactory()` takes: the same ones `parser()` takes,
     * so an extractor is built the way the app builds its parser — a custom
     * modifier registered under a name the format defines changes what a message
     * naming it says about its value. `onReport` is not required here, and
     * neither it nor `modifierDefaults`, `recognizeWrappers` or `onSuspectValue`
     * reaches anything: extraction formats nothing, reports nothing and reads no
     * payload.
     */
    type ExtractOptions<Key extends string = Modifier.Key, Props = Modifier.DefaultProps> = Parser$1.Options<Key, Props>;
    /**
     * Reports the parameters a message names. The build-time half of the parser
     * contract, which is why it is a named export rather than a member of the
     * parser object: a message scanner is of no use while rendering, and a
     * bundle that never reaches it drops it.
     */
    type ExtractParams = Parser$2.ExtractParams;
    type ExtractParamsFactory = <Props = {}, Key extends string = Modifier.Key>(options?: ExtractOptions<Key, Props>) => ExtractParams;
}
/**
 * The base config carrying this parser, typed by the payload the messages
 * expect and by the formatting props a call may pass.
 */
type Config<P = Parser.PayloadDefault, M = Modifier.DefaultProps> = Config$1.T<Parser.Params<P, M>, string>;

/**
 * Builds the extractor the base library's build-time contract describes, from
 * the same options `parser()` takes. The format's own scanner answers it: what
 * a message expects of its payload is fixed when the message is written, so a
 * catalogue is read for its parameters rather than them being discovered at
 * render time.
 */
declare const extractParamsFactory: Parser.ExtractParamsFactory;

declare const parser: Parser.Factory;

export { type Config, Parser, parser as default, extractParamsFactory };
