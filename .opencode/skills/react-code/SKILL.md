---
name: react-code
description: How React components, effects and hooks are written in tis3a web and mobile (React 19, no compiler, no forwardRef, effects only for external systems, four data states). Use when writing or reviewing any component or hook.
---

# React in tis3a

Full rules: [react](../../../guides/frontend/react.md), [react-native](../../../guides/mobile/react-native.md), [state-management](../../../guides/frontend/state-management.md).

- `export function Name({ … }: NameProps)`; no `React.FC`, no default export, no component defined inside a component.
- React 19: `ref` is a prop (no `forwardRef` outside `components/ui`); not used: `<form action>`, `useActionState`, `useFormStatus`,
  `useOptimistic`, `use(promise)` for data. Forms are TanStack Form; optimism is Query mutations with rollback.
- Before `useEffect`: derive in render, act in the handler, fetch with `useQuery`, reset with `key`, write the URL with `navigate`.
  Effects only for external systems (the minute tick, `AppState`, `matchMedia`, the service worker), complete deps, cleanup, in a named hook.
- The timer readout is `now − startedAt − pausedSeconds` from one shared clock (`useNow`), never an interval counting up.
- Every data view: pending (skeleton), error (catalogue message + retry), empty (calm sentence + next action), success.
- `cond ? <X /> : null` (never `count && <X />`); keys are ids; buttons act, links navigate; async handlers `() => void run()`.
- No speculative `useMemo`/`useCallback`; Table columns/data and effect dependencies are stable.
- Mobile: text inside `<Text>`, `Screen` for safe areas, FlashList for long lists, recompute on foreground.

Community depth: `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-react-native-skills`.
