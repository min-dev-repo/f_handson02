import { parseArgs } from 'node:util';

/** Options accepted by the `wordstat` command. */
interface CliOptions {
  /** File to read. Standard input is used when this is undefined. */
  file: string | undefined;
  /** How many of the most frequent words to print. */
  top: number;
  /** Print usage and exit. */
  help: boolean;
}

/** Result of {@link parseCliArgs}: parsed options, or a message describing bad input. */
export type ParseResult = { ok: true; options: CliOptions } | { ok: false; error: string };

/** Number of frequent words printed when `--top` is not given. */
export const DEFAULT_TOP = 5;

/** Help text printed for `--help` and after argument errors. */
export const USAGE = `Usage: wordstat [--top N] [file]

Print line, word, and character counts plus the N most frequent words (default ${String(DEFAULT_TOP)}).
Reads standard input when no file is given.

Options:
  -t, --top N   Number of frequent words to show (0 hides the list)
  -h, --help    Show this help`;

const NON_NEGATIVE_INTEGER = /^\d+$/;

function parseTop(raw: string | undefined): number | undefined {
  if (raw === undefined) {
    return DEFAULT_TOP;
  }
  return NON_NEGATIVE_INTEGER.test(raw) ? Number(raw) : undefined;
}

/** Parses command-line arguments (without the `node` and script path). Never throws. */
export function parseCliArgs(argv: readonly string[]): ParseResult {
  let parsed;
  try {
    parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      options: {
        top: { type: 'string', short: 't' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  const { values, positionals } = parsed;
  if (positionals.length > 1) {
    return { ok: false, error: 'Expected at most one file argument.' };
  }
  const top = parseTop(values.top);
  if (top === undefined) {
    return {
      ok: false,
      error: `--top must be a non-negative integer, got "${values.top ?? ''}".`,
    };
  }
  return { ok: true, options: { file: positionals[0], top, help: values.help ?? false } };
}
