# Benchmark

What `pnpm run bench` measured on `sveltekit-i18n` 3.8.0, written by the release that published it. A pull request compares its branch with its base in a comment; this file keeps the figures of each release beside its code.

Node v24.24.0, linux x64; times and heap readings are medians of 11 processes, a time each the median of its rounds; a spread leaves out the lowest and the highest quarter of them, rounded down. Sizes include the core and the parser, and leave out `svelte`, which is the app's.
Dependencies: @sveltekit-i18n/base 3.7.0, @sveltekit-i18n/parser-curly 3.4.0.

## Counts

Parsers built and checker instantiations: the same on every machine. A pull request that grows one fails its benchmark job unless it carries the `bench-accepted` label.

| Row | Value |
| --- | ---: |
| parsers built, new I18n | 1 parsers |
| parsers built, loadConfig | 1 parsers |
| parsers built, defineI18n and 100 page renders through its server and universal loads | 1 parsers |
| instantiations, new I18n with a schema (1,000 flat keys) | 4,023 instantiations |
| instantiations, new I18n with a schema (10,000 flat keys) | 40,023 instantiations |
| instantiations, new I18n with a schema (10,000 keys in namespaces) | 160,023 instantiations |
| instantiations, t with a payload (1,000 flat keys) | 106 instantiations |
| instantiations, t without a payload (1,000 flat keys) | 82 instantiations |
| instantiations, l with a payload (1,000 flat keys) | 106 instantiations |
| instantiations, t with a payload (10,000 flat keys) | 106 instantiations |
| instantiations, t without a payload (10,000 flat keys) | 82 instantiations |
| instantiations, l with a payload (10,000 flat keys) | 106 instantiations |
| instantiations, t with a payload (10,000 keys in namespaces) | 106 instantiations |
| instantiations, t without a payload (10,000 keys in namespaces) | 82 instantiations |
| instantiations, l with a payload (10,000 keys in namespaces) | 106 instantiations |

## Sizes

Bytes of a browser bundle: the same on every machine.

| Row | Value |
| --- | ---: |
| browser bundle of I18n from the entry, minified | 68,314 B |
| browser bundle of I18n from the entry, minified and gzipped | 24,670 B |
| browser bundle of defineI18n from /kit, minified | 78,677 B |
| browser bundle of defineI18n from /kit, minified and gzipped | 28,950 B |
| browser bundle of I18n from the entry, this package's code alone, minified | 813 B |
| browser bundle of I18n from the entry, this package's code alone, minified and gzipped | 495 B |
| browser bundle of defineI18n from /kit, this package's code alone, minified | 773 B |
| browser bundle of defineI18n from /kit, this package's code alone, minified and gzipped | 481 B |

## Times

Microseconds, of one machine at one time: compare them only with figures measured beside them.

| Row | Median | Spread |
| --- | ---: | --- |
| t, a hit (10,000 keys) | 0.333 µs | 0.307 µs to 0.35 µs |
| t, a hit with a placeholder (10,000 keys) | 0.457 µs | 0.361 µs to 0.512 µs |
| new I18n, a config of 10 loaders | 19.4 µs | 18.1 µs to 20.4 µs |
| loadConfig, a config of 10 loaders | 7.97 µs | 7.9 µs to 8.15 µs |
| defineI18n, a config of 10 loaders | 0.414 µs | 0.401 µs to 0.697 µs |

## Heap

Bytes of heap retained, read in a process of their own without V8's optimizing compilers: they move by a few bytes from process to process, differ from one Node version to another, and a reading near zero, on either side of it, means nothing retained.

| Row | Median | Spread |
| --- | ---: | --- |
| heap retained per instance built, loaded and dropped, from 1,500 to 4,500 instances | 33 B | 33 B to 33 B |
| heap retained per page render through the server and universal loads, from 1,500 to 4,500 renders | 22 B | 22 B to 22 B |
