import { Injectable } from '@nestjs/common';
import {
    and,
    asc,
    between,
    count,
    eq,
    gt,
    gte,
    inArray,
    isNotNull,
    isNull,
    lt,
    sql,
} from 'drizzle-orm';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    ISessions,
    ISessionsCreate,
} from '@modules/sessions/interfaces/sessions.interface';
import type { ISessionsRepository } from '@modules/sessions/interfaces/sessions.repository.interface';
import { sessionsTable } from '@modules/sessions/tables/sessions.table';

@Injectable()
export class SessionsRepository implements ISessionsRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async lockUser(
        userId: string,
        tx: IDatabaseTransactionClient,
    ): Promise<void> {
        await tx.execute(
            sql`select pg_advisory_xact_lock(hashtext(${`sessions:${userId}`}))`,
        );
    }

    async findOverlap(
        userId: string,
        startedAt: Date,
        endsAt: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions | null> {
        const rows = await (tx ?? this.databaseService.client)
            .select()
            .from(sessionsTable)
            .where(
                and(
                    eq(sessionsTable.userId, userId),
                    isNull(sessionsTable.deletedAt),
                    lt(sessionsTable.startedAt, endsAt),
                    gt(
                        sql`${sessionsTable.startedAt} + ${sessionsTable.minutes} * interval '1 minute'`,
                        startedAt,
                    ),
                ),
            )
            .orderBy(asc(sessionsTable.startedAt))
            .limit(1);

        return rows[0] ?? null;
    }

    async findByDates(
        userId: string,
        from: string,
        to: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(sessionsTable)
            .where(
                and(
                    eq(sessionsTable.userId, userId),
                    isNull(sessionsTable.deletedAt),
                    between(sessionsTable.localDate, from, to),
                ),
            )
            .orderBy(asc(sessionsTable.startedAt), asc(sessionsTable.id));
    }

    async findOneDeleted(
        userId: string,
        id: string,
        since: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions | null> {
        const rows = await (tx ?? this.databaseService.client)
            .select()
            .from(sessionsTable)
            .where(
                and(
                    eq(sessionsTable.userId, userId),
                    eq(sessionsTable.id, id),
                    gte(sessionsTable.deletedAt, since),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async countByTask(
        userId: string,
        taskIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<Map<string, number>> {
        if (taskIds.length === 0) {
            return new Map();
        }
        const rows = await (tx ?? this.databaseService.client)
            .select({ taskId: sessionsTable.taskId, total: count() })
            .from(sessionsTable)
            .where(
                and(
                    eq(sessionsTable.userId, userId),
                    isNull(sessionsTable.deletedAt),
                    inArray(sessionsTable.taskId, taskIds),
                ),
            )
            .groupBy(sessionsTable.taskId);

        return new Map(rows.map(({ taskId, total }) => [taskId ?? '', total]));
    }

    async create(
        userId: string,
        values: ISessionsCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(sessionsTable)
            .values({ ...values, userId })
            .returning();

        return rows[0] as ISessions;
    }

    async softDelete(
        userId: string,
        id: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean> {
        const rows = await (tx ?? this.databaseService.client)
            .update(sessionsTable)
            .set({ deletedAt: at })
            .where(
                and(
                    eq(sessionsTable.userId, userId),
                    eq(sessionsTable.id, id),
                    isNull(sessionsTable.deletedAt),
                ),
            )
            .returning({ id: sessionsTable.id });

        return rows.length > 0;
    }

    async restore(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(sessionsTable)
            .set({ deletedAt: null })
            .where(
                and(
                    eq(sessionsTable.userId, userId),
                    eq(sessionsTable.id, id),
                    isNotNull(sessionsTable.deletedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async purgeDeleted(before: Date): Promise<number> {
        const rows = await this.databaseService.client
            .delete(sessionsTable)
            .where(
                and(
                    isNotNull(sessionsTable.deletedAt),
                    lt(sessionsTable.deletedAt, before),
                ),
            )
            .returning({ id: sessionsTable.id });

        return rows.length;
    }
}
