<script>
  import { I18n } from 'sveltekit-i18n';

  import { highlightJson, highlightJsonText } from '#lib/highlight.js';
  import { PREPROCESS_MODES, TRANSLATIONS, parsePayload } from '#lib/playground.js';
  import { get } from '#lib/translations/index.js';
  import Editor from './Editor.svelte';
  import Panel from './Panel.svelte';

  const i18n = get();

  let { code } = $props();

  let mode = $state('full');
  let input = $state(TRANSLATIONS);

  const result = $derived.by(() => {
    const { value, error } = parsePayload(input);

    if (error) return { error };

    const instance = new I18n({ defaultLocale: 'en', preprocess: mode });

    instance.addTranslations({ en: value ?? {} });

    return { html: highlightJson(instance.translations.en ?? {}) };
  });
</script>

<Panel name="preprocess" code={code[mode]}>
  <!-- The modes are config values, so they keep their own spelling. -->
  <div class="flavours" role="group" aria-label={i18n.t('playground.preprocess.mode')}>
    {#each PREPROCESS_MODES as name (name)}
      <button
        type="button"
        class={{ active: mode === name }}
        aria-pressed={mode === name}
        onclick={() => { mode = name; }}
      >
        {name}
      </button>
    {/each}
  </div>

  <div class="fields">
    <label>
      {i18n.t('playground.preprocess.input')}
      <Editor bind:value={input} highlight={highlightJsonText} rows={6} />
    </label>
  </div>

  <p class="label">{i18n.t('playground.output')}</p>

  {#if result.error}
    <output class="bad">{result.error}</output>
  {:else}
    {@html result.html}

    <p class="note">{i18n.t('playground.preprocess.note')}</p>
  {/if}
</Panel>
