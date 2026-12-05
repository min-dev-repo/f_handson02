# wordstat

`wordstat` is a small TypeScript CLI and library. It reports line, word, and character counts plus the most frequent words in a text. The library also includes a session-expiry check. It also serves as a reference project for agent-friendly tooling: strict types, linting, formatting, Git hooks, and generated API docs.

## Requirements

- Node.js 22.12 or newer (see `engines` in `package.json`)
- npm 10 or newer
- Git (the pre-commit hooks are installed into `.git/hooks` by `npm install`)

No environment variables, services, or credentials are required.

## Quick start

From a fresh clone, one command installs dependencies, builds, and runs the CLI on this README:

```sh
npm install && npm run build && npm start -- README.md
```

In Windows PowerShell 5.1, which has no `&&`, use `;` instead:

```powershell
npm install; npm run build; npm start -- README.md
```

To run the CLI from source without building, use `npm run dev -- <file>`.

## Usage

```text
Usage: wordstat [--top N] [file]

Print line, word, and character counts plus the N most frequent words (default 5).
Reads standard input when no file is given.

Options:
  -t, --top N   Number of frequent words to show (0 hides the list)
  -h, --help    Show this help
```

Example:

```console
$ printf 'the cat and the hat\nthe end\n' | npm start --silent -- --top 3
lines: 2
words: 7
characters: 28
top words:
  the: 3
  and: 1
  cat: 1
```

The CLI exits with `0` on success, `1` when the input cannot be read, and `2` for invalid arguments.

As a library:

```ts
import { analyze, formatStats, isSessionValid } from 'f-handson02';

console.log(formatStats(analyze('the cat and the hat', 2)));

// Pass only server-side or signature-verified session data; the check does not authenticate it.
const now = Date.now();
console.log(
  isSessionValid({ createdAt: now - 60 * 60_000, lastActivityAt: now - 10 * 60_000 }, now),
); // true
```

`isSessionValid` returns `false` once a session has been idle for 30 minutes or is 12 hours old. It throws `MalformedSessionError` for malformed session data and `RangeError` for an invalid `now`.

## Development

| Command                 | What it does                                                         |
| ----------------------- | -------------------------------------------------------------------- |
| `npm install`           | Install pinned dependencies and the Git hooks                        |
| `npm run build`         | Compile `src/` to `dist/` with `tsc`                                 |
| `npm run dev -- <file>` | Run the CLI from source with `tsx`                                   |
| `npm test`              | Run the unit tests with Vitest                                       |
| `npm run lint`          | ESLint with type-aware rules, naming, and complexity limits          |
| `npm run format`        | Format every file with Prettier (`npm run format:check` to verify)   |
| `npm run typecheck`     | Strict TypeScript type check                                         |
| `npm run docs`          | Generate API docs from TSDoc comments into `docs/api/`               |
| `npm run check`         | Run every check that CI runs; run this before opening a pull request |

See [AGENTS.md](AGENTS.md) for conventions and the full list of checks, and [docs/architecture.md](docs/architecture.md) for how the modules fit together.
