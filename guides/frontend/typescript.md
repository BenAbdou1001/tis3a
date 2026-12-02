# TypeScript

TypeScript 6, `strict`, with `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax` (type-only
imports say `type`) and `noUncheckedSideEffectImports`. oxlint runs `--type-aware`. These rules hold for `apps/web` and `apps/mobile`;
the API follows [backend code-style](../backend/code-style.md). Rules marked **checked** fail `pnpm check`.

## 1. Types come from the boundary

- Wire types come from `@tis3a/contracts` and stop at `api/mappers.ts`. Components work with UI types from the feature's `types/index.ts`
  ([data-layer](data-layer.md)).
- Data that enters the app from anywhere else is `unknown` until a Zod schema parses it: URL search params (`validateSearch`), env
  (`src/shared/lib/env.ts`), browser storage (inside `src/shared/lib`), service-worker messages.
- A UI type is derived, not redrawn: `z.infer<typeof schema>`, `Pick<>`/`Omit<>` of another type, or the mapper's return type.

```ts
// features/today/types/index.ts
export interface TodayBlock {
  name: BlockName // from @tis3a/contracts
  label: string // already translated
  start: number // minute of day
  end: number
  areaId: string | null
  isNow: boolean
}

// features/today/api/mappers.ts
export const toTodayBlock = (wire: DayBlockDto, nowMinute: number): TodayBlock => ({
  name: wire.name,
  label: t(`blocks.${wire.name}`),
  start: toMinute(wire.start),
  end: toMinute(wire.end),
  areaId: wire.areaId,
  isNow: toMinute(wire.start) <= nowMinute && nowMinute < toMinute(wire.end),
})
```

## 2. No escape hatches

| Instead of                                     | Write                                                                                     |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `any` (**checked**)                            | `unknown`, then narrow (`typeof`, `in`, `instanceof`, `safeParse`, a type guard)          |
| `value!` (**checked**)                         | handle `undefined`: `?.`, `??`, an early return                                           |
| `x as Plan` to silence an error                | fix the type at its source; `as const` and `satisfies` are the only routine assertions    |
| `// @ts-ignore`, `// @ts-nocheck`              | fix it; a known library bug only: `// @ts-expect-error -- <why, link>`                    |
| `// oxlint-disable…` (**denied by the guard**) | fix the code; a rule that is wrong for the repo is the owner's change in `.oxlintrc.json` |

## 3. Model with unions, not flags

- A closed set is a union of literals from an `as const` array (`BLOCKS`, `SWATCHES` in `@tis3a/contracts`); **never `enum`**.
- A thing with states is a discriminated union, so impossible states cannot be written:

```ts
type FocusState =
  | { kind: 'ready'; block: TodayBlock; recommendation: Recommendation | null }
  | { kind: 'running'; timer: Timer; overTime: boolean }
  | { kind: 'paused'; timer: Timer }
  | { kind: 'rest'; block: TodayBlock; nextFocus: TodayBlock | null }
  | { kind: 'prayer'; prayer: Prayer; nextBlock: TodayBlock | null }
  | { kind: 'habit'; habit: TodayHabit }
  | { kind: 'noPlan' }
```

- Every `switch` over a union is exhaustive: the `default` assigns to `never`, so a new member breaks the build where it must be handled.

```ts
switch (state.kind) {
  case 'ready': return <ReadyPanel {...state} />
  // … every member
  default: {
    const unreachable: never = state
    throw new Error(`Unhandled focus state ${JSON.stringify(unreachable)}`)
  }
}
```

- Booleans that travel together become one union (`status: 'upcoming' | 'now' | 'done' | 'late' | 'missed'`, not `isDone`, `isLate`, …).

## 4. Functions and modules

- Exported functions declare their return type; inner callbacks infer.
- Parameters: at most three positional; more becomes one object.
- `readonly` arrays/objects for data you must not mutate (`readonly TodayBlock[]`); never mutate props or query data.
- Imports: `@/…` inside the app, `@tis3a/contracts` for wire types; type-only imports use `import type` (**checked** by `verbatimModuleSyntax`).
- No default exports except route files and configs (**checked**).

## 5. Numbers, time and money of the product

- Durations are integers with the unit in the name: `minutes`, `targetMinutes`, `pausedSeconds`. Never a float of hours in state; format
  hours only when rendering (`formatDuration` in `src/shared/lib/date.ts`).
- A clock time of day is a `minute` (0–1439); a calendar day is a `LocalDate` string `YYYY-MM-DD`; an instant is a `Date` built by the
  mapper. Never compute a day from `new Date()` in a component: use `today` from the server payload.
- Elapsed timer time is computed from `startedAt` and `pausedSeconds`, never counted with intervals ([domain-rules](../general/domain-rules.md)).

Related: [react](react.md), [data-layer](data-layer.md), [naming-and-style](naming-and-style.md). Community depth: skill `typescript-advanced-types`.
