<script lang="ts">
  import type { Snippet } from 'svelte';

  // A link's address arrives as `href`, its text as `children`.
  let { href, children }: { href?: string; children?: Snippet } = $props();

  // The document names the address; whether a link leaves the site in a new
  // tab is the app's call.
  const external = $derived(/^(https?:)?\/\//.test(href ?? ''));
</script>

{#if external}
  <a {href} target="_blank" rel="noopener noreferrer">{@render children?.()} ↗</a>
{:else}
  <a {href}>{@render children?.()}</a>
{/if}
