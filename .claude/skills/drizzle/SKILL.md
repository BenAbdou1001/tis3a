---
name: drizzle
description: tis3a Drizzle rules: table files, foreign keys across modules, generated migrations, transactions opened by domains, repositories filtered by userId. Use when changing a table, a migration or a repository query.
---

# Drizzle (short form)

Full rules: [database-drizzle](../../../guides/backend/database-drizzle.md), [data-model](../../../guides/backend/data-model.md), [repository-pattern](../../../guides/backend/repository-pattern.md).

- Table file `src/modules/<m>/tables/<m>.<name>.table.ts`: imports `drizzle-orm` and other modules' tables (FKs) only; snake_case columns;
  uuid PKs; `created_at`/`updated_at` timestamptz; every user row has `user_id` FK `on delete cascade`.
- Migrations: change the table → `pnpm --filter @tis3a/api db:generate` → commit the SQL. Never edit an applied migration (protected);
  `drizzle-kit push` needs the owner.
- Queries: SQL-like builder only, bounded by range or pagination, with an index; one statement over read-then-write
  (`onConflictDoNothing`, conditional `update … returning`).
- Transactions: opened by the domain (`databaseService.withTransaction`), passed to repository methods as `tx`.
- Tests: repositories in `test-int/` with `withIsolatedDatabase`.

```ts
export const habitChecksTable = pgTable(
  'habit_checks',
  {
    habitId: uuid('habit_id')
      .notNull()
      .references(() => habitsTable.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    localDate: date('local_date').notNull(),
    checkedAt: timestamp('checked_at', { withTimezone: true }).notNull(),
    late: boolean('late').notNull(),
  },
  (t) => [primaryKey({ columns: [t.habitId, t.localDate] })],
)
```

Community depth: `drizzle-orm-patterns`, `supabase-postgres-best-practices`.
