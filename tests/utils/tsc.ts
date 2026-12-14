import { execFile } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// The compiler's own entry, run by the runtime running the suite. The
// `node_modules/.bin` shim is an extensionless shell script on Windows, which
// `execFile` cannot spawn at all; Deno runs a script only with permissions.
const TSC = resolve(ROOT, 'node_modules/typescript/bin/tsc');
const RUNTIME_ARGS = 'Deno' in globalThis ? ['run', '-A'] : [];

/** Compiles a program under `tests/types/` and returns what `tsc` reported. */
export const compile = async (project: string, ...args: string[]): Promise<string> => {
  try {
    await run(process.execPath, [...RUNTIME_ARGS, TSC, '-p', resolve(ROOT, project), ...args]);

    return '';
  } catch (failure) {
    const reported = `${(failure as { stdout?: string }).stdout ?? ''}`.trim();

    // `tsc` reports on stdout and exits non-zero. A rejection carrying nothing
    // is the compiler failing to run, and reading that as a clean compile
    // would pass the case silently.
    if (!reported) throw failure;

    return reported;
  }
};
