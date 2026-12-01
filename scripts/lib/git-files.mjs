import { execFileSync } from 'node:child_process';

/**
 * Returns the files to check: the paths passed on the command line (lint-staged passes
 * staged files), or every tracked and untracked-but-not-ignored file in the repository.
 */
export function filesToCheck(argv = process.argv.slice(2)) {
  if (argv.length > 0) {
    return argv;
  }
  const output = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  });
  return output.split('\n').filter((line) => line !== '');
}
