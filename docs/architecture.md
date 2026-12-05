# Architecture

`wordstat` is a single-package TypeScript project with no runtime dependencies, external services, or databases. It reads text from a file or standard input and writes plain text to standard output.

## Modules

```mermaid
flowchart LR
  user([User or script]) -->|argv, stdin| cli[src/cli.ts]
  cli --> args[src/cli-args.ts<br/>parseCliArgs]
  cli -->|readFile / stdin| fs[(File system)]
  cli --> analyze[src/analyze.ts<br/>analyze]
  cli --> format[src/format.ts<br/>formatStats]
  index[src/index.ts<br/>public library API] --> analyze
  index --> format
  index --> session[src/auth/session.ts<br/>isSessionValid]
```

| Module                | Responsibility                                                                   |
| --------------------- | -------------------------------------------------------------------------------- |
| `src/cli.ts`          | Entry point. Wires argument parsing, input, analysis, and output; sets exit code |
| `src/cli-args.ts`     | Parses and validates arguments with `node:util` `parseArgs`; never throws        |
| `src/analyze.ts`      | Pure functions: tokenizing and counting lines, characters, and word frequencies  |
| `src/format.ts`       | Renders `TextStats` as plain text                                                |
| `src/index.ts`        | Public library exports, which TypeDoc documents                                  |
| `src/auth/session.ts` | Session expiry check (30-minute idle, 12-hour absolute); throws on bad data      |

## Request flow

```mermaid
sequenceDiagram
  participant U as User
  participant C as cli.ts
  participant P as cli-args.ts
  participant A as analyze.ts
  participant F as format.ts
  U->>C: wordstat --top 3 notes.txt
  C->>P: parseCliArgs(argv)
  P-->>C: { ok, options } or { ok: false, error }
  alt invalid arguments
    C-->>U: error and usage on stderr, exit 2
  else valid
    C->>C: read file or stdin
    C->>A: analyze(text, top)
    A-->>C: TextStats
    C->>F: formatStats(stats)
    F-->>C: text
    C-->>U: stdout, exit 0 (exit 1 if input cannot be read)
  end
```

## Design rules

- Everything in `src/analyze.ts` and `src/format.ts` is pure, with no I/O. That keeps it unit-testable and reusable as a library.
- `src/auth/session.ts` has no I/O and is pure when the caller passes `now`. Only its default for `now` reads the clock (`Date.now()`).
- Only `src/cli.ts` touches `process` and the file system.
- Argument errors are returned as values, not thrown, so the CLI controls the exit code and the message.
