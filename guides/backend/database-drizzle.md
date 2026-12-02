# Database (Drizzle)

- Schema: `src/modules/<m>/tables/<m>.<name>.table.ts`, one export `<camel>Table` per table, snake_case columns.
  A table file imports only `drizzle-orm` and, once A0.1 lands, other modules' tables (foreign keys, following the module dependencies).
- Migrations: change the table, then `pnpm --filter @tis3a/api db:generate`. Generated SQL in `apps/api/drizzle/` is
  committed. **Never edit an applied migration** (protected); fix forward with a new one.
- Apply: `pnpm --filter @tis3a/api db:migrate` (also run by the API container on deploy). `drizzle-kit push` is never
  used on a shared database.
- Seeds: idempotent `seed(db)` exports in `src/migration/<name>.util.ts`, run by `pnpm --filter @tis3a/api db:seed`,
  never at boot.
- Money and time: no floats for durations (integer minutes/seconds); coordinates are `numeric(8,5)`.
- Every list query is bounded (pagination or a date range); every hot path has an index (see [data-model](data-model.md)).
- Integration tests run against the `postgres_test` service (port 5433, database name must end in `_test`).
