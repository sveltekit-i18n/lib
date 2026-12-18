<script lang="ts">
  import { get } from '#lib/translations/index.js';

  const i18n = get();
</script>

<svelte:head>
  <title>{i18n.t('legal.title')}</title>
</svelte:head>

<section class="hero">
  <h1>{i18n.t('legal.title')}</h1>
</section>

<!-- The targets the links of the home page's messages point at. -->
<section class="panel" id="terms">
  <h2>{i18n.t('legal.terms.title')}</h2>
  <p>{i18n.t('legal.terms.text')}</p>
</section>

<section class="panel" id="privacy">
  <h2>{i18n.t('legal.privacy.title')}</h2>
  <p>{i18n.t('legal.privacy.text')}</p>
</section>

<section class="panel" id="keyboard">
  <h2>{i18n.t('legal.keyboard.title')}</h2>
  <p>{i18n.t('legal.keyboard.text')}</p>
</section>
