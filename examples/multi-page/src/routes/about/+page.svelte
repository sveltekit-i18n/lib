<script lang="ts">
  import { page } from '$app/state';

  import { matchLoaders } from 'sveltekit-i18n/utils';

  import { NAMESPACES, config, get } from '#lib/translations/index.js';

  const i18n = get();

  const raw = $derived(i18n.locale ? i18n.rawTranslations[i18n.locale] : undefined);

  // The shell strings sit in `config.translations` under their own flat keys;
  // only the configured namespaces were actually loaded.
  const loaded = $derived(NAMESPACES
    .map(({ namespace }) => namespace)
    .filter((namespace) => Object.hasOwn(raw ?? {}, namespace))
    .join(', '));

  // The locales a key missing here is read in: `fallbackLocale` for the
  // active locale. A locale is no fallback of itself, so English has none.
  const fallbacks = $derived(i18n.fallbackLocales().join(', ') || '–');

  // What a load of this locale on this route runs, read off the config alone:
  // the active locale's loaders and those of its fallbacks, with the freshness
  // window a loader states of its own.
  const loaders = $derived((i18n.locale ? matchLoaders(config, i18n.locale, page.url.pathname) : [])
    .map(({ loader }) => `${loader.locale}/${loader.namespace}${loader.cache === undefined ? '' : ` (cache: ${loader.cache} ms)`}`)
    .join(', '));
</script>

<svelte:head>
  <title>{i18n.t('about.title')}</title>
</svelte:head>

<section class="hero">
  <span class="badge">{i18n.t('about.badge')}</span>
  <h1>{i18n.t('about.title')}</h1>
  <p>{i18n.t('about.lead')}</p>
</section>

<section class="panel">
  <p><strong>{i18n.t('about.facts.locale')}:</strong> <code>{i18n.locale}</code></p>
  <p><strong>{i18n.t('about.facts.fallbacks')}:</strong> <code>{fallbacks}</code></p>
  <p><strong>{i18n.t('about.facts.loaded')}:</strong> <code>{loaded}</code></p>
  <p><strong>{i18n.t('about.facts.loaders')}:</strong> <code>{loaders}</code></p>
  <p><strong>{i18n.t('about.facts.route')}:</strong> <code>{page.url.pathname}</code></p>
</section>
