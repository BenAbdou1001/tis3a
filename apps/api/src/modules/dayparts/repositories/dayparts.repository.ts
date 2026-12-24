import { Injectable } from '@nestjs/common';
import { and, between, eq, sql } from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IDayparts,
    IDaypartsKey,
    IDaypartsSave,
} from '@modules/dayparts/interfaces/dayparts.interface';
import type { IDaypartsRepository } from '@modules/dayparts/interfaces/dayparts.repository.interface';
import { daypartsTable } from '@modules/dayparts/tables/dayparts.table';

@Injectable()
export class DaypartsRepository implements IDaypartsRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findByDate(
        userId: string,
        localDate: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IDayparts[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(daypartsTable)
            .where(
                and(
                    eq(daypartsTable.userId, userId),
                    eq(daypartsTable.localDate, localDate),
                ),
            );
    }

    async findByRange(
        userId: string,
        from: string,
        to: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IDayparts[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(daypartsTable)
            .where(
                and(
                    eq(daypartsTable.userId, userId),
                    between(daypartsTable.localDate, from, to),
                ),
            );
    }

    async save(
        values: IDaypartsSave,
        tx?: IDatabaseTransactionClient,
    ): Promise<IDayparts> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(daypartsTable)
            .values(values)
            .onConflictDoUpdate({
                target: [
                    daypartsTable.userId,
                    daypartsTable.localDate,
                    daypartsTable.block,
                ],
                set: { parts: values.parts, updatedAt: sql`now()` },
            })
            .returning();

        return rows[0] as IDayparts;
    }

    async delete(
        { userId, localDate, block }: IDaypartsKey,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(daypartsTable)
            .where(
                and(
                    eq(daypartsTable.userId, userId),
                    eq(daypartsTable.localDate, localDate),
                    eq(daypartsTable.block, block),
                ),
            );
    }

    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(daypartsTable)
            .where(eq(daypartsTable.userId, userId));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        return {
            dayparts: await this.databaseService.client
                .select()
                .from(daypartsTable)
                .where(eq(daypartsTable.userId, userId)),
        };
    }
}
