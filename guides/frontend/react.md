# React

React 19, function components, **no React Compiler** (nothing memoises for you). Data comes from TanStack Query, forms from TanStack Form,
URL state from the router, cross-feature UI state from Zustand. These rules hold for `apps/web`; `apps/mobile` adds
[mobile react-native](../mobile/react-native.md). Hooks rules are enforced by oxlint (`react/rules-of-hooks`, `react/exhaustive-deps`).

## 1. Components

```tsx
interface AreaRowProps {
  area: WeekArea
  onEdit?: (id: string) => void
  className?: string
}

export function AreaRow({ area, onEdit, className }: AreaRowProps) {
  return (
    <div className={cn('flex min-h-11 items-center gap-3', className)}>
      <Dot swatch={area.swatch} />
      <span className="flex-1 truncate">{area.name}</span>
      <span className="font-num">
        {formatHours(area.loggedMinutes)} / {formatHours(area.plannedMinutes)}
      </span>
      {onEdit ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('areas.edit', { name: area.name })}
          onClick={() => onEdit(area.id)}
        >
          <Pencil aria-hidden />
        </Button>
      ) : null}
    </div>
  )
}
```

- A named `function` component with a `<Name>Props` interface, props destructured in the signature. No `React.FC`, no default export.
- One exported component per file; split when JSX nests deeper than ~3 levels or the file passes ~150 lines.
- Never define a component inside another component (it remounts every render); hoist it to module scope.
- Shared components accept `className` and merge it with `cn()`.
- Prefer composition (`children`, slot props such as `actions`) to boolean props that switch layout (`isCompact`, `withHeader`).
- Conditional rendering: `cond ? <X /> : null`, never `count && <X />` (renders `0`).
- `key` is a stable id from the data, never the index (**checked**: `react/no-array-index-key`).
- Visible text comes from `t()` ([i18n-rtl](i18n-rtl.md)); numbers and times from `src/shared/lib/date.ts`.

## 2. React 19 specifics

- `ref` is a normal prop: no `forwardRef` outside `src/shared/components/ui`. Type it `ref?: React.Ref<HTMLButtonElement>`.
- Not used here: `<form action>`, `useActionState`, `useFormStatus`, `useOptimistic`, `use(promise)` for data. Forms are TanStack Form
  ([forms-and-tables](forms-and-tables.md)); optimistic updates are Query mutations with rollback ([data-layer](data-layer.md)).
- No new React context for app state (Zustand); a context only wires a compound component's parts together.

## 3. Effects (the most common mistake)

Before writing `useEffect`, walk this table; the first match is the answer:

| You want to…                              | Do this instead of an effect                                  |
| ----------------------------------------- | ------------------------------------------------------------- |
| compute a value from props or state       | compute it in render (`useMemo` only when measured slow)      |
| react to a click, submit or key           | do it in the event handler                                    |
| fetch data                                | `useQuery(xQueryOptions(…))`; the route loader prefetches     |
| reset state when an id changes            | render with `key={id}`                                        |
| keep two pieces of state in sync          | delete one, derive the other                                  |
| write a filter, week or period to the URL | `navigate({ search })` in the handler ([routing](routing.md)) |
| run something after a mutation            | the mutation's `onSuccess` / `onSettled`                      |

What remains is synchronising with an **external system**: the minute tick of Today, the timer display tick, `matchMedia`, the service
worker, `visibilitychange`. Then the effect has complete dependencies, cleans up, and lives in a named hook (`useMinuteTick`,
`useTimerDisplay`, `useDocumentTitle`).

```ts
// features/sessions/hooks/use-timer-display.ts
export function useTimerDisplay(timer: Timer | null): TimerDisplay | null {
  const now = useNow(timer?.receivedAt ?? 0, 1000) // one shared ticking clock from src/shared/hooks
  return timer ? timerReadout(timer, now) : null // pure: elapsed = now − startedAt − pausedSeconds
}
```

## 4. State inside components

Ownership is decided by [state-management](state-management.md). Inside a component: `useState` only for transient UI state (an open
popover, a hovered cell); lazy initialiser for costly defaults; functional updates when the next value depends on the previous; never copy
props or query data into state.

## 5. Loading, empty, error

Every data view renders four states: **pending** (a skeleton shaped like the content, never a spinner in the middle of a page), **error**
(the catalogue message for `module.statusCodeKey` plus "إعادة المحاولة"), **empty** (one calm sentence and the next action, e.g. "لا مهام
بعد" + "إضافة مهمة"), **success**. Route errors are caught by the route's `errorComponent`; do not write class error boundaries.

## 6. Events and handlers

- Props are `onX`, local handlers `handleX`; async handlers `onClick={() => void handleStop()}` (**checked**: `no-floating-promises`).
- Buttons act, links navigate (`<Link to>`); never a clickable `div`. Disable the trigger while its mutation `isPending`.
- Destructive actions confirm (ConfirmDialog) or offer Undo through a toast, never both for the same action.

## 7. Custom hooks

`use-<name>.ts`, one concern, return a value or a small named object. A hook used by one feature lives in its `hooks/`; by two features,
in `src/shared/hooks`.

## 8. Performance (measure first)

No speculative `useMemo`/`useCallback`/`memo`. Rules that are not optimisations: Table `columns` and `data` are referentially stable;
objects passed as effect dependencies are stable. Long lists (time log of 30 days, heatmap) render only what is visible. Routes are
code-split by the router.

Related: [typescript](typescript.md), [state-management](state-management.md), [data-layer](data-layer.md), [ui-brand](ui-brand.md).
Community depth: skills `vercel-react-best-practices`, `vercel-composition-patterns`.
