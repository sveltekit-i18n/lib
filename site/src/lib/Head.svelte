<script>
  import { get } from '#lib/translations/index.js';

  const i18n = get();

  let { title, description = i18n.t('site.tagline') } = $props();
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
</svelte:head>
