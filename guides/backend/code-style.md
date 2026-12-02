# Backend code style

- TypeScript strict; no `any`, no non-null `!`, no `@ts-ignore` (**checked** by oxlint). Types come from Zod (`z.infer`) and Drizzle
  (`InferSelectModel`/`InferInsertModel`); a shape is never written twice.
- Path aliases only, never relative imports (**checked**): `@app/*`, `@common/*`, `@configs/*`, `@migration/*`, `@modules/*`,
  `@router/*`, `@test/*`, `@testint/*`. Node built-ins with `node:` (**checked**).
- Prettier: 4 spaces, single quotes, trailing commas, `arrowParens: avoid` (`apps/api/.prettierrc`).
- One class per file; **private methods above public ones** (**checked**); injected fields named after their class (**checked**).
- No default exports outside `src/configs` (**checked**); no `console` (Nest `Logger`) (**checked**); no `process.env` outside
  `src/configs` (**checked**); no `Math.random` (`node:crypto`) (**checked**).
- Pure rules are plain functions in `utils/` or a kit, with no Nest or IO, so they are tested with fixtures alone.
- JSDoc on exported DTOs, enums, exceptions, constants and decorators ends with `@public` (**checked**); banned tags: `@param`,
  `@returns`, `@example`, `@throws`, `@remarks`, `@template` (**checked**) — the types say it.
- Comments explain why; `NOTE`/`HACK`/`XXX` are banned (**checked**); a `TODO` names its issue (`// TODO(A3.2): …`).
- Errors: domains throw typed exceptions; nothing else throws. `catch` only to translate an external failure into a typed exception.
- Async: every promise is awaited or returned (**checked**: `no-floating-promises`); parallel independent work with `Promise.all`.
- Time: `ClockService.now()` and `localDate()`; never `new Date()` inside rules.

| Good                                                  | Bad                                              |
| ----------------------------------------------------- | ------------------------------------------------ |
| `if (!plan) { throw new PlansNotFoundException(); }`  | `if (!plan) throw new NotFoundException('plan')` |
| `const [sessions, habits] = await Promise.all([...])` | two sequential awaits of independent reads       |
| `minutes: number`                                     | `hours: number` (floats)                         |

Related: [naming](naming.md), [architecture](architecture.md). Community depth: skills `typescript-advanced-types`, `nestjs-best-practices`.
