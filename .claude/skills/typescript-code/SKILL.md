---
name: typescript-code
description: How TypeScript is written in tis3a web and mobile (types from contracts and Zod, no escape hatches, unions over flags, exhaustive switches, integer minutes). Use when writing or reviewing any TypeScript.
---

# TypeScript in tis3a

Full rules: [typescript](../../../guides/frontend/typescript.md) (web + mobile), [backend code-style](../../../guides/backend/code-style.md) (api).

- Wire types from `@tis3a/contracts`, stopped at `api/mappers.ts`; UI types in the feature's `types/`. Everything else entering the app
  is `unknown` until Zod parses it.
- No `any`, no `!`, no `@ts-ignore`, no lint disables; `as const` and `satisfies` are the only routine assertions.
- Closed sets are `as const` arrays + unions (never `enum`); states are discriminated unions; every `switch` ends in a `never` check.

```ts
type HabitStatus = 'upcoming' | 'now' | 'done' | 'late' | 'missed'
function statusLabel(s: HabitStatus): string {
  switch (s) {
    case 'upcoming':
      return t('habits.status.upcoming')
    case 'now':
      return t('habits.status.now')
    case 'done':
      return t('habits.status.done')
    case 'late':
      return t('habits.status.late')
    case 'missed':
      return t('habits.status.missed')
    default: {
      const x: never = s
      throw new Error(String(x))
    }
  }
}
```

- Durations are integers with the unit in the name (`minutes`, `pausedSeconds`); a time of day is a `minute` 0–1439; a day is a
  `YYYY-MM-DD` string; instants are `Date`s made by mappers.
- Exported functions declare return types; > 3 parameters → one object; `import type` for types.

Community depth: `typescript-advanced-types`, `zod`.
