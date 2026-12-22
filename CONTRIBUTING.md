# Contributing to sveltekit-i18n

Thank you for your interest in contributing to `sveltekit-i18n`! We welcome contributions from the community.

## Table of Contents

- [Ecosystem Overview](#ecosystem-overview)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Git Workflow](#git-workflow)
- [Commit Guidelines](#commit-guidelines)
- [Making Changes](#making-changes)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Code Standards](#code-standards)
- [Architecture Overview](#architecture-overview)
- [Related Repositories](#related-repositories)
- [Release Process](#release-process-maintainers-only)
- [Getting Help](#getting-help)

## Ecosystem Overview

The `sveltekit-i18n` ecosystem consists of six separate repositories:

- **[sveltekit-i18n/lib](https://github.com/sveltekit-i18n/lib)** (this repository) – the end-user package `sveltekit-i18n`: the core wired with `@sveltekit-i18n/parser-curly`, re-exporting both surfaces so an application installs one package
- **[@sveltekit-i18n/base](https://github.com/sveltekit-i18n/base)** – the parser-agnostic core: translation state, loading, caching, route matching and preprocessing
- **[@sveltekit-i18n/parsers](https://github.com/sveltekit-i18n/parsers)** – the message parsers, `parser-curly` (the one this package wires), `parser-icu`, `parser-mf2`, `parser-i18next` and `parser-fluent`
- **[@sveltekit-i18n/extensions](https://github.com/sveltekit-i18n/extensions)** – official extensions for the core's `config.extensions` pipe: `extension-stores`, which brings back the Svelte-store surface of v2 (`$t`, `$locale`, `$loading`), `extension-typed-access`, which reads keys as members of `t`, `extension-html`, which renders the markup a message carries as elements and Svelte components, `extension-markdown`, which renders the Markdown a message carries the same way, and `extension-slate`, `extension-portable-text`, `extension-prosemirror` and `extension-contentful`, which render the rich-text documents a CMS delivers the same way
- **[@sveltekit-i18n/typegen](https://github.com/sveltekit-i18n/typegen)** – the Vite plugin that generates the `schema` type from an app's own translations
- **[@sveltekit-i18n/sv](https://github.com/sveltekit-i18n/sv)** – the [Svelte CLI](https://svelte.dev/docs/cli) add-on that sets sveltekit-i18n up in a SvelteKit project: `npx sv add "@sveltekit-i18n"`

This repository is what most users install, and it hosts the **shared issue tracker, documentation and examples for the whole family** – issues for `base`, `parsers`, `extensions`, `typegen` and `sv` are filed here too. Behavioural changes, however, usually belong in the repository that owns the behaviour: this package is thin wiring (see [Architecture Overview](#architecture-overview)).

The **Curly Message Format** – the `{{ … }}` syntax `parser-curly` resolves – is specified outside this organization, at [curlymessage.dev](https://curlymessage.dev). Grammar questions and syntax proposals belong there, not in this tracker.

### Current state

- **`master` is the v3 development line.** Svelte 5 runes, ESM-only, Node 22 / Bun 1.2 / Deno 2 or newer.
- **`2.x` is a frozen snapshot** of the published v2 line and receives critical fixes only.
- A release is planned across the family, leaves first: `base`, then the parsers, the extensions and `typegen`, then `lib`, and `sv` last, which installs the rest. Each package keeps its own version, and none publishes while a package it depends on holds a change it needs that is not yet released.

## Repository Structure

```
lib/
├── .github/
│   ├── ISSUE_TEMPLATE/   # bug report, feature request, documentation
│   └── workflows/        # tests.yml (CI, through base's shared matrix.yml), publish.yml (release), bench.yml + bench-label.yml (benchmark)
├── bench/                # the benchmark, `pnpm run bench`
├── docs/                 # user documentation
│   ├── INDEX.md
│   ├── GETTING_STARTED.md
│   ├── ARCHITECTURE.md
│   ├── README.md         # API reference
│   ├── BEST_PRACTICES.md
│   └── TROUBLESHOOTING.md
├── examples/             # standalone SvelteKit example apps (pnpm workspace)
├── src/
│   ├── index.ts          # entry - the I18n facade that wires the parser into the core
│   ├── curly.ts          # the parser wiring the entry and `/kit` share
│   ├── kit.ts            # the `sveltekit-i18n/kit` subpath
│   ├── types.ts          # this package's `Config` (the core's, minus `parser`)
│   └── utils.ts          # the `sveltekit-i18n/utils` subpath
├── tests/
│   ├── data/             # CONFIG + JSON fixtures
│   └── specs/            # index.spec.ts, kit.spec.ts, exports.spec.ts, types.spec.ts, bench.spec.ts
├── dist/                 # build output, generated (git-ignored)
├── AGENTS.md             # rules for LLM coding assistants (CLAUDE.md imports it)
├── BENCH.md              # the benchmark of the last release, written by publish.yml
├── eslint.config.js      # ESLint 10 flat config
├── tsup.config.js        # build
├── vitest.config.ts      # test runner
├── tsconfig.json
├── package.json
└── pnpm-lock.yaml
```

## Getting Started

### Prerequisites

- **Node.js 22+** (`.nvmrc` pins 22; CI runs the family's matrix, base's reusable `matrix.yml`: the suite on Linux on 22, 24 and 26, on Bun and on Deno and on TypeScript 5.9 and 7 beside the lockfile's 6 (7, without a compiler API, compiles only the registry program and the emitted declarations), and a smoke test on macOS and on Windows on 24, outside pull requests)
- **pnpm 10** – the lockfile is `pnpm-lock.yaml`; npm and yarn are not supported here
- Git

The repository is **ESM-only**. There is no CommonJS build and no CommonJS test setup.

### Setup

```bash
# Clone the repository
git clone https://github.com/sveltekit-i18n/lib.git
cd lib

# Install dependencies (also installs the git hooks via `prepare`)
pnpm install
```

### Development Commands

| Command | Purpose |
|---------|---------|
| `pnpm run dev` | `tsup` build in watch mode |
| `pnpm run build` | build `dist/` with `tsup` (ESM + `.d.ts`) |
| `pnpm test` | the Vitest suite; `pretest` builds and typechecks first |
| `pnpm run typecheck` | `tsc --noEmit` over `src`, `tests` and the root configs, then over `bench` |
| `pnpm run lint` | `eslint --fix .` (also the pre-commit hook, via `simple-git-hooks`) |
| `pnpm run bench` | the benchmark of this tree; `--compare <dir>` measures it against the package checked out and installed at `<dir>` (see [Benchmark](#benchmark)) |

## Git Workflow

We use a **rebase-based workflow** to maintain a linear, clean git history.

### Branch Strategy

- `master` – Stable, production-ready code
- Use descriptive branch names for your work

### Workflow

```bash
# Create a feature branch (use any descriptive name)
git checkout -b my-descriptive-branch-name

# Make changes and commit atomically
git add .
git commit -m "fix: correct the loader match"

# Keep your branch updated (rebase, NOT merge)
git fetch origin
git rebase origin/master

# Push (use force-with-lease after rebase)
git push origin my-descriptive-branch-name --force-with-lease
```

### Important Guidelines

- **Use rebase**, not merge commits
- **Keep linear history** – no merge commits in the history
- **Force-push with `--force-with-lease`** (safer than `--force`)
- Rebase your branch on `master` before creating a PR

## Commit Guidelines

### Atomic Commits

Each commit must be **self-contained and meaningful**:

- ✅ Works independently (can be cherry-picked)
- ✅ Has a single, clear purpose
- ✅ Passes tests on its own
- ✅ Has a descriptive commit message

### Commit Message Format

Commits follow the conventional `type(scope): summary` form – the release workflow generates the release notes from them:

```
type(scope): brief description in imperative mood (max 72 characters)

Optional longer explanation if needed. Explain WHAT and WHY,
not HOW (the code shows how).

Reference related issues if applicable:
Fixes #123
Relates to #456
```

Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`. A breaking change is marked with `!` after the type (`feat!:`).

### Good Commit Examples

```
feat: compose the runes core with parser-curly
fix(config): keep the parser through a reconfiguration
docs: document the extensions pipe
test: cover the re-export surface
chore(deps): bump vitest to 4
```

### Bad Commit Examples

```
WIP
fixes
Update stuff
Changed some files
lots of changes
```

## Making Changes

### Code Changes

- All source code is in `src/` – three small files, because this package is wiring. A change to how translations load, cache or interpolate almost always belongs in [`base`](https://github.com/sveltekit-i18n/base) or [`parsers`](https://github.com/sveltekit-i18n/parsers) instead.
- TypeScript strict mode is enforced
- ESLint runs automatically on commit (pre-commit hook), and in CI without `--fix`
- Keep the parser-less `Config` and the re-export surface intact – both are covered by tests

### Documentation Changes

- User documentation is in `docs/`; the package front page is `README.md`
- All code comments and documentation must be in **English**
- Update the documentation in the **same PR** that invalidates it
- Add examples for new features

If you drive changes with an LLM coding assistant, `AGENTS.md` (imported by `CLAUDE.md`) is the authority for it and takes precedence over the assistant's own memory.

### Adding Examples

- Examples are in `examples/`, each a standalone SvelteKit application with its own toolchain. Each declares a published range of `sveltekit-i18n` (a caret range, never `workspace:*`), so a copied-out directory installs on its own; inside the repository, `linkWorkspacePackages: true` in `pnpm-workspace.yaml` links that range to the workspace package
- Include a README explaining the use case and how it works
- ESLint holds `examples/` to the shared formatting contract alone – untyped, and without the dependency rule, since each example brings its own dependencies

## Testing

### Running Tests

```bash
# Build, typecheck, then run the whole suite
pnpm test

# Narrow the run to matching spec files
pnpm test exports

# Watch mode (build `dist/` first - see below)
pnpm exec vitest

# Typecheck `src`, `tests` and `bench` - how `types.spec.ts` makes its assertions
pnpm run typecheck
```

`pnpm test` runs `pretest` first, which builds and typechecks. Both matter: `tests/specs/exports.spec.ts` reads the **built declarations** in `dist/`, and `tests/specs/types.spec.ts` asserts by compiling. A bare `vitest` run skips that step, so build once before using watch mode.

### What this suite is responsible for

The suite proves **the wiring this package adds** – nothing more:

- **The parser is present without the consumer supplying one.** `new I18n(config)` interpolates out of the box, and the core's `parser` slot is a type error here.
- **`parserOptions` flow through** the constructor and through `loadConfig`, and a reconfiguration that names no parser options keeps the parser.
- **The report channel** writes to the logger `config.log` configures by default, keeps that `log` through a reconfiguration that names none, and routes to `parserOptions.onReport` when the application passes one.
- **The extension pipe** runs the consumer's extensions over a configured instance whose `loadConfig` already carries the parser.
- **The `/kit` wiring** (`tests/specs/kit.spec.ts`) – every instance the core's `defineI18n` builds through this package carries the parser, and the server half runs in the server compile only.
- **The re-export surface** (`tests/specs/exports.spec.ts`) – every name the core publishes must be reachable from here, with the core's `Config` and `Parser` namespaces and its `I18n` type carried as `BaseConfig`, `BaseParser` and `BaseI18n`. A new export in the core fails this test until this package carries it; extend the rename map in that spec rather than letting the surface drift.
- **The typing** (`tests/specs/types.spec.ts`) – the assertion *is* the compilation. Its closures are never invoked; a `@ts-expect-error` that stops being an error fails the run.

It deliberately does **not**:

- re-test the core's behaviour – loading, caching, route matching, preprocessing and reactivity are covered by [`base`'s own suite](https://github.com/sveltekit-i18n/base)
- test the Curly Message Format's grammar – the format's conformance set covers that, inside [`parser-curly`](https://github.com/sveltekit-i18n/parsers/tree/master/parser-curly)

A fix for either of those belongs in that repository, together with its test.

### Writing Tests

- Place tests in `tests/specs/`, test data and fixtures in `tests/data/`
- Use **Vitest** with TypeScript – import `describe`, `it` and `expect` from `vitest`
- Drive behaviour through the public API: `new I18n(config)`, reactive properties, awaited method returns
- A real instance is cheap. Inline `config.translations` need no loader, so there is nothing to await and nothing to mock
- Where a test does need a load, await the method that started it – never a wall-clock sleep. The CI matrix has many legs and timing-based tests flake on the slow ones

The test setup needs `@sveltejs/vite-plugin-svelte` **and** the core inlined (`test.server.deps.inline` in `vitest.config.ts`): the core ships its rune modules uncompiled for the consumer's bundler, and an externalized dependency never reaches the plugin. Every spec runs twice, as the `server` and the `client` project: the core compiled for the server, and compiled for the browser and resolved with the `browser` condition, where `svelte` is the runtime that runs effects.

### Test Structure

```typescript
import { describe, expect, it } from 'vitest';
import { I18n } from '../../src';

describe('parser wiring', () => {
  it('interpolates without the consumer supplying a parser', () => {
    // Arrange - inline translations need no loader, so nothing is awaited
    const i18n = new I18n({
      defaultLocale: 'en',
      translations: { en: { greeting: 'Hello, {{name}}!' } },
    });
    i18n.loadTranslations('en');

    // Act - execute the code
    const greeting = i18n.t('greeting', { name: 'Jarda' });

    // Assert - verify the result
    expect(greeting).toBe('Hello, Jarda!');
  });
});
```

### Benchmark

`pnpm run bench` measures what this package adds to the core and the parser it pins, and `--compare <dir>` measures this tree against the package checked out and installed at `<dir>`:

```bash
git worktree add ../master origin/master
cd ../master && pnpm install --frozen-lockfile --ignore-scripts && cd -
pnpm run bench --compare ../master
```

Each side is built by its own `pnpm run build` and bundled with the core and the parser its own install holds, so a change of a pin is a change measured; the bundler, the Svelte compiler and TypeScript that measure both sides are this tree's. The rows are the parsers this package builds, what a typed construction and a typed `t` cost the checker through its declarations, the browser bundles of `I18n` and of `defineI18n` (whole, and this package's code alone), the time of `t`, construction, `loadConfig` and `defineI18n`, and the heap an instance and a page render leave behind.

The **Bench** workflow runs it on every pull request that changes what it measures and posts the table as a comment (a fork's run gets the job summary only). A count that grew, a time slower by more than 10% with its whole 99.9% interval above zero, a row the branch lacks or a project of the base that failed fails the job, unless the pull request carries the `bench-accepted` label; a size that grew, any other time slower by 5% or more and heap that grew, both beyond noise, are flagged for review. A time and a heap reading show the 99% confidence interval of their change; one that holds zero reads `within noise`, and so does a time whose median moved by less than 3%.

## Pull Request Process

### Before Creating a PR

1. **Rebase on latest master:** `git rebase origin/master`
2. **Run tests:** `pnpm test` (all tests must pass)
3. **Run linter:** `pnpm run lint` (no errors)
4. **Build successfully:** `pnpm run build`
5. **Update documentation** if you changed APIs

### PR Title

- Descriptive and concise
- Use imperative mood: "Add feature" not "Added feature"
- Examples: "Add locale switching support", "Fix memory leak in loader cache"

### PR Description Template

```markdown
## What
Brief description of the changes made.

## Why
Explanation of why this change is needed. Link to related issues.

## How
How you implemented it (if the approach is complex or non-obvious).

## Testing
How you tested the changes. Include test scenarios.

## Checklist
- [ ] Tests pass locally
- [ ] Linter passes
- [ ] Documentation updated (if needed)
- [ ] All commits are atomic and well-described
- [ ] Branch rebased on latest master
```

### Review Process

1. A maintainer will review your PR
2. Feedback may be requested – discussion is encouraged
3. Make requested changes in new commits
4. Once approved, maintainer will merge using rebase

### Updating Your PR

```bash
# Make requested changes
git add .
git commit -m "fix: address review feedback"

# Rebase and clean up commits if needed
git rebase -i origin/master

# Force push with updated commits
git push origin my-branch-name --force-with-lease
```

## Code Standards

### TypeScript

- **Strict mode enabled** – all strict checks enforced
- **Proper type definitions** for all exports
- Use `const` assertions where appropriate
- Leverage TypeScript's inference when possible
- `any` is not banned outright: the core types translation values and loader payloads as `any`, and this package passes them through, so the `no-explicit-any` and `no-unsafe-*` rules are off. Don't reach for it where a real type exists – the async correctness rules (`no-floating-promises`, `no-misused-promises`, `require-await`) stay on.

### ESLint

- **ESLint 10 flat config** (`eslint.config.js`): typescript-eslint type-checked, `@stylistic` for formatting, and `import-x/no-extraneous-dependencies` – the core and `parser-curly` are the only runtime dependencies, so any other bare import reachable from `src/` is a bug
- Formatting contract: 2-space indent, single quotes, semicolons, trailing commas, no trailing whitespace, no double blank lines. Let `pnpm run lint` apply it rather than formatting by hand
- Auto-fixes run on commit (pre-commit hook, installed by `pnpm install` through `simple-git-hooks`)
- Don't disable rules without good reason (and explanation)

### Code Comments

- **English only** – all comments and documentation in English
- Use JSDoc for public APIs
- Explain **WHY**, not WHAT (code shows what)
- Add comments for non-obvious logic

**Example:**

```typescript
// ✅ Good - explains why
// Null prototype: the table is indexed by user-supplied locales, and a plain
// object would resolve a '__proto__' assignment through the setter.
const loadedKeys = Object.create(null);

// ❌ Bad - just describes what code does
// Create an object without a prototype
const loadedKeys = Object.create(null);
```

## Architecture Overview

For developers working on the codebase, here's a brief technical overview.

### Package Structure

This package composes `@sveltekit-i18n/base` with `@sveltekit-i18n/parser-curly` – it does **not** extend a class:

```typescript
// src/index.ts, abridged
import { I18n as Base } from '@sveltekit-i18n/base';
import parser from '@sveltekit-i18n/parser-curly';

// `reportTo(log)` writes each report to a logger `loggerFactory(log)` builds.
// An `onReport` left `undefined` is no channel stated.
const withParser = (config?: Config<any, any> | null, log = config?.log) => {
  const { parserOptions, ...rest } = config ?? {};

  return {
    ...rest,
    parser: parser({
      ...parserOptions,
      onReport: parserOptions?.onReport === undefined ? reportTo(log) : parserOptions.onReport,
    }),
  };
};

// Prepended to the consumer's pipe, so a reconfiguration keeps the parser.
const withCurlyParser = (initial?: Logger.FactoryProps): Extension.T<Base, Base> => (i18n) => {
  const { loadConfig } = i18n;
  let log = initial;

  i18n.loadConfig = (config: Config<any, any>) => {
    // The core refuses a missing config and keeps the one it has.
    if (!config) return loadConfig(config);

    log = config.log ?? log;

    return loadConfig(withParser(config, log));
  };

  return i18n;
};

class I18nCurlyParser {
  constructor(config?: Config<any, any>) {
    return new Base({
      ...withParser(config),
      extensions: [withCurlyParser(config?.log), ...(config?.extensions ?? [])],
    });
  }
}
```

What that means when you change something here:

- **Composition, not inheritance.** The core exports a typed facade rather than the raw class, so there is nothing to subclass. The constructor returns the core's own instance – every member a consumer touches is the core's. Never wrap the instance or re-implement one of its methods.
- **The parser is injected by an extension prepended to the consumer's pipe.** It patches `loadConfig` so a reconfiguration keeps the parser, and it runs first so every later extension copies the patched method. It returns its input, so it contributes nothing to the piped type.
- **`loadConfig` is retyped by intersection, never by an `Omit` rewrite.** The emitted instance type carries `#private` fields; an `Omit`-based rewrite stops being assignable to the core instance and every `Extension.Operator` extension then resolves its input to `never`.
- **Reports go to the instance's logger by default.** `parser-curly` requires `onReport` to be stated, `null` included; this package states a channel that writes each report as one line, at `warn`, to a logger the core's `loggerFactory` builds from `config.log`, and relaxes the key to optional in its own `Config`. Its `log` is the instance's, kept through a `loadConfig` that names none, while the core keeps one logger for all its instances, the last `log` set. An application passes `parserOptions.onReport` to route reports elsewhere, `null` to discard them.
- **`i18n instanceof I18n` does not hold.** The constructor returns the core's instance, and `config.extensions` may replace it again. Documented, not fixed.

### Key Concepts

- **Loaders** – define how and when translations load
- **Routes** – match loaders to specific routes
- **Parser** – handles message interpolation, and nothing else
- **Preprocessing** – transforms translation data after loading
- **Extensions** – a construction-time pipe that can augment or replace the instance surface
- **Runes, not stores** – the instance is one reactive object; the v2 store surface lives in `@sveltekit-i18n/extension-stores`

### For Detailed Architecture

See the [Architecture Documentation](./docs/ARCHITECTURE.md), the [API reference](./docs/README.md), and the [base API documentation](https://github.com/sveltekit-i18n/base/blob/master/docs/README.md) for the members this package re-exports.

## Related Repositories

### Contributing to Other Parts of the Ecosystem

**Core functionality (@sveltekit-i18n/base):**
- Repository: https://github.com/sveltekit-i18n/base
- Contribute here for: translation state, loading and caching, route matching, preprocessing, the extension pipe, typing of the instance

**Parsers (@sveltekit-i18n/parsers):**
- Repository: https://github.com/sveltekit-i18n/parsers
- Contribute here for: `parser-curly`, `parser-icu`, `parser-mf2`, `parser-i18next` and `parser-fluent` – modifier logic, parser options, diagnostics
- The Curly Message Format itself is specified at https://curlymessage.dev – syntax changes start there

**Extensions (@sveltekit-i18n/extensions):**
- Repository: https://github.com/sveltekit-i18n/extensions
- Contribute here for: `extension-stores`, `extension-typed-access`, `extension-html`, `extension-markdown` and other official extensions of the `config.extensions` pipe

**Schema generation (@sveltekit-i18n/typegen):**
- Repository: https://github.com/sveltekit-i18n/typegen
- Contribute here for: the Vite plugin that writes the `schema` type – key derivation, payload extraction, the generated file

**Project setup (@sveltekit-i18n/sv):**
- Repository: https://github.com/sveltekit-i18n/sv
- Contribute here for: the `npx sv add "@sveltekit-i18n"` add-on – its options, the files it creates and how it merges into a project's own hooks, loads and params

Each repository has its own code and CI; issues and discussions for all of them live in [this repository's tracker](https://github.com/sveltekit-i18n/lib/issues).

## Release Process (Maintainers Only)

This section is for maintainers with publish access.

Releases run from CI, not from a maintainer's machine. Trigger the **NPM Publish** workflow (`.github/workflows/publish.yml`) with the version choice – `next`, `patch`, `minor` or `major`. It:

1. runs the full test matrix,
2. bumps the version with `pnpm version` (a `next` bump can only reach the `next` dist-tag; only a released version moves `latest`), runs the [benchmark](#benchmark) and commits its figures as `BENCH.md` with the bump,
3. pushes the release commit and the tag atomically,
4. publishes to npm through trusted publishing (OIDC with provenance – no token), and
5. creates the GitHub release with notes generated from the commit history.

Because the notes are generated, commit messages are the changelog – see [Commit Guidelines](#commit-guidelines).

### Version Alignment

The family released aligned at 3.0.0; since then each package moves on its own version. A release is planned across the family, leaves first: `base`, then `parsers`, `extensions` and `typegen`, then `lib`, which pins `base` and `parser-curly` exactly, and `sv` **last**, which installs the rest. Each publishes once the versions it depends on are on the registry. Follow [Semantic Versioning](https://semver.org/).

## Getting Help

### Questions

- **GitHub Discussions:** https://github.com/sveltekit-i18n/lib/discussions
- **Issues:** https://github.com/sveltekit-i18n/lib/issues

### Bugs and Feature Requests

Open an [issue](https://github.com/sveltekit-i18n/lib/issues/new/choose) and fill in the form. The forms ask for everything a report needs, so this file does not repeat the list – whatever they mark required is required.

The tracker covers the whole family: `lib`, `base`, the parsers, the extensions, typegen and sv. The **Curly Message Format** itself is specified outside this organization, so grammar questions and syntax proposals go to [curlymessage.dev](https://curlymessage.dev).

### Discussions

For general questions, ideas, or showcasing what you've built, use [GitHub Discussions](https://github.com/sveltekit-i18n/lib/discussions).

## Maintainer Opportunity

We're actively looking for maintainers to help with:

- Reviewing pull requests
- Triaging issues
- Maintaining documentation
- Planning future direction

If you're interested:

1. Make consistent, quality contributions
2. Demonstrate understanding of the codebase and architecture
3. Open a [discussion](https://github.com/sveltekit-i18n/lib/discussions) to
   express your interest

---

Thank you for contributing to `sveltekit-i18n`! Your efforts help make internationalization easier for the SvelteKit community. 🌍
