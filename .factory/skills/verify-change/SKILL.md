---
name: verify-change
description: Validate a code or docs change in this repository before finishing. Use after editing anything under src/, scripts/, config files, README.md, or AGENTS.md, or when a pre-commit hook or CI run fails.
---

# Verify a change

Run the repository's checks, fix what they report, and confirm the result before saying a change is done.

## Steps

1. Make sure dependencies are installed. If `node_modules/` is missing or `package-lock.json` changed, run `npm install`.
2. Auto-fix what can be fixed safely:
   - `npm run format`
   - `npm run lint:fix`
3. Run the full gate: `npm run check`. It stops at the first failing step. Fix that failure and rerun until everything passes.
4. For CLI behavior changes, also run the built CLI on a real input:
   - `npm run build`
   - `npm start -- README.md` should print `lines:`, `words:`, `characters:`, and a `top words:` list, and exit 0.
   - `npm start -- --top x` should print an error and usage, and exit 2.
5. Report which commands you ran and their results.

## Fixing common failures

| Failing step        | What it means and how to fix it                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `typecheck`         | A strict type error. Fix the types; do not add `any`, `@ts-ignore`, or `!`.                            |
| `lint` complexity   | A function has too many branches or lines. Extract helpers or split the module.                        |
| `lint` naming       | A name breaks the conventions in AGENTS.md (camelCase values, PascalCase types, UPPER_CASE constants). |
| `format:check`      | Run `npm run format`.                                                                                  |
| `test`              | Fix the code, or update the test if the behavior change is intended, and say which.                    |
| `knip`              | An unused file, export, or dependency. Delete it, or stop exporting it.                                |
| `dup`               | jscpd found copy-pasted code. Extract the shared logic.                                                |
| `check:todos`       | A marker lacks an issue link. Write it as `TODO(#123): ...`, or do the work now.                       |
| `check:large-files` | A file is over 500 KB. Generate it at build time or use Git LFS.                                       |
| `check:agents-md`   | AGENTS.md or README.md mentions a script or path that no longer exists. Update the docs.               |
| `docs`              | An export from `src/index.ts` has no TSDoc comment, or a `{@link}` is broken. Add or fix the comment.  |

Never pass `--no-verify`, delete a check from `npm run check`, or loosen a lint rule just to make a check pass.
