<script lang="ts">
  import Link from '#lib/Link.svelte';
  import { get } from '#lib/translations/index.js';

  const i18n = get();

  let name = $state('<b>Ann</b>');
</script>

<svelte:head>
  <title>{i18n.t('home.title')}</title>
</svelte:head>

<section class="hero">
  <span class="badge">{i18n.t('home.badge')}</span>
  <h1>{i18n.t('home.title')}</h1>
  <p>{i18n.t('home.lead')}</p>
</section>

<section class="panel">
  <h2>{i18n.t('home.document.title')}</h2>
  <label>
    {i18n.t('home.document.label')}
    <input bind:value={name} />
  </label>
  <!-- A document holds blocks, so it renders where blocks may stand: in a
       `div`, never in a `p`. Its payload is checked as `t()`'s is: `name` is
       required here. -->
  <div class="document"><i18n.T key="home.document.article" params={{ name }} components={{ hyperlink: Link }} /></div>
  <p>{i18n.t('home.document.note')}</p>
</section>

<section class="panel">
  <h2>{i18n.t('home.fallback.title')}</h2>
  <div class="document"><i18n.T key="home.fallback.document" /></div>
  <p>{i18n.t('home.fallback.note')}</p>
</section>

<section class="panel">
  <h2>{i18n.t('home.blocked.title')}</h2>
  <div class="document"><i18n.T key="home.blocked.document" /></div>
  <p>{i18n.t('home.blocked.note')}</p>
</section>

<section class="panel">
  <h2>{i18n.t('home.string.title')}</h2>
  <p>{i18n.t('home.string.text')}</p>
</section>

<style>
  /* The shared stylesheet styles the `select`; this page alone has an input. */
  input {
    margin-left: 0.5rem;
    padding: 0.35rem 0.6rem;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--bg);
    color: inherit;
    font: inherit;
  }

  .document > :global(:last-child) {
    margin-bottom: 0;
  }

  /* A list item holds its paragraph, as the format nests it. */
  .document :global(li > p) {
    margin: 0;
  }
</style>
