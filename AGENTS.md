# AGENTS.md

Behavioral guidelines for LLM coding assistants working on **sveltekit-i18n**
(the `lib` repository). Applies to anything that drives commits, PRs, or file
edits on this repo.

**Precedence:** These repo rules override individual LLM memory or personal
preference. If your own memory conflicts with this file, follow this file.

This repo follows the same working rules as
[`base`'s AGENTS.md](https://github.com/sveltekit-i18n/base/blob/master/AGENTS.md)
(sections 1-14: think before coding, simplicity first, surgical changes,
verify and review cycle with release planning, commit on approval, fixup
hygiene, branch & push discipline, PRs, docs track code, coding conventions,
security posture, English-only artifacts, test rules, terse output, no
emojis). What follows is only what differs here.

Those rules are not in this file, and nothing loads them for you: before any
change, read base's AGENTS.md in full — `../base/AGENTS.md` when `base` is
checked out beside this repository on an up-to-date `master`, otherwise
[the raw file](https://raw.githubusercontent.com/sveltekit-i18n/base/master/AGENTS.md)
— and follow it as fully as the rules below.

---

## The repository

The end-user package `sveltekit-i18n`: it composes
[`@sveltekit-i18n/base`](https://github.com/sveltekit-i18n/base) with
[`@sveltekit-i18n/parser-curly`](https://github.com/sveltekit-i18n/parsers)
and re-exports the core's whole surface along with the parser's build-time
half, so users install a single package. It also hosts the ecosystem's shared
issue tracker, docs, and examples for the whole family
(`base` / `lib` / `parsers` / `extensions` / `typegen` / `sv`).

## Current state: v3 released from `master`

- **`master` is the v3 line.** Stack: pnpm, Vitest, tsup, ESLint 10 flat
  config, ESM-only, Node 22 / Bun 1.2 / Deno 2 or newer, peer `svelte >=5`.
- **`2.x` is a frozen snapshot** of the published v2 line: critical fixes only.
- **The family released aligned at 3.0.0** — `base`, the parsers,
  `extension-stores` and this package — as
  [#214](https://github.com/sveltekit-i18n/lib/issues/214) set out. Each
  package moves on its own from there, so read a version off npm rather than
  off this file. The pins on `base` and `parser-curly` are exact and stay that
  way.
- **3.8 is the stable line.** `README.md` and `docs/` describe it. The site
  deploys from `master` on every push (`site.yml`). The site and the examples
  run the workspace package, so each change of behaviour the core brings lands
  in them with the bump that carries it. The examples' range, `^3.7.0`
  (`^3.8.0` in `multi-page`, which reads `extractSelectorsFactory`), links the
  workspace package.
- **`examples/` is on v3** — standalone applications, each with a real
  adapter and route tree and a shared design, pinning the published package so
  a copied-out directory installs on its own. `.github/workflows/examples.yml`
  builds every one on any change under `examples/**` or `src/**` and asserts on
  the rendered output. They are a reference for how v3 is used, alongside
  `README.md` and `docs/`.
- **This package is released in the order the family's dependency graph
  gives** (base's §4, *Releases*): after `base`, the parsers and the
  extensions, and before `@sveltekit-i18n/typegen`, whose tests install it,
  and `@sveltekit-i18n/sv`, which installs it and goes last. The examples
  and the site are no edge of that graph: they move to a package once it is
  published. Its pins are exact, so every release of `base` or `parser-curly`
  means one of this package: plan them as one release, move the pins and the
  lockfile to the released versions first, and never publish this package
  while either holds an unreleased change or a planned fix. `README.md` is
  the npm page and the site deploys from `master`, so both describe the
  version being published, leave out nothing it or the family brings, and
  each of their links resolves.

## Architecture you must respect

- **Composition, not inheritance.** base v3 exports a typed facade rather than
  the raw class, so there is nothing to subclass. `new I18n(config)` builds the
  curly parser, hands the core a config carrying it, and returns the core's own
  instance — every member a consumer touches is base's. Never wrap the instance
  or re-implement one of its methods.
- **The parser is injected by an extension prepended to the consumer's pipe.**
  It patches `loadConfig` so a reconfiguration keeps the parser, and it is
  prepended so every later extension copies the patched method. It returns its
  input, so it contributes nothing to the piped type and the runtime patch
  cannot drift from the declared one.
- **`/kit` wraps base's `defineI18n`, never re-implements it.** The wrapper
  hands the core's factory a config that carries the parser and leads its
  pipe with the same prepended extension, so every instance the core builds
  per request and per tab interpolates, and a reconfiguration through one keeps
  the parser. The core resolves its server half by the `browser` condition
  from its own `imports` map; this package adds no map of its own, and tsup
  keeps base external so the consumer's bundler does that resolution.
- **Every declaration file imports the root entry** (tsup's `dts.banner`).
  The shared declarations live in a chunk that `exports` does not list, and
  TypeScript names a type through `sveltekit-i18n` only while the root entry
  is in the program, so a program that imports `/kit` or `/utils` alone
  would otherwise emit declarations an app on pnpm cannot resolve.
- **`loadConfig` is retyped by intersection, never by an `Omit` rewrite.** The
  emitted instance type carries `#private`, so an `Omit`-based rewrite stops
  being assignable to the core instance and every `Extension.Operator`
  extension resolves its input to `never`.
- **Reports go to the instance's logger by default.** `parser-curly` requires
  `onReport` to be stated, `null` included; this package states a channel that
  writes each report as one line, at `warn`, to a logger base's
  `loggerFactory` builds from `config.log` — the options the core builds its
  own logger from — and relaxes the key to optional in its own `Config`. The
  logger is built on the first report. Its `log` is the instance's, kept
  through a `loadConfig` that names none, while the core keeps one logger for
  all its instances, the last `log` set: `defineI18n` builds many instances
  from one pipe. A consumer passes `parserOptions.onReport` to route reports
  elsewhere, `null` to discard them; `undefined` is no channel stated.
- **The re-export surface is the point of this package** (#228). Every name
  base publishes is reachable from here — `Config` and `Parser` already name
  this package's own types, so base's namespaces of those names are re-exported
  as `BaseConfig` and `BaseParser`, and `I18n` types this package's instance
  (base's, with the retyped `loadConfig`), so base's instance type is
  `BaseI18n`. A declaration an app emits for an instance must name this
  package, which the app can reach under pnpm, where base may not be:
  `BaseI18n` is therefore a re-export, so a type an extension spells as
  base's reads through this package, while `I18n` is declared here, as the
  intersection, and `Piped` names it directly, since an alias of a module's
  own that the package does not export makes TypeScript spell the type out
  down to base's. From the parser it carries the types and
  the three values no render reaches: `extractParamsFactory`, which a schema
  generator needs beside the instance it types, `extractSelectorsFactory`,
  which a catalogue checker reads a message's branches with, and `cst`, which an editor
  describes a message with. The parser factory stays internal: this package
  fills the slot, so there is nothing to construct.
  `tests/specs/exports.spec.ts` diffs the core's entry, `/utils` and `/kit` and
  the parser's surface, and fails if any of them gains an export this package
  does not carry; extend the rename map (base's `Config` and `Parser`) or the
  excluded names (the parser's `default` and its own `Config`, which this
  package exports for something else) rather than letting the surface drift.
- **`i18n instanceof I18n` does not hold**, and base does not guarantee it
  either whenever `config.extensions` replaces the instance. Documented, not
  fixed.

## Tests

- The suite proves **this package's wiring** — the parser being present without
  the consumer supplying one, `parserOptions` flowing through the constructor
  and through `loadConfig`, the report channel, the extension pipe, the `/kit`
  wiring, the re-export surface and the typing. It does not re-test base's
  behaviour (base's own suite does) and it does not test the Curly Message
  Format's grammar (the format's conformance set does, inside `parser-curly`).
- `tests/specs/types.spec.ts` asserts by compiling: `pretest` runs
  `tsc --noEmit` over it, so a `@ts-expect-error` that stops being an error
  fails the run. Its closures are never invoked.
- A type test that needs a registration in `SvelteKitI18n.Register` goes to
  `tests/types/registry/`, never into `types.spec.ts`: a registration types
  every schema-less instance of the program it is part of. That directory is a
  program of its own, excluded from `typecheck` and ESLint, resolving
  `sveltekit-i18n` to the build by the package's own name;
  `tests/specs/registry.spec.ts` compiles it with `tsc` at
  `skipLibCheck: false`.
- `tests/types/exact/` is a program of its own as well, excluded the same way:
  this package's types under `exactOptionalPropertyTypes`, which
  `tests/specs/exact.spec.ts` compiles against the build.
- `tests/types/declarations/` is an app exporting an instance,
  `tests/types/declarations-kit/` one exporting the `/kit` wiring and
  `tests/types/declarations-utils/` one exporting a `/utils` helper;
  `tests/types/declarations-extensions/` and
  `tests/types/declarations-kit-extensions/` export an instance and the
  `/kit` wiring whose extensions spell the payload again, as
  `[markdown(options), stores]` does. Each imports nothing else of this
  package and is a program of its own, excluded the same way: `tests/specs/declarations.spec.ts` copies each into a directory
  of its own whose `node_modules` links this package alone and checks that
  the emitted declarations name this package's entries alone. `tsc` follows
  the link into this repository, installed with pnpm, as it follows an app's
  link into `.pnpm`, so a declaration naming the core, the parser, the
  parser's own dependency or the shared chunk fails the emit, and one naming
  another entry of this package fails the check.
- Vitest needs `@sveltejs/vite-plugin-svelte` **and** base inlined
  (`test.server.deps.inline`): base ships its rune modules uncompiled for the
  consumer's bundler, and an externalized dependency never reaches the plugin.
  Every spec runs in two projects, as base's do: `server` compiles the rune
  modules for the server, `client` for the browser and resolves with the
  `browser` condition, which also picks the browser half of base's `#kit-*`
  imports.

## Benchmark

`pnpm run bench` measures this tree, and `pnpm run bench --compare <dir>`
measures it against the package checked out and installed at `<dir>`, as
`bench.yml` does on every pull request that touches what it measures, against
its base. It reads rows as base's benchmark does (base's §4): a project of the
branch that fails fails the job; a count that grew, a time slower by more than
10% with its whole 99.9% interval above zero, a row of the base the
branch lacks or a project of the base that failed fails it unless the pull
request carries the `bench-accepted` label (`bench-label.yml` re-runs the job
when the label changes); and a size that grew, any other time slower by 5% or
more and heap that grew, both beyond noise, are flagged for review.
`tests/specs/bench.spec.ts` pins that reading (`bench/compare.ts`, a copy of
base's, byte for byte), and
`publish.yml` writes `BENCH.md` into the release commit.

- **It measures what this package adds, never the core or the grammar
  again** — base's and the parsers' benchmarks do. The rows are the parsers
  the package builds, what its declarations cost the checker, the browser
  bundles of its entry and `/kit`, the time of `t`, construction, `loadConfig`
  and `defineI18n`, and the heap an instance and a page render through
  `defineI18n`'s loads leave behind.
- **Each side is its own build on its own install; the instruments are this
  tree's.** `run.ts` builds each tree with its own `pnpm run build` and bundles
  its `dist/` with the core and the parser its install holds, so a bump of a
  pin is a change measured. esbuild, the Svelte that compiles and runs the
  core's rune modules (which the core ships uncompiled) and TypeScript are
  this tree's, so the base needs no `bench/` and a change of an instrument
  moves both sides alike.
- **Counts:** the parsers `new I18n`, `loadConfig`, and `defineI18n` with its
  page renders build, through a bundle whose parser module counts them; and
  the instantiations of a typed construction and of a typed `t` and `l`,
  through the tree's `dist/` declarations, on a probe built as base's bench
  probe is; a block at its end, which nothing measures, proves the schemas
  still narrow.
- **Sizes:** the browser bundles of `I18n` and `defineI18n`, minified and
  gzipped, `svelte` left out, whole and this package's code alone. The entry
  re-exports `cst`, `extractParamsFactory` and `extractSelectorsFactory`, so
  its bundle must come out as it does with all three stubbed out, but for the names esbuild picks: it names a
  symbol by every symbol it saw, the ones it then dropped included.
- **Heap** is read as the difference between two points of one curve, under
  `--expose-gc --max-opt=0 --no-flush-bytecode`: V8 drops the bytecode of code
  that ran once, before the curve, at a collection no row can foresee.
- **A project that waits fails by a deadline** (`within`), each project
  process by a timeout, and the jobs carry a `timeout-minutes`.

## Comments

If you need a paragraph-long comment to justify why the workaround is OK,
the code is wrong — fix the code.
