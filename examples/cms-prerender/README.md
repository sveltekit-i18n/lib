# Translations from a CMS, read at build time

The URLs of [`locale-router-static`](../locale-router-static) — `/en/about`,
`/cs/about`, `/de/about` — on `@sveltejs/adapter-static`, with each namespace
read from a CMS. The loaders call a remote
[`prerender`](https://svelte.dev/docs/kit/remote-functions#prerender) function,
so the build asks the CMS once per locale and namespace and writes each answer
out as a static file. The deployment is the `build/` directory and never
reaches the CMS.

[Run this example in StackBlitz](https://stackblitz.com/github/sveltekit-i18n/lib/tree/master/examples/cms-prerender?startScript=dev&file=src/lib/translations/index.ts) — Node and the dev server boot inside
the browser tab, with nothing installed locally.

## What to look at

| File | Why |
|---|---|
| [`src/lib/translations/messages.remote.ts`](./src/lib/translations/messages.remote.ts) | the `prerender` function and its `inputs`: every locale and namespace, so the build writes a file for each |
| [`src/lib/translations/index.ts`](./src/lib/translations/index.ts) | the loaders, which call it with the locale and namespace they are handed |
| [`src/lib/server/cms/index.ts`](./src/lib/server/cms/index.ts) | stands in for a CMS client; replace it with a request to yours |
| [`vite.config.ts`](./vite.config.ts) | `experimental.remoteFunctions`: remote functions are experimental in SvelteKit 3 |

## How it loads

- **A prerendered page** carries what its loaders delivered in its HTML, and
  hydrates without a request.
- **A client navigation** fetches the file the build wrote under
  `/_app/remote/` for the namespace the next route needs.
- **An argument the build did not write** has no file, and the static host
  answers it with a 404: SvelteKit throws that as an `HttpError`, which
  rejects the load. It is the root layout's load, so no error page sits above
  it, and SvelteKit falls back to loading the whole page from the host: its
  prerendered file, or the host's 404. `inputs` lists
  every locale and namespace the loaders ask for. Nothing at run time calls
  the CMS, as the function leaves `dynamic` off, so the CMS can sit on a
  private network or behind a token only the build holds.

## When the CMS changes

The catalogues stand as they were at the build, so a change shows once the
site is built again. A CMS that sends a webhook on publish can start that
build: through the host's deploy or build hook, or, where GitHub Actions
deploys the site, through a `repository_dispatch` event — see
[A loader that calls a remote `prerender`](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md#a-loader-that-calls-a-remote-prerender).

## Typed keys

`@sveltekit-i18n/typegen` in [`vite.config.ts`](./vite.config.ts) writes
`src/i18n-schema.d.ts` from the config. A remote function cannot run outside a
request, so it reports the `home` and `about` loaders as `loader-skipped` and
types their namespaces open: any key under them is accepted. The keys of
`translations` still narrow.

## Run it

```bash
npm install
npm run dev -- --open
```

`npm run build` writes `build/`; `npm run preview` serves it.
