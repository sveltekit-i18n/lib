import { defineConfig } from 'tsup';

export default defineConfig(
  /** @type {() => import('tsup').Options} */
  (options) => ({
    clean: true,
    // Every declaration file brings the root entry into the program, so a
    // declaration emitted for an instance or a wiring names its types through
    // this package even where the app imports a subpath alone: the shared
    // declarations live in a chunk that `exports` does not list.
    dts: { banner: "import './index.js';" },
    format: ['esm'],
    entry: ['src/index.ts', 'src/utils.ts', 'src/kit.ts'],
    minify: !options.watch,
    sourcemap: options.watch,
    splitting: true,
  }),
);
