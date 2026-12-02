# Naming and style

| Thing                  | Rule                                                       | Example                          |
| ---------------------- | ---------------------------------------------------------- | -------------------------------- |
| Component file         | PascalCase `.tsx`, one exported component (**checked**)    | `FocusPanel.tsx`                 |
| Other files            | kebab-case (**checked**)                                   | `time-input.ts`, `api-client.ts` |
| Hook                   | `use-<name>.ts` exporting `useName` (**checked**)          | `use-timer-display.ts`           |
| Store                  | `<name>-store.ts` exporting `use<Name>Store` (**checked**) | `toast-store.ts`                 |
| Props                  | `<Component>Props` interface                               | `FocusPanelProps`                |
| Event props / handlers | `onX` / `handleX`                                          | `onStop`, `handleStop`           |
| Booleans               | `is`/`has`/`can` prefix                                    | `isRunning`, `canSave`           |
| Query hooks / options  | `useX` / `xQueryOptions`                                   | `usePlan`, `planQueryOptions`    |
| Mutation hooks         | `use<Verb><Noun>`                                          | `useStartTimer`, `useCheckHabit` |
| Mappers                | `to<UiType>`                                               | `toTodayBlock`                   |
| Catalogue keys         | `<feature>.<area>.<name>`                                  | `today.focus.start`              |
| Search params          | camelCase, short                                           | `week`, `period`, `from`         |

## Style

- Prettier (`apps/web/.prettierrc`): no semicolons, single quotes, trailing commas; Tailwind classes ordered logically (layout → box →
  typography → colour → state).
- Imports grouped: external, `@tis3a/contracts`, `@/shared/…`, the feature's own relative imports; `import type` for types.
- No default exports outside route files and configs (**checked**); no barrel files other than a feature's `index.ts` and
  `components/index.ts`.
- Comments explain why, not what. A `TODO` names its issue (`// TODO(W3.2): …`).
- Clock times, durations and counters always go through `src/shared/lib/date.ts` and render in `font-num`.

Related: [typescript](typescript.md), [react](react.md), [i18n-rtl](i18n-rtl.md).
