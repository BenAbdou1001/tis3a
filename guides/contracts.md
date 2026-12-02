# Contracts

`packages/contracts` (`@tis3a/contracts`) holds the wire types shared by the API, the web app and the mobile app:
request bodies, response payloads, enums and product constants. It is compiled (`pnpm --filter @tis3a/contracts build`)
and has no runtime dependencies.

## Layout

One file per API module (`src/areas.ts`, `src/plans.ts`, …) re-exported by `src/index.ts`, plus `src/shared.ts` for
cross-module enums and constants (prayers, blocks, swatches, weekdays, `FOCUS_POINTS = 9`, `DEFAULT_WEEKLY_TARGET_MINUTES = 1140`).

## Rules

- Interfaces and `as const` arrays only; no functions, no classes, no Zod (the API owns validation).
- Field names camelCase; dates `string` (`YYYY-MM-DD`), instants `string` (ISO-8601 UTC), durations in minutes or seconds
  as `number` with the unit in the name (`targetMinutes`, `pausedSeconds`).
- A contract change ships in the same PR as the endpoint, together with: the API response DTO, the web and mobile
  `api/mappers.ts` + their tests, and the MSW handlers of both clients (skill `contracts`).
- Breaking changes to a released field need a new field or a new endpoint version, never a silent change.
