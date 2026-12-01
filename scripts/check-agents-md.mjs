// Keeps AGENTS.md and README.md honest: every `npm run <script>` they mention must exist in
// package.json, and every repository path they mention in backticks must exist on disk.
import { existsSync, readFileSync } from 'node:fs';

const DOCS = ['AGENTS.md', 'README.md'];
const NPM_RUN = /\bnpm run ([\w:-]+)/g;
const NPM_BUILTINS = /\bnpm (install|ci|test|start)\b/g;
const CODE_SPAN = /`([^`\s]+)`/g;
const PATH_LIKE = /^(?:\.?[\w-]+\/)+[\w.-]*$|^[\w.-]+\.(?:md|json|ts|js|mjs|yml|yaml)$/;
const GENERATED = ['dist/', 'docs/api/', 'node_modules/', 'coverage/'];

const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts ?? {};
const problems = [];

for (const doc of DOCS) {
  const text = readFileSync(doc, 'utf8');
  for (const [, name] of text.matchAll(NPM_RUN)) {
    if (!(name in scripts)) {
      problems.push(`${doc}: "npm run ${name}" is not a script in package.json`);
    }
  }
  for (const [, name] of text.matchAll(NPM_BUILTINS)) {
    if ((name === 'test' || name === 'start') && !(name in scripts)) {
      problems.push(`${doc}: "npm ${name}" needs a "${name}" script in package.json`);
    }
  }
  for (const [, span] of text.matchAll(CODE_SPAN)) {
    const isGenerated = GENERATED.some((prefix) => span.startsWith(prefix));
    if (PATH_LIKE.test(span) && !isGenerated && !span.includes('*') && !existsSync(span)) {
      problems.push(`${doc}: referenced path \`${span}\` does not exist`);
    }
  }
}

if (problems.length > 0) {
  console.error(`Documentation is out of date:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`${DOCS.join(' and ')} match package.json and the file tree.`);
