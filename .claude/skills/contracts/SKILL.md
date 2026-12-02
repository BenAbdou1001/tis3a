---
name: contracts
description: Add or change a tis3a wire type in @tis3a/contracts and update every consumer in the same change. Use when an API request or response shape changes.
---

# Changing a contract

Full rules: [contracts](../../../guides/contracts.md).

One change, one branch, all of these together:

1. `packages/contracts/src/<module>.ts`: interfaces and `as const` arrays only (no functions, classes, Zod). camelCase fields; dates
   `string` (`YYYY-MM-DD`), instants `string` (ISO UTC), durations with the unit in the name.
2. `pnpm --filter @tis3a/contracts build`.
3. API: the Zod request/response DTOs and the `mapDto` util return exactly that shape; OpenAPI shows it.
4. Web and mobile: `api/service.ts` types, `api/mappers.ts` and their tests.
5. MSW handlers and fixtures in `apps/web/tests/mocks` and `apps/mobile/tests/mocks`.
6. `pnpm check`.

A released field is never changed silently: add a new field (deprecate the old) or a new endpoint version.
