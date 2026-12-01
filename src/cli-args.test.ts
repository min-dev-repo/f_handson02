import { describe, expect, it } from 'vitest';

import { DEFAULT_TOP, parseCliArgs } from './cli-args.js';

describe('parseCliArgs', () => {
  it('uses stdin and the default limit when no arguments are given', () => {
    expect(parseCliArgs([])).toEqual({
      ok: true,
      options: { file: undefined, top: DEFAULT_TOP, help: false },
    });
  });

  it('reads the file path and --top value', () => {
    expect(parseCliArgs(['--top', '3', 'notes.txt'])).toEqual({
      ok: true,
      options: { file: 'notes.txt', top: 3, help: false },
    });
  });

  it('accepts short flags', () => {
    expect(parseCliArgs(['-t', '0', '-h'])).toEqual({
      ok: true,
      options: { file: undefined, top: 0, help: true },
    });
  });

  it.each(['-1', '1.5', 'abc', ''])('rejects --top %j', (value) => {
    const result = parseCliArgs(['--top', value]);
    expect(result.ok).toBe(false);
  });

  it('rejects more than one file', () => {
    expect(parseCliArgs(['a.txt', 'b.txt'])).toEqual({
      ok: false,
      error: 'Expected at most one file argument.',
    });
  });

  it('reports unknown options instead of throwing', () => {
    const result = parseCliArgs(['--nope']);
    expect(result.ok).toBe(false);
  });
});
