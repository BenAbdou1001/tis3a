import { Injectable } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    ICloses,
    IClosesCreate,
} from '@modules/closes/interfaces/closes.interface';
import type { IClosesRepository } from '@modules/closes/interfaces/closes.repository.interface';
import { dailyClosesTable } from '@modules/closes/tables/closes.daily-closes.table';

@Injectable()
export class ClosesRepository implements IClosesRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    private async findOne(
        userId: string,
        match: ReturnType<typeof eq>,
    ): Promise<ICloses | null> {
        const rows = await this.databaseService.client
            .select()
            .from(dailyClosesTable)
            .where(
                and(
                    eq(dailyClosesTable.userId, userId),
                    isNull(dailyClosesTable.undoneAt),
                    match,
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneById(userId: string, id: string): Promise<ICloses | null> {
        return this.findOne(userId, eq(dailyClosesTable.id, id));
    }

    async findOneByDate(
        userId: string,
        localDate: string,
    ): Promise<ICloses | null> {
        return this.findOne(userId, eq(dailyClosesTable.localDate, localDate));
    }

    async create(
        userId: string,
        values: IClosesCreate,
    ): Promise<ICloses | null> {
        const rows = await this.databaseService.client
            .insert(dailyClosesTable)
            .values({ ...values, userId })
            .onConflictDoNothing({
                target: [dailyClosesTable.userId, dailyClosesTable.localDate],
                where: sql`${dailyClosesTable.undoneAt} is null`,
            })
            .returning();

        return rows[0] ?? null;
    }

    async undo(userId: string, id: string, at: Date): Promise<void> {
        await this.databaseService.client
            .update(dailyClosesTable)
            .set({ undoneAt: at })
            .where(
                and(
                    eq(dailyClosesTable.userId, userId),
                    eq(dailyClosesTable.id, id),
                    isNull(dailyClosesTable.undoneAt),
                ),
            );
    }
}
