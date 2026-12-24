import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IHabitCheck,
    IHabitCheckDay,
    IHabits,
    IHabitsChange,
    IHabitsCreate,
} from '@modules/habits/interfaces/habits.interface';
import type { IHabitsRepository } from '@modules/habits/interfaces/habits.repository.interface';
import { habitChecksTable } from '@modules/habits/tables/habits.habit-checks.table';
import { habitsTable } from '@modules/habits/tables/habits.table';

@Injectable()
export class HabitsRepository implements IHabitsRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    private active(userId: string, id?: string) {
        return and(
            eq(habitsTable.userId, userId),
            isNull(habitsTable.archivedAt),
            id === undefined ? undefined : eq(habitsTable.id, id),
        );
    }

    async findActive(userId: string): Promise<IHabits[]> {
        return (await this.databaseService.client
            .select()
            .from(habitsTable)
            .where(this.active(userId))
            .orderBy(
                asc(habitsTable.position),
                asc(habitsTable.createdAt),
            )) as IHabits[];
    }

    async findOneActive(userId: string, id: string): Promise<IHabits | null> {
        const rows = await this.databaseService.client
            .select()
            .from(habitsTable)
            .where(this.active(userId, id))
            .limit(1);

        return (rows[0] as IHabits | undefined) ?? null;
    }

    async create(userId: string, values: IHabitsCreate): Promise<IHabits> {
        const rows = await this.databaseService.client
            .insert(habitsTable)
            .values({
                ...values,
                userId,
                // Last in the list, computed in the same statement as the insert.
                position: sql`(select coalesce(max(${habitsTable.position}), -1) + 1 from ${habitsTable} where ${this.active(userId)})`,
            })
            .returning();

        return rows[0] as IHabits;
    }

    async update(
        userId: string,
        id: string,
        changes: IHabitsChange,
    ): Promise<IHabits | null> {
        const rows = await this.databaseService.client
            .update(habitsTable)
            .set({ ...changes, updatedAt: sql`now()` })
            .where(this.active(userId, id))
            .returning();

        return (rows[0] as IHabits | undefined) ?? null;
    }

    async archive(userId: string, id: string): Promise<boolean> {
        const rows = await this.databaseService.client
            .update(habitsTable)
            .set({ archivedAt: sql`now()`, updatedAt: sql`now()` })
            .where(this.active(userId, id))
            .returning({ id: habitsTable.id });

        return rows.length > 0;
    }

    async findChecks(
        userId: string,
        habitId?: string,
    ): Promise<IHabitCheckDay[]> {
        // shortcut: the best streak and consistency need every check since creation (about 365 small rows a habit a
        // year), so this is not bounded by date; store a per-habit streak summary if it ever gets slow.
        return this.databaseService.client
            .select({
                habitId: habitChecksTable.habitId,
                localDate: habitChecksTable.localDate,
                late: habitChecksTable.late,
            })
            .from(habitChecksTable)
            .innerJoin(
                habitsTable,
                eq(habitsTable.id, habitChecksTable.habitId),
            )
            .where(
                and(
                    eq(habitChecksTable.userId, userId),
                    this.active(userId, habitId),
                ),
            )
            .orderBy(asc(habitChecksTable.localDate));
    }

    async createCheck(
        userId: string,
        check: Pick<
            IHabitCheck,
            'habitId' | 'localDate' | 'checkedAt' | 'late'
        >,
    ): Promise<IHabitCheck | null> {
        // One statement: the row is only inserted while the habit is still an active one of the user.
        const rows = await this.databaseService.client
            .insert(habitChecksTable)
            .select(
                this.databaseService.client
                    .select({
                        habitId: habitsTable.id,
                        localDate: sql<string>`${check.localDate}::date`.as(
                            'local_date',
                        ),
                        userId: habitsTable.userId,
                        checkedAt:
                            sql<Date>`${check.checkedAt.toISOString()}::timestamptz`.as(
                                'checked_at',
                            ),
                        late: sql<boolean>`${check.late}`.as('late'),
                    })
                    .from(habitsTable)
                    .where(this.active(userId, check.habitId)),
            )
            .onConflictDoNothing()
            .returning();

        return rows[0] ?? null;
    }

    async deleteCheck(
        userId: string,
        habitId: string,
        localDate: string,
    ): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(habitChecksTable)
            .where(
                and(
                    eq(habitChecksTable.userId, userId),
                    eq(habitChecksTable.habitId, habitId),
                    eq(habitChecksTable.localDate, localDate),
                ),
            )
            .returning({ habitId: habitChecksTable.habitId });

        return rows.length > 0;
    }

    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(habitsTable)
            .where(eq(habitsTable.userId, userId));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            habits: await db
                .select()
                .from(habitsTable)
                .where(eq(habitsTable.userId, userId)),
            habit_checks: await db
                .select()
                .from(habitChecksTable)
                .where(eq(habitChecksTable.userId, userId)),
        };
    }
}
