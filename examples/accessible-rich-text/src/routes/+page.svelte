<script lang="ts">
  import ExternalLink from '#lib/ExternalLink.svelte';
  import { get } from '#lib/translations/index.js';

  const i18n = get();

  // What each tag a message names renders as. The translation decides where
  // a tag stands and which words it wraps; the element, the destination and
  // every attribute below are the app's.
  const links = {
    terms: { component: 'a', props: { href: '/legal#terms' } },
    privacy: { component: 'a', props: { href: '/legal#privacy' } },
  };

  // Pronounced as English, and left alone by a page translator, whatever
  // language the sentence around it is in.
  const product = { component: 'span', props: { lang: 'en', translate: 'no' } };

  // The stars are drawn from the same score the sentence states, so the two
  // cannot disagree.
  const score = 4;
  const stars = '★'.repeat(score) + '☆'.repeat(5 - score);

  const rating = {
    // Read as the text beside them instead.
    stars: { component: 'span', props: { 'aria-hidden': 'true' } },
    hidden: { component: 'span', props: { class: 'visually-hidden' } },
  };

  // The accessible name is text, so it is a translation `t()` returns.
  const more = $derived({
    more: { component: 'a', props: { href: '/legal#keyboard', 'aria-label': i18n.t('home.names.moreLabel') } },
  });

  const guide = { component: ExternalLink, props: { href: 'https://www.w3.org/WAI/WCAG22/quickref/' } };
</script>

<svelte:head>
  <title>{i18n.t('home.title')}</title>
</svelte:head>

<section class="hero">
  <span class="badge">{i18n.t('home.badge')}</span>
  <h1>{i18n.t('home.title')}</h1>
  <p><i18n.T key="home.lead" /></p>
</section>

<section class="panel">
  <h2>{i18n.t('home.links.title')}</h2>
  <p class="example"><i18n.T key="home.links.text" components={links} /></p>
  <p><i18n.T key="home.links.note" /></p>
</section>

<section class="panel">
  <h2>{i18n.t('home.product.title')}</h2>
  <p class="example"><i18n.T key="home.product.text" components={{ product }} /></p>
  <p><i18n.T key="home.product.note" /></p>
</section>

<section class="panel">
  <h2>{i18n.t('home.names.title')}</h2>
  <p class="example"><i18n.T key="home.names.rating" params={{ rating: score, stars }} components={rating} /></p>
  <p class="example"><i18n.T key="home.names.more" components={more} /></p>
  <p><i18n.T key="home.names.note" /></p>
</section>

<section class="panel">
  <h2>{i18n.t('home.component.title')}</h2>
  <p class="example"><i18n.T key="home.component.text" components={{ guide }} /></p>
  <p><i18n.T key="home.component.note" /></p>
</section>

<section class="panel">
  <h2>{i18n.t('home.roles.title')}</h2>
  <ul>
    <li><i18n.T key="home.roles.translators" /></li>
    <li><i18n.T key="home.roles.app" /></li>
  </ul>
  <p><i18n.T key="home.roles.own" /></p>
  <p><i18n.T key="home.roles.raw" /></p>
  <p><code>{i18n.t('home.links.text')}</code></p>
</section>

<style>
  .example {
    font-size: 1.1rem;
  }
</style>
