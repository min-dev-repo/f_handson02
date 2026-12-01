#!/usr/bin/env node
import { readFile } from 'node:fs/promises';

import { analyze } from './analyze.js';
import { parseCliArgs, USAGE } from './cli-args.js';
import { formatStats } from './format.js';

async function readInput(file: string | undefined): Promise<string> {
  if (file !== undefined) {
    return readFile(file, 'utf8');
  }
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function main(argv: readonly string[]): Promise<number> {
  const result = parseCliArgs(argv);
  if (!result.ok) {
    process.stderr.write(`wordstat: ${result.error}\n\n${USAGE}\n`);
    return 2;
  }
  if (result.options.help) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  try {
    const text = await readInput(result.options.file);
    process.stdout.write(`${formatStats(analyze(text, result.options.top))}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`wordstat: ${message}\n`);
    return 1;
  }
}

process.exitCode = await main(process.argv.slice(2));
