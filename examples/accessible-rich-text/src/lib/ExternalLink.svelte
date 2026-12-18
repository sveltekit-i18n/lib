<script lang="ts">
  import type { Snippet } from 'svelte';

  import { get } from '#lib/translations/index.js';

  // `href` comes from the app's entry in the component map; a translation may
  // set only `lang`, `dir`, `title` and `translate` on this tag, which arrive
  // in `rest`. The message's text arrives as `children`.
  let { href, children, ...rest }: { href: string; children?: Snippet; [attribute: string]: unknown } = $props();

  const i18n = get();
</script>

<a {...rest} {href} target="_blank" rel="noopener noreferrer">
  {@render children?.()} <span aria-hidden="true">↗</span>
  <span class="visually-hidden">{i18n.t('a11y.newTab')}</span>
</a>
