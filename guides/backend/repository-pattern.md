# Repository pattern

A repository is the only code that queries a module's tables.

```ts
// interfaces/habits.repository.interface.ts
export interface IHabitsRepository {
  findManyActive(userId: string): Promise<IHabits[]>
  findOneById(userId: string, id: string): Promise<IHabits | null>
  create(userId: string, values: IHabitsCreate): Promise<IHabits>
  insertCheck(userId: string, check: IHabitsCheckCreate, tx?: IDatabaseTransactionClient): Promise<boolean> // false = already checked
  findChecksSince(userId: string, habitIds: string[], from: string): Promise<IHabitsCheck[]>
}

// repositories/habits.repository.ts
@Injectable()
export class HabitsRepository implements IHabitsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async insertCheck(userId: string, check: IHabitsCheckCreate, tx?: IDatabaseTransactionClient): Promise<boolean> {
    const rows = await (tx ?? this.databaseService.client)
      .insert(habitChecksTable)
      .values({ ...check, userId })
      .onConflictDoNothing()
      .returning({ habitId: habitChecksTable.habitId })
    return rows.length === 1
  }
  // …
}
```

## Rules

1. Class `<M>Repository implements I<M>Repository`; the interface lives in `interfaces/` (**checked**).
2. **Every method on user data takes `userId` first and filters on it** (NFR-09). Job-only methods say so in their name
   (`findDueDeliveries`) and are called only from worker jobs.
3. Returns rows (`InferSelectModel`) or `null` / `boolean` / counts. Never throws (**checked**); the domain turns `null` into
   `XNotFoundException` and `false` into `XAlreadyCheckedException`.
4. Uses the SQL-like builder (`select().from().where()`), never the relational query API (**checked**).
5. Accepts an optional transaction client; the **domain** opens the transaction (`DatabaseService.withTransaction`).
6. Prefers one statement over read-then-write: `onConflictDoNothing`, conditional `update … where … returning` (refresh rotation,
   reminder dedupe), `insert … returning`.
7. Every list is bounded by a date range or pagination and uses an index ([data-model](data-model.md)).
8. Never injects another repository or a domain (**checked**). Cross-module data comes through the other module's domain.

Related: [database-drizzle](database-drizzle.md), [architecture](architecture.md), [testing](testing.md).
Community depth: skills `drizzle-orm-patterns`, `supabase-postgres-best-practices`.
