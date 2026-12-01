// Blocks files that are too big to review or that belong in Git LFS or a release artifact.
// Line-count limits for source code are enforced separately by ESLint's max-lines rule.
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

import { filesToCheck } from './lib/git-files.mjs';

const MAX_BYTES = 500 * 1024;
const ALLOWED = new Set(['package-lock.json']);

const tooLarge = filesToCheck().filter((file) => {
  const normalized = path.relative(process.cwd(), file).replaceAll('\\', '/');
  return !ALLOWED.has(normalized) && existsSync(file) && statSync(file).size > MAX_BYTES;
});

if (tooLarge.length > 0) {
  console.error(
    `Files larger than ${String(MAX_BYTES / 1024)} KB:\n${tooLarge.join('\n')}\n` +
      'Shrink them, generate them at build time, or track them with Git LFS.',
  );
  process.exit(1);
}
