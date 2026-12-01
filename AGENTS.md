# AGENTS.md

Guidance for AI agents and contributors working in this repository.

## Project overview

`wordstat` is a TypeScript (ESM, Node.js) CLI and library. It reports line, word, and character counts and the most frequent words in a text. The library also exports `isSessionValid`, a session-expiry check in `src/auth/session.ts`. The public library API is exported from `src/index.ts`, and the CLI entry point is `src/cli.ts`. See `docs/architecture.md` for the module layout.

## Setup

- Node.js 22.12 or newer and npm 10 or newer. `.npmrc` sets `engine-strict=true`, so installs fail on older Node.
- Run `npm install` once. Its `prepare` script installs the Husky Git hooks.
- No environment variables, secrets, or external services are needed. If you add one, document it here and in a committed `.env.example` (`.env` files are gitignored).

## Commands

| Task                        | Command                             |
| --------------------------- | ----------------------------------- |
| Install dependencies        | `npm install` (CI uses `npm ci`)    |
| Build to `dist/`            | `npm run build`                     |
| Run the CLI from source     | `npm run dev -- <file>`             |
| Run the built CLI           | `npm start -- <file>`               |
| Unit tests                  | `npm test`                          |
| Tests in watch mode         | `npm run test:watch`                |
| Type check                  | `npm run typecheck`                 |
| Lint                        | `npm run lint` (`npm run lint:fix`) |
| Format                      | `npm run format`                    |
| Check formatting            | `npm run format:check`              |
| Unused files, exports, deps | `npm run knip`                      |
| Duplicate code              | `npm run dup`                       |
| Unlinked debt markers       | `npm run check:todos`               |
| Oversized files             | `npm run check:large-files`         |
| Docs match package.json     | `npm run check:agents-md`           |
| Generate API docs           | `npm run docs`                      |
| Everything CI runs          | `npm run check`                     |

Run `npm run check` before you finish any change. It is the same command CI runs.

To smoke-test the CLI by hand:

```sh
npm run build
printf 'the cat and the hat\n' | npm start --silent -- --top 2
```

Expect `lines: 1`, `words: 5`, and `the: 2` as the first top word. Invalid arguments such as `--top x` print usage and exit with code 2.

## Repository layout

- `src/`: library and CLI source, with unit tests next to the code they test
- `scripts/`: Node scripts behind the `check:*` npm scripts
- `docs/architecture.md`: module structure and data flow
- `.factory/skills/`: agent skills for this repository
- `.husky/pre-commit`: the pre-commit hook
- `.github/workflows/ci.yml`: CI pipeline

## Code style

Tooling enforces most of these rules. Do not disable a rule to get a change through. Fix the code, or explain the exception in a comment on the disable directive.

- **Formatting:** Prettier (`.prettierrc.json`) with single quotes, trailing commas, a 100-column width, and LF line endings. Never hand-format; run `npm run format`.
- **Types:** `tsconfig.json` is strict and also sets `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Do not use `any`, `@ts-ignore`, or non-null assertions.
- **Linting:** ESLint uses the `strictTypeChecked` and `stylisticTypeChecked` presets from typescript-eslint (`eslint.config.js`).
- **Size and complexity:** cyclomatic complexity of 10 or less, at most 4 levels of nesting, at most 4 parameters, at most 60 lines per function (tests exempt), and at most 300 lines per file. When code hits a limit, split it into smaller functions or modules.
- **Imports:** use relative imports with the `.js` extension (`./analyze.js`), as NodeNext resolution requires. Use `import type` for type-only imports.
- **Output:** source code must not call `console`. The CLI writes with `process.stdout.write` and `process.stderr.write`.

### Naming conventions

The `@typescript-eslint/naming-convention` rule enforces these:

- Variables, functions, parameters, and properties use `camelCase` (`countLines`, `topWords`).
- Module-level constants may use `UPPER_CASE` (`DEFAULT_TOP`, `WORD_PATTERN`).
- Types, interfaces, classes, and enums use `PascalCase` (`TextStats`, `WordCount`).
- Prefix intentionally unused variables and parameters with `_`.

Documented, but not enforced by a tool:

- File names use `kebab-case` (`src/cli-args.ts`).
- Boolean names read as a yes/no question (`isMarkdown`, `help`).

### Tests

- Unit tests live next to their source as `<name>.test.ts` (`src/analyze.test.ts` covers `src/analyze.ts`). Vitest only collects `src/**/*.test.ts`, as set in `vitest.config.ts`.
- Use one `describe` block per exported function, and write `it` descriptions that state the behavior (`'sorts by count, then alphabetically'`).
- Use `it.each` for tables of inputs and expected outputs.
- Every behavior change needs a test that fails without the change.

### Documentation comments

Every symbol exported from `src/index.ts` needs a TSDoc comment. TypeDoc runs with `notDocumented` validation and treats warnings as errors, so `npm run docs` fails on an undocumented export.

### Technical debt markers

Write `TODO`, `FIXME`, `HACK`, and `XXX` markers with an issue reference, like `TODO(#123): what is left`. `npm run check:todos` fails on markers without an issue link and lists the linked ones.

## Git hooks

`.husky/pre-commit` runs lint-staged on staged files and then type-checks and validates the docs. Lint-staged applies ESLint with fixes and Prettier, and blocks unlinked debt markers and files over 500 KB. Do not bypass the hook with `--no-verify`.

## Keeping docs current

- When you add, rename, or remove an npm script or a file mentioned here, update this file and `README.md` in the same change.
- `npm run check:agents-md` fails if either file mentions an `npm run` script missing from `package.json`, or a backticked repository path that does not exist. It runs in the pre-commit hook and in CI.

## Dependencies

- `.npmrc` sets `save-exact=true`, and `package-lock.json` is committed. Install new dependencies with `npm install --save-dev <pkg>@<version>` and commit the lockfile.
- TypeScript stays on 6.0.x until typescript-eslint and TypeDoc support 7.x.
- lint-staged stays on 16.x because 17.x requires Node.js 22.22 or newer.
