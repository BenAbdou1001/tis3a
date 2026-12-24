import { Injectable } from '@nestjs/common';
import type { TimerAction } from '@tis3a/contracts';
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
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    ISessions,
    ISessionsCreate,
    ISessionsTimer,
    ISessionsTimerStart,
} from '@modules/sessions/interfaces/sessions.interface';
import type { ISessionsRepository } from '@modules/sessions/interfaces/sessions.repository.interface';
import { activeTimersTable } from '@modules/sessions/tables/sessions.active-timers.table';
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

    async findTimer(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null> {
        const query = (tx ?? this.databaseService.client)
            .select()
            .from(activeTimersTable)
            .where(
                and(
                    eq(activeTimersTable.userId, userId),
                    isNull(activeTimersTable.discardedAt),
                ),
            );
        const rows = await (tx ? query.for('update') : query);

        return rows[0] ?? null;
    }

    async startTimer(
        userId: string,
        values: ISessionsTimerStart,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null> {
        const fresh = {
            ...values,
            pausedAt: null,
            pausedSeconds: 0,
            discardedAt: null,
            restoreToken: null,
            // a reminder's tokens never act on a timer started after it
            pauseTokenHash: null,
            stopTokenHash: null,
            actionTokensExpireAt: null,
        };
        const rows = await (tx ?? this.databaseService.client)
            .insert(activeTimersTable)
            .values({ ...fresh, userId })
            .onConflictDoUpdate({
                target: activeTimersTable.userId,
                set: { ...fresh, createdAt: values.startedAt },
                setWhere: isNotNull(activeTimersTable.discardedAt),
            })
            .returning();

        return rows[0] ?? null;
    }

    async pauseTimer(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(activeTimersTable)
            .set({ pausedAt: at })
            .where(
                and(
                    eq(activeTimersTable.userId, userId),
                    isNull(activeTimersTable.discardedAt),
                    isNull(activeTimersTable.pausedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async resumeTimer(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(activeTimersTable)
            .set({
                pausedAt: null,
                pausedSeconds: sql`${activeTimersTable.pausedSeconds} + (floor(extract(epoch from ${at}::timestamptz)) - floor(extract(epoch from ${activeTimersTable.pausedAt})))::int`,
            })
            .where(
                and(
                    eq(activeTimersTable.userId, userId),
                    isNull(activeTimersTable.discardedAt),
                    isNotNull(activeTimersTable.pausedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async setTimerTask(
        userId: string,
        taskId: string | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(activeTimersTable)
            .set({ taskId })
            .where(
                and(
                    eq(activeTimersTable.userId, userId),
                    isNull(activeTimersTable.discardedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async discardTimer(
        userId: string,
        at: Date,
        restoreToken: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .update(activeTimersTable)
            .set({ discardedAt: at, restoreToken })
            .where(eq(activeTimersTable.userId, userId));
    }

    async restoreTimer(
        userId: string,
        restoreToken: string,
        since: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(activeTimersTable)
            .set({ discardedAt: null, restoreToken: null })
            .where(
                and(
                    eq(activeTimersTable.userId, userId),
                    eq(activeTimersTable.restoreToken, restoreToken),
                    gte(activeTimersTable.discardedAt, since),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async setActionTokens(
        userId: string,
        hashes: Record<TimerAction, string>,
        expiresAt: Date,
    ): Promise<boolean> {
        const rows = await this.databaseService.client
            .update(activeTimersTable)
            .set({
                pauseTokenHash: hashes.pause,
                stopTokenHash: hashes.stop,
                actionTokensExpireAt: expiresAt,
            })
            .where(
                and(
                    eq(activeTimersTable.userId, userId),
                    isNull(activeTimersTable.discardedAt),
                ),
            )
            .returning({ userId: activeTimersTable.userId });

        return rows.length > 0;
    }

    async consumeActionToken(
        action: TimerAction,
        hash: string,
        now: Date,
    ): Promise<string | null> {
        const column =
            action === 'pause'
                ? activeTimersTable.pauseTokenHash
                : activeTimersTable.stopTokenHash;
        const rows = await this.databaseService.client
            .update(activeTimersTable)
            .set(
                action === 'pause'
                    ? { pauseTokenHash: null }
                    : { stopTokenHash: null },
            )
            .where(
                and(
                    eq(column, hash),
                    gt(activeTimersTable.actionTokensExpireAt, now),
                    isNull(activeTimersTable.discardedAt),
                ),
            )
            .returning({ userId: activeTimersTable.userId });

        return rows[0]?.userId ?? null;
    }

    async deleteTimer(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(activeTimersTable)
            .where(eq(activeTimersTable.userId, userId));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            sessions: await db
                .select()
                .from(sessionsTable)
                .where(eq(sessionsTable.userId, userId)),
        };
    }
}
