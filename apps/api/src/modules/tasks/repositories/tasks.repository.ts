import { Injectable } from '@nestjs/common';
import { and, asc, eq, gte, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    ITasks,
    ITasksChange,
    ITasksCreate,
    ITasksFilter,
} from '@modules/tasks/interfaces/tasks.interface';
import type { ITasksRepository } from '@modules/tasks/interfaces/tasks.repository.interface';
import { tasksTable } from '@modules/tasks/tables/tasks.table';

@Injectable()
export class TasksRepository implements ITasksRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findMany(
        userId: string,
        { ids, areaId, thisWeek, open, openOrDoneBetween }: ITasksFilter,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(tasksTable)
            .where(
                and(
                    eq(tasksTable.userId, userId),
                    ids === undefined ? undefined : inArray(tasksTable.id, ids),
                    areaId === undefined
                        ? undefined
                        : eq(tasksTable.areaId, areaId),
                    thisWeek === undefined
                        ? undefined
                        : eq(tasksTable.thisWeek, thisWeek),
                    open ? isNull(tasksTable.doneAt) : undefined,
                    openOrDoneBetween
                        ? or(
                              isNull(tasksTable.doneAt),
                              and(
                                  gte(tasksTable.doneAt, openOrDoneBetween[0]),
                                  lt(tasksTable.doneAt, openOrDoneBetween[1]),
                              ),
                          )
                        : undefined,
                ),
            )
            .orderBy(asc(tasksTable.createdAt), asc(tasksTable.id));
    }

    async findOneById(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks | null> {
        const rows = await (tx ?? this.databaseService.client)
            .select()
            .from(tasksTable)
            .where(and(eq(tasksTable.userId, userId), eq(tasksTable.id, id)))
            .limit(1);

        return rows[0] ?? null;
    }

    async create(
        userId: string,
        values: ITasksCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(tasksTable)
            .values({ ...values, userId })
            .returning();

        return rows[0] as ITasks;
    }

    async update(
        userId: string,
        id: string,
        changes: ITasksChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(tasksTable)
            .set({ ...changes, updatedAt: sql`now()` })
            .where(and(eq(tasksTable.userId, userId), eq(tasksTable.id, id)))
            .returning();

        return rows[0] ?? null;
    }

    async delete(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean> {
        const rows = await (tx ?? this.databaseService.client)
            .delete(tasksTable)
            .where(and(eq(tasksTable.userId, userId), eq(tasksTable.id, id)))
            .returning({ id: tasksTable.id });

        return rows.length > 0;
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            tasks: await db
                .select()
                .from(tasksTable)
                .where(eq(tasksTable.userId, userId)),
        };
    }
}
