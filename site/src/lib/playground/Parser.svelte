<script>
  import { I18n } from 'sveltekit-i18n';
  // The documented way to reach another message format is to build on the core
  // directly. It is the same core this package already carries, deduplicated by
  // the exact pin both declare, so the page still holds one copy.
  import { I18n as Core } from '@sveltekit-i18n/base';

  import { LOCALES } from '#lib/docs.js';
  import { highlightCurly, highlightJsonText, highlightPlain } from '#lib/highlight.js';
  import { FLAVOURS, KEY, MESSAGES, PAYLOAD, parsePayload } from '#lib/playground.js';
  import { get } from '#lib/translations/index.js';
  import Editor from './Editor.svelte';
  import Panel from './Panel.svelte';

  const i18n = get();

  let { code } = $props();

  let flavour = $state('curly');
  let message = $state(MESSAGES.curly);
  let payload = $state(PAYLOAD);
  let locale = $state('en');

  // Each alternative brings its own engine and its own drawing, which nothing
  // else on this site needs, so a flavour arrives only once a visitor asks for
  // it.
  const LOADERS = {
    icu: () => import('./flavours/icu.js'),
    mf2: () => import('./flavours/mf2.js'),
    i18next: () => import('./flavours/i18next.js'),
    fluent: () => import('./flavours/fluent.js'),
  };

  let flavours = $state({});

  $effect(() => {
    if (flavour === 'curly' || flavours[flavour]) return;

    LOADERS[flavour]().then((module) => { flavours = { ...flavours, [flavour]: module }; });
  });

  const choose = (next) => {
    flavour = next;
    message = MESSAGES[next];
  };

  // A message is drawn by the reading its own format gives it, and stands as
  // plain text for the moment before that format has arrived.
  const describe = $derived(flavour === 'curly' ? highlightCurly : (flavours[flavour]?.highlight ?? highlightPlain));

  const result = $derived.by(() => {
    const { value, error } = parsePayload(payload);

    if (error) return { error };
    if (flavour !== 'curly' && !flavours[flavour]) return {};

    const reports = [];
    const onReport = (report) => reports.push(report);
    const translations = { [locale]: { [KEY]: message } };

    const instance = flavour === 'curly'
      ? new I18n({ defaultLocale: locale, translations, parserOptions: { onReport } })
      : new Core({ defaultLocale: locale, translations, parser: flavours[flavour].parser({ onReport }) });

    // Seeded data has nothing to fetch, so the load activates the locale before
    // it returns.
    instance.loadTranslations(locale);

    return { text: instance.t(KEY, value), reports };
  });
</script>

<Panel name="parser" code={code[flavour]}>
  <div class="flavours" role="group" aria-label={i18n.t('playground.parser.format')}>
    {#each FLAVOURS as name (name)}
      <button
        type="button"
        class={{ active: flavour === name }}
        aria-pressed={flavour === name}
        onclick={() => choose(name)}
      >
        {i18n.t(`playground.parser.flavour.${name}`)}
      </button>
    {/each}
  </div>

  <div class="fields">
    <label>
      {i18n.t('playground.parser.message')}
      <Editor bind:value={message} highlight={describe} rows={4} />
    </label>

    <label>
      {i18n.t('playground.parser.payload')}
      <Editor bind:value={payload} highlight={highlightJsonText} rows={4} />
    </label>

    <label class="narrow">
      {i18n.t('playground.parser.locale')}
      <select bind:value={locale}>
        {#each LOCALES as name (name)}
          <option value={name}>{name}</option>
        {/each}
      </select>
    </label>
  </div>

  <p class="label">{i18n.t('playground.output')}</p>

  {#if result.error}
    <output class="bad">{result.error}</output>
  {:else}
    <output>{result.text}</output>
  {/if}

  {#if result.reports?.length}
    <ul class="reports">
      {#each result.reports as report, index (index)}
        <li><code>{report.code}</code> {report.message}</li>
      {/each}
    </ul>
  {:else}
    <p class="note">{i18n.t('playground.parser.silent')}</p>
  {/if}
</Panel>
