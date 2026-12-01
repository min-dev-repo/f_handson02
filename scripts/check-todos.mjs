// Fails when a TODO-style marker is not linked to an issue, and lists the linked ones so
// open technical debt stays visible. Accepted form: TODO(#123): explain what is left.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { filesToCheck } from './lib/git-files.mjs';

const MARKER = /\b(TODO|FIXME|HACK|XXX)\b(\(#\d+\))?/g;
const SKIP = new Set(['package-lock.json', 'scripts/check-todos.mjs']);
// Markers quoted in Markdown code spans document the convention rather than mark debt.
const CODE_SPAN = /`[^`]*`/g;
const TEXT_EXTENSIONS = new Set(['.ts', '.js', '.mjs', '.json', '.md', '.yml', '.yaml', '']);

const unlinked = [];
const linked = [];

for (const file of filesToCheck()) {
  const normalized = path.relative(process.cwd(), file).replaceAll('\\', '/');
  if (SKIP.has(normalized) || !TEXT_EXTENSIONS.has(path.extname(file)) || !existsSync(file)) {
    continue;
  }
  const isMarkdown = path.extname(file) === '.md';
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, index) => {
    const searchable = isMarkdown ? line.replace(CODE_SPAN, '') : line;
    for (const match of searchable.matchAll(MARKER)) {
      const entry = `${normalized}:${String(index + 1)}: ${line.trim()}`;
      (match[2] === undefined ? unlinked : linked).push(entry);
    }
  });
}

if (linked.length > 0) {
  console.log(`Tracked technical debt (${String(linked.length)}):\n${linked.join('\n')}`);
}
if (unlinked.length > 0) {
  console.error(
    `Found ${String(unlinked.length)} debt marker(s) without an issue link. ` +
      `Use TODO(#<issue>) instead:\n${unlinked.join('\n')}`,
  );
  process.exit(1);
}
